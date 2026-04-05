import type {
  ActivityLevel,
  Diet,
  DietType,
  Friend,
  FriendSuggestion,
  FriendRequest,
  Meal,
  RankingEntry,
  User,
  UserProfile,
  DailyProgress,
  Achievement,
  Streak,
  WeightLog,
  Goal,
  Gender,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3001/api';
const ACCESS_TOKEN_KEY = 'nutryquest_access_token';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
  expiresAt: string;
}

interface BootstrapResponse {
  user: User;
  hasCompletedOnboarding: boolean;
  userProfile: UserProfile | null;
  currentDiet: Diet | null;
  meals: Meal[];
  dailyProgress: DailyProgress | null;
  streak: Streak;
  friends: Friend[];
  achievements: Achievement[];
}

interface DietOptionsResponse {
  recommendedStrategy: DietType;
  recommendedReason: string;
  selectedPlanId: string | null;
  changePolicy: {
    changesMade: number;
    freeChangesRemaining: number;
    penaltyStartsAfter: number;
    penaltyPoints: number;
  };
  options: Diet[];
}

interface DietSelectionResponse {
  selected: boolean;
  penaltyApplied: number;
  dietSwitchCount: number;
  freeChangesRemaining: number;
  penaltyStartsAfter: number;
  penaltyPoints: number;
  plan: Diet;
}

export class ApiError extends Error {
  code?: string;
  details?: unknown;

  constructor(message: string, options?: { code?: string; details?: unknown }) {
    super(message);
    this.name = 'ApiError';
    this.code = options?.code;
    this.details = options?.details;
  }
}

let refreshPromise: Promise<string | null> | null = null;

function isFormDataBody(body: BodyInit | null | undefined): body is FormData {
  return typeof FormData !== 'undefined' && body instanceof FormData;
}

function getAccessToken() {
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

function setAccessToken(token: string) {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken() {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
}

async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const auth = await rawRequest<AuthResponse>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({}),
      }, true);
      setAccessToken(auth.accessToken);
      return auth.accessToken;
    } catch {
      clearAccessToken();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function rawRequest<T>(path: string, init: RequestInit = {}, skipRefresh = false): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);

  if (!headers.has('Content-Type') && init.body !== undefined && !isFormDataBody(init.body)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && !skipRefresh) {
    const refreshedToken = await refreshAccessToken();

    if (refreshedToken) {
      const retryHeaders = new Headers(init.headers);
      if (!retryHeaders.has('Content-Type') && init.body !== undefined && !isFormDataBody(init.body)) {
        retryHeaders.set('Content-Type', 'application/json');
      }
      retryHeaders.set('Authorization', `Bearer ${refreshedToken}`);

      response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers: retryHeaders,
        credentials: 'include',
      });
    }
  }

  const payload = (await response.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!response.ok || !payload?.success) {
    throw new ApiError(
      payload?.error?.message ?? 'Nao foi possivel concluir a requisicao.',
      {
        code: payload?.error?.code,
        details: payload?.error?.details,
      },
    );
  }

  return payload.data;
}

function storeAuth(auth: AuthResponse) {
  setAccessToken(auth.accessToken);
  return auth;
}

