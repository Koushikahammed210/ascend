import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { BookOpen, Leaf, Trophy, Target, TrendingUp, LogOut } from 'lucide-react';
import { ActivityModal } from '@/components/ActivityModal';
import { supabase } from '@/integrations/supabase/client';
import { Recommendations } from '@/components/Recommendations';
import { DetailedMetrics } from '@/components/DetailedMetrics';
import { GoalsManager } from '@/components/GoalsManager';

interface UserStats {
  totalXp: number;
  level: number;
  streak: number;
  ecoActionsThisWeek: number;
  monthlyProgress: number;
}

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'study' | 'eco' | 'progress' | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const openModal = (type: 'study' | 'eco' | 'progress') => {
    setModalType(type);
    setModalOpen(true);
  };

  const fetchUserStats = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Get or create user data
      let { data: userData, error: userError } = await (supabase as any)
        .from('users')
        .select('xp, level, streak, last_activity_date')
        .eq('id', user.id)
        .maybeSingle();

      // If user doesn't exist, create them with default values
      if (!userData) {
        const { data: newUser, error: createError } = await (supabase as any)
          .from('users')
          .insert({
            id: user.id,
            email: user.email,
            xp: 0,
            level: 1,
            streak: 0
          })
          .select('xp, level, streak, last_activity_date')
          .single();

        if (createError) {
          console.error('Error creating user:', createError);
          return;
        }
        userData = newUser;
      }

      // Calculate date ranges
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      // Get eco activities for this week
      const { data: ecoActivities, error: ecoError } = await (supabase as any)
        .from('activities')
        .select('duration')
        .eq('user_id', user.id)
        .eq('category', 'Sustainability')
        .gte('timestamp', oneWeekAgo.toISOString());

      if (ecoError) {
        console.error('Error fetching eco activities:', ecoError);
      }

      // Get all activities for this month to calculate progress
      const { data: monthlyActivities, error: monthlyError } = await (supabase as any)
        .from('activities')
        .select('id')
        .eq('user_id', user.id)
        .gte('timestamp', startOfMonth.toISOString());

      if (monthlyError) {
        console.error('Error fetching monthly activities:', monthlyError);
      }

      // Calculate statistics
      const ecoActionsThisWeek = ecoActivities ? 
        ecoActivities.reduce((sum: number, activity: any) => sum + activity.duration, 0) : 0;

      const monthlyActivityCount = monthlyActivities ? monthlyActivities.length : 0;
      const monthlyGoal = 20; // Target: 20 activities per month
      const monthlyProgress = Math.min(Math.round((monthlyActivityCount / monthlyGoal) * 100), 100);

      setStats({
        totalXp: userData.xp || 0,
        level: userData.level || 1,
        streak: userData.streak || 0,
        ecoActionsThisWeek,
        monthlyProgress
      });

    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserStats();
    }
  }, [user]);

  // Refresh stats when modal closes (in case new activities were added)
  useEffect(() => {
    if (!modalOpen && user) {
      fetchUserStats();
    }
  }, [modalOpen, user]);

  const StatCard = ({ title, value, subtitle, icon: Icon, loading: cardLoading }: {
    title: string;
    value: string | number;
    subtitle: string;
    icon: any;
    loading: boolean;
  }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {cardLoading ? (
          <>
            <Skeleton className="h-8 w-16 mb-1" />
            <Skeleton className="h-3 w-20" />
          </>
        ) : (
          <>
            <div className="text-2xl font-bold">{value}</div>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-study-50 via-white to-eco-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold gradient-ascend bg-clip-text text-transparent">
                Ascend
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">Welcome, {user?.email}</span>
              <Button variant="ghost" onClick={handleSignOut} size="sm">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total XP"
            value={stats?.totalXp || 0}
            subtitle={`Level ${stats?.level || 1}`}
            icon={Trophy}
            loading={loading}
          />
          
          <StatCard
            title="Study Streak"
            value={stats ? `${stats.streak} days` : '0 days'}
            subtitle={stats?.streak > 0 ? "Keep it up!" : "Start your streak!"}
            icon={BookOpen}
            loading={loading}
          />
          
          <StatCard
            title="Eco Actions"
            value={stats?.ecoActionsThisWeek || 0}
            subtitle="This week"
            icon={Leaf}
            loading={loading}
          />
          
          <StatCard
            title="Goal Progress"
            value={stats ? `${stats.monthlyProgress}%` : '0%'}
            subtitle="Monthly target"
            icon={Target}
            loading={loading}
          />
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <CardTitle className="flex items-center">
                <BookOpen className="h-5 w-5 text-study-500 mr-2" />
                Log Study Session
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Track your study time and earn XP for learning new skills.
              </p>
              <Button 
                className="w-full gradient-study text-white"
                onClick={() => openModal('study')}
              >
                Start Studying
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Leaf className="h-5 w-5 text-eco-500 mr-2" />
                Eco Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Log sustainable actions and track your environmental impact.
              </p>
              <Button 
                className="w-full gradient-eco text-white"
                onClick={() => openModal('eco')}
              >
                Log Activity
              </Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-all duration-300">
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 text-ascend-purple mr-2" />
                View Progress
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600 mb-4">
                Analyze your habits and see detailed progress insights.
              </p>
              <Button 
                className="w-full gradient-ascend text-white"
                onClick={() => openModal('progress')}
              >
                View Analytics
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Features */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Detailed Metrics */}
          <DetailedMetrics userStats={stats || { totalXp: 0, level: 1, streak: 0, ecoActionsThisWeek: 0, monthlyProgress: 0 }} />

          {/* Goals Manager */}
          <GoalsManager />
        </div>

        {/* Personalized Recommendations */}
        <div className="mt-8">
          <Recommendations stats={stats} onOpenModal={openModal} />
        </div>

        {/* Recent Achievements */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Recent Achievements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stats?.totalXp > 0 && (
                <Badge className="bg-study-100 text-study-700">First Study Session</Badge>
              )}
              {stats?.ecoActionsThisWeek > 0 && (
                <Badge className="bg-eco-100 text-eco-700">Eco Warrior</Badge>
              )}
              {stats?.streak >= 7 && (
                <Badge className="bg-ascend-purple/10 text-ascend-purple">Week Streak</Badge>
              )}
              {stats?.level > 1 && (
                <Badge className="bg-ascend-gold/10 text-ascend-gold">Level Up!</Badge>
              )}
              {!stats?.totalXp && (
                <p className="text-sm text-muted-foreground">Complete activities to earn achievements!</p>
              )}
            </div>
          </CardContent>
        </Card>
      </main>

      <ActivityModal 
        open={modalOpen} 
        onOpenChange={setModalOpen} 
        type={modalType} 
      />
    </div>
  );
};

export default Dashboard;