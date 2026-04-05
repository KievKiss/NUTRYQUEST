import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  UserProfile,
  Diet,
  Meal,
  DailyProgress,
  Streak,
  Friend,
  Achievement,
  Goal,
  Gender,
  ActivityLevel,
} from '../types';
import { api, clearAccessToken, hasStoredSession } from '../lib/api';

interface AuthResult {
  hasCompletedOnboarding: boolean;
  hasSelectedDiet: boolean;
}

interface AppContextType {
  user: User | null;
  userProfile: UserProfile | null;
  currentDiet: Diet | null;
  meals: Meal[];
  dailyProgress: DailyProgress | null;
  streak: Streak;
  friends: Friend[];
  achievements: Achievement[];
  isAuthenticated: boolean;
  hasCompletedOnboarding: boolean;
  isInitializing: boolean;
  refreshAppData: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthResult>;
  signup: (name: string, email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  completeOnboarding: (input: {
    age: number;
    gender: Gender;
    weightKg: number;
    heightCm: number;
    goal: Goal;
    activityLevel: ActivityLevel;
    restrictions: string[];
    preferences: string[];
    meals: Array<{ name: string; time: string }>;
  }) => Promise<void>;
  selectDiet: (dietPlanId: string) => Promise<{
    selected: boolean;
    penaltyApplied: number;
    dietSwitchCount: number;
    freeChangesRemaining: number;
    penaltyStartsAfter: number;
    penaltyPoints: number;
    plan: Diet;
  }>;
  updateProfile: (input: {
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
  }) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  updateMealTemplates: (meals: Array<{ name: string; time: string }>) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

type BootstrapPayload = {
  user: User;
  hasCompletedOnboarding: boolean;
  userProfile: UserProfile | null;
  currentDiet: Diet | null;
  meals: Meal[];
  dailyProgress: DailyProgress | null;
  streak: Streak;
  friends: Friend[];
  achievements: Achievement[];
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [currentDiet, setCurrentDiet] = useState<Diet | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [dailyProgress, setDailyProgress] = useState<DailyProgress | null>(null);
  const [streak, setStreak] = useState<Streak>({ current: 0, best: 0, lastUpdate: null });
  const [friends, setFriends] = useState<Friend[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  const resetState = () => {
    setUser(null);
    setUserProfile(null);
    setCurrentDiet(null);
    setMeals([]);
    setDailyProgress(null);
    setStreak({ current: 0, best: 0, lastUpdate: null });
    setFriends([]);
    setAchievements([]);
    setIsAuthenticated(false);
    setHasCompletedOnboarding(false);
  };

  const applyBootstrap = (bootstrap: BootstrapPayload) => {
    setUser(bootstrap.user);
    setUserProfile(bootstrap.userProfile);
    setCurrentDiet(bootstrap.currentDiet);
    setMeals(bootstrap.meals);
    setDailyProgress(bootstrap.dailyProgress);
    setStreak(bootstrap.streak);
    setFriends(bootstrap.friends);
    setAchievements(bootstrap.achievements);
    setIsAuthenticated(true);
    setHasCompletedOnboarding(bootstrap.hasCompletedOnboarding);
  };

  const refreshAppData = async () => {
    const bootstrap = await api.users.bootstrap();
    applyBootstrap(bootstrap);
  };

  const authenticateAndBootstrap = async (action: () => Promise<unknown>) => {
    await action();
    const bootstrap = await api.users.bootstrap();
    applyBootstrap(bootstrap);

    return {
      hasCompletedOnboarding: bootstrap.hasCompletedOnboarding,
      hasSelectedDiet: Boolean(bootstrap.currentDiet),
    };
  };

  const login = async (email: string, password: string) => {
    return authenticateAndBootstrap(() => api.auth.login(email, password));
  };

  const signup = async (name: string, email: string, password: string) => {
    return authenticateAndBootstrap(() => api.auth.register(name, email, password));
  };

  const logout = async () => {
    await api.auth.logout();
    clearAccessToken();
    resetState();
  };

  const deleteAccount = async () => {
    await api.users.deleteAccount();
    clearAccessToken();
    resetState();
  };

  const completeOnboarding = async (input: {
    age: number;
    gender: Gender;
    weightKg: number;
    heightCm: number;
    goal: Goal;
    activityLevel: ActivityLevel;
    restrictions: string[];
    preferences: string[];
    meals: Array<{ name: string; time: string }>;
  }) => {
    await api.onboarding.complete(input);
    await refreshAppData();
  };

  const selectDiet = async (dietPlanId: string) => {
    const response = await api.diets.select(dietPlanId);
    await refreshAppData();
    return response;
  };

  const updateProfile = async (input: {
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
  }) => {
    await api.users.updateProfile(input);
    await refreshAppData();
  };

  const updateMealTemplates = async (updatedMeals: Array<{ name: string; time: string }>) => {
    await api.onboarding.updateMealTemplates(updatedMeals);
    await refreshAppData();
  };

  const uploadAvatar = async (file: File) => {
    await api.users.uploadAvatar(file);
    await refreshAppData();
  };

  useEffect(() => {
    const initialize = async () => {
      if (!hasStoredSession()) {
        setIsInitializing(false);
        return;
      }

      try {
        await refreshAppData();
      } catch {
        clearAccessToken();
        resetState();
      } finally {
        setIsInitializing(false);
      }
    };

    void initialize();
  }, []);

  useEffect(() => {
    if (!hasStoredSession() && !user) {
      setIsInitializing(false);
    }
  }, [user]);

  const contextValue: AppContextType = {
    user,
    userProfile,
    currentDiet,
    meals,
    dailyProgress,
    streak,
    friends,
    achievements,
    isAuthenticated,
    hasCompletedOnboarding,
    isInitializing,
    refreshAppData,
    login,
    signup,
    logout,
    deleteAccount,
    completeOnboarding,
    selectDiet,
    updateProfile,
    uploadAvatar,
    updateMealTemplates,
  };

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