export const api = {
  auth: {
    async login(email: string, password: string) {
      const auth = await rawRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      return storeAuth(auth);
    },
    async register(name: string, email: string, password: string) {
      const auth = await rawRequest<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      return storeAuth(auth);
    },
    async logout() {
      try {
        await rawRequest('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({}),
        });
      } finally {
        clearAccessToken();
      }
    },
    async forgotPassword(email: string) {
      return rawRequest<{ accepted: boolean; resetTokenPreview?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },
  },
  users: {
    async bootstrap() {
      return rawRequest<BootstrapResponse>('/users/me/bootstrap');
    },
    async updateProfile(input: {
      name?: string;
      nickname?: string;
      email?: string;
      avatarUrl?: string;
      age?: number;
      gender?: Gender;
      weightKg?: number;
      heightCm?: number;
      activityLevel?: ActivityLevel;
      goal?: Goal;
      preferences?: string[];
      restrictions?: string[];
    }) {
      return rawRequest('/users/me/profile', {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    },
    async uploadAvatar(file: File) {
      const formData = new FormData();
      formData.append('avatar', file);

      return rawRequest<{ avatarUrl: string; user: User }>('/users/me/avatar', {
        method: 'POST',
        body: formData,
      });
    },
    async deleteAccount() {
      return rawRequest('/users/me', {
        method: 'DELETE',
      });
    },
  },
  onboarding: {
    async complete(input: {
      age: number;
      gender: Gender;
      weightKg: number;
      heightCm: number;
      goal: Goal;
      activityLevel: ActivityLevel;
      restrictions: string[];
      preferences: string[];
      meals: Array<{ name: string; time: string }>;
    }) {
      return rawRequest<{
        hasCompletedOnboarding: boolean;
        dietOptions: Diet[];
      }>('/onboarding/complete', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
    async updateMealTemplates(meals: Array<{ name: string; time: string }>) {
      return rawRequest('/onboarding/meal-templates', {
        method: 'PUT',
        body: JSON.stringify({ meals }),
      });
    },
  },
  diets: {
    async getOptions() {
      return rawRequest<DietOptionsResponse>('/diets/options');
    },
    async select(dietPlanId: string) {
      return rawRequest<DietSelectionResponse>('/diets/select', {
        method: 'POST',
        body: JSON.stringify({ dietPlanId }),
      });
    },
  },
  foods: {
    async search(query: string, pageSize = 20) {
      return rawRequest<{
        items: Array<{
          id: string;
          externalId?: string | null;
          source?: string;
          name: string;
          description?: string | null;
          brand?: string | null;
          image?: string | null;
          aliases?: string[];
          servingSize: number;
          servingUnit: string;
          portions?: Array<{
            id: string;
            description: string;
            gramWeight: number;
          }>;
          macros: {
            protein: number;
            carbs: number;
            fats: number;
            calories: number;
          };
        }>;
        total: number;
        page: number;
        pageSize: number;
      }>(`/foods?search=${encodeURIComponent(query)}&pageSize=${pageSize}`);
    },
    async nutrition(foodId: string, grams: number) {
      return rawRequest<{
        food: {
          id: string;
          externalId?: string | null;
          name: string;
          description?: string | null;
          source: string;
          image?: string | null;
        };
        grams: number;
        per100g: {
          kcal: number;
          protein: number;
          carbs: number;
          fat: number;
          micronutrients: Array<{
            code: string;
            name: string;
            unit: string;
            value: number;
          }>;
        };
        proportional: {
          kcal: number;
          protein: number;
          carbs: number;
          fat: number;
          micronutrients: Array<{
            code: string;
            name: string;
            unit: string;
            value: number;
          }>;
        };
        portions: Array<{
          id: string;
          description: string;
          gramWeight: number;
        }>;
      }>(`/foods/${encodeURIComponent(foodId)}/nutrition?grams=${grams}`);
    },
  },
  userFoods: {
    async list(search = '', pageSize = 20) {
      return rawRequest<{
        items: Array<{
          id: string;
          externalId?: string | null;
          source?: string;
          name: string;
          description?: string | null;
          brand?: string | null;
          image?: string | null;
          aliases?: string[];
          servingSize: number;
          servingUnit: string;
          portions?: Array<{
            id: string;
            description: string;
            gramWeight: number;
          }>;
          macros: {
            protein: number;
            carbs: number;
            fats: number;
            calories: number;
          };
        }>;
        total: number;
        page: number;
        pageSize: number;
      }>(`/user-foods?search=${encodeURIComponent(search)}&pageSize=${pageSize}`);
    },
    async create(input: {
      name: string;
      brand?: string;
      barcode?: string;
      servingDescription: string;
      servingGrams: number;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber?: number;
      sodium?: number;
      sugar?: number;
      notes?: string;
      aliases?: string[];
    }) {
      return rawRequest('/user-foods', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
  },
  meals: {
    async getToday(date?: string) {
      const suffix = date ? `?date=${encodeURIComponent(date)}` : '';
      return rawRequest<Meal[]>(`/meals/today${suffix}`);
    },
    async create(input: {
      mealTemplateId?: string;
      mealName?: string;
      items: Array<{
        foodId?: string;
        externalFoodId?: string | null;
        quantity: number;
        unit?: string;
      }>;
    }) {
      return rawRequest('/meals/logs', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
    async update(
      mealLogId: string,
      input: {
        mealTemplateId?: string;
        mealName?: string;
        items?: Array<{
          foodId?: string;
          externalFoodId?: string | null;
          quantity: number;
          unit?: string;
        }>;
      },
    ) {
      return rawRequest(`/meals/logs/${mealLogId}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
    },
    async delete(mealLogId: string) {
      return rawRequest(`/meals/logs/${mealLogId}`, {
        method: 'DELETE',
      });
    },
    async deleteItem(mealItemId: string) {
      return rawRequest(`/meals/items/${mealItemId}`, {
        method: 'DELETE',
      });
    },
    async duplicate(mealLogId: string) {
      return rawRequest(`/meals/logs/${mealLogId}/duplicate`, {
        method: 'POST',
      });
    },
    async favorite(mealLogId: string) {
      return rawRequest(`/meals/logs/${mealLogId}/favorite`, {
        method: 'POST',
      });
    },
  },
  progress: {
    async daily() {
      return rawRequest<DailyProgress>('/progress/daily');
    },
    async weekly(startDate?: string) {
      const suffix = startDate ? `?startDate=${encodeURIComponent(startDate)}` : '';
      return rawRequest<Array<{
        date: string;
        calories: number;
        target: number;
        protein: number;
        carbs: number;
        fats: number;
        score: number;
      }>>(`/progress/weekly${suffix}`);
    },
    async monthly(month?: string) {
      const suffix = month ? `?month=${encodeURIComponent(month)}` : '';
      return rawRequest<Array<{
        week: string;
        avgCalories: number;
        avgScore: number;
        weight: number | null;
      }>>(`/progress/monthly${suffix}`);
    },
    async weightLogs() {
      return rawRequest<WeightLog[]>('/progress/weight-logs');
    },
    async addWeightLog(input: { weightKg: number; loggedAt?: string; notes?: string }) {
      return rawRequest<WeightLog>('/progress/weight-logs', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
  },
  gamification: {
    async summary() {
      return rawRequest<{
        totalScore: number;
        currentLevel: number;
        nextLevelScore: number;
        currentStreak: number;
        todayScore: number;
        unlockedAchievements: number;
      }>('/gamification/summary');
    },
    async achievements() {
      return rawRequest<{
        unlocked: Achievement[];
        locked: Achievement[];
      }>('/gamification/achievements');
    },
    async history(days = 30) {
      return rawRequest<Array<{
        date: string;
        score: number;
        weeklyScore: number;
        streakCount: number;
        level: number;
      }>>(`/gamification/history?days=${days}`);
    },
  },
  friends: {
    async list() {
      return rawRequest<Friend[]>('/friends');
    },
    async search(query: string) {
      return rawRequest<FriendSuggestion[]>(`/friends/search?q=${encodeURIComponent(query)}`);
    },
    async requests() {
      return rawRequest<{
        sent: FriendRequest[];
        received: FriendRequest[];
      }>('/friends/requests');
    },
    async send(input: { targetUserId?: string; friendCode?: string; email?: string }) {
      return rawRequest('/friends/requests', {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
    async accept(requestId: string) {
      return rawRequest(`/friends/requests/${requestId}/accept`, {
        method: 'POST',
      });
    },
    async reject(requestId: string) {
      return rawRequest(`/friends/requests/${requestId}/reject`, {
        method: 'POST',
      });
    },
    async remove(friendId: string) {
      return rawRequest(`/friends/${friendId}`, {
        method: 'DELETE',
      });
    },
  },
  ranking: {
    async friends() {
      return rawRequest<RankingEntry[]>('/ranking/friends');
    },
    async global(limit = 10) {
      return rawRequest<RankingEntry[]>(`/ranking/global?limit=${limit}`);
    },
  },
};

export function hasStoredSession() {
  return Boolean(getAccessToken());
}
