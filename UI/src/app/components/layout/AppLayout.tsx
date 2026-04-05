import React from 'react';
import { Link, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Utensils,
  TrendingUp,
  Apple,
  Users,
  Trophy,
  Settings,
  Flame,
  Target
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Progress } from '../ui/progress';

interface AppLayoutProps {
  children: React.ReactNode;
}

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/meals', label: 'Refeições', icon: Utensils },
  { path: '/progress', label: 'Progresso', icon: TrendingUp },
  { path: '/diet', label: 'Dieta', icon: Apple },
  { path: '/gamification', label: 'Meus pontos', icon: Flame },
  { path: '/friends', label: 'Amigos', icon: Users },
  { path: '/ranking', label: 'Ranking', icon: Trophy },
  { path: '/settings', label: 'Configurações', icon: Settings }
];

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();
  const { user, dailyProgress, streak } = useApp();

  const caloriesPercent = dailyProgress
    ? Math.round((dailyProgress.consumedCalories / dailyProgress.targetCalories) * 100)
    : 0;

  const caloriesRemaining = dailyProgress
    ? dailyProgress.targetCalories - dailyProgress.consumedCalories
    : 0;

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
        {/* Logo */}
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <h1 className="text-xl text-sidebar-foreground">NutryQuest</h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors
                  ${isActive
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  }
                `}
              >
                <Icon className="size-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Streak indicator */}
        {streak.current > 0 && (
          <div className="px-6 py-4 border-t border-sidebar-border">
            <div className="flex items-center gap-2">
              <Flame className="size-5 text-orange-500" />
              <div>
                <div className="text-sm text-sidebar-foreground">
                  Streak Atual
                </div>
                <div className="text-lg text-sidebar-foreground">
                  {streak.current} dias
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-8">
          <div className="flex items-center gap-4">
            <h2 className="text-lg text-foreground">
              Ola, {user?.nickname || user?.name || 'Usuario'}
            </h2>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-6">
            {dailyProgress && (
              <>
                <div className="flex items-center gap-3">
                  <Target className="size-5 text-muted-foreground" />
                  <div>
                    <div className="text-xs text-muted-foreground">
                      Calorias Restantes
                    </div>
                    <div className="text-sm text-foreground">
                      {caloriesRemaining > 0 ? caloriesRemaining : 0} kcal
                    </div>
                  </div>
                </div>

                <div className="w-32">
                  <div className="text-xs text-muted-foreground mb-1">
                    {dailyProgress.consumedCalories} / {dailyProgress.targetCalories} kcal
                  </div>
                  <Progress value={Math.min(caloriesPercent, 100)} />
                </div>
              </>
            )}

            <Avatar>
              {user?.avatar ? <AvatarImage src={user.avatar} alt={user.nickname || user.name} /> : null}
              <AvatarFallback>
                {(user?.nickname || user?.name)?.charAt(0).toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
