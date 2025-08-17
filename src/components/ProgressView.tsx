import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Trophy, Target, Calendar } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface User {
  id: string;
  email: string;
  xp: number;
  level: number;
  streak: number;
  last_activity_date?: string;
}

interface Activity {
  id: string;
  user_id: string;
  category: 'Studying' | 'Fitness' | 'Sustainability';
  duration: number;
  xp_earned: number;
  timestamp: string;
  description?: string;
}

export const ProgressView = () => {
  const [userStats, setUserStats] = useState<User | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    if (!user) return;

    try {
      // Fetch user stats
      const { data: userData, error: userError } = await (supabase as any)
        .from('users')
        .select('*')
        .eq('email', user.email)
        .single();

      if (userError) throw userError;
      setUserStats(userData);

      // Fetch recent activities (last 7 days)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const { data: activitiesData, error: activitiesError } = await (supabase as any)
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .gte('timestamp', sevenDaysAgo)
        .order('timestamp', { ascending: false });

      if (activitiesError) throw activitiesError;
      setActivities(activitiesData || []);
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-study-500"></div>
      </div>
    );
  }

  const weeklyXp = activities.reduce((sum, activity) => sum + activity.xp_earned, 0);
  const studyTime = activities
    .filter(a => a.category === 'Studying' || a.category === 'Fitness')
    .reduce((sum, activity) => sum + activity.duration, 0);
  const ecoActions = activities
    .filter(a => a.category === 'Sustainability')
    .reduce((sum, activity) => sum + activity.duration, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total XP</CardTitle>
            <Trophy className="h-4 w-4 text-ascend-gold" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats?.xp || 0}</div>
            <p className="text-xs text-muted-foreground">Level {userStats?.level || 1}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
            <Calendar className="h-4 w-4 text-study-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userStats?.streak || 0}</div>
            <p className="text-xs text-muted-foreground">days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly XP</CardTitle>
            <TrendingUp className="h-4 w-4 text-ascend-purple" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{weeklyXp}</div>
            <p className="text-xs text-muted-foreground">this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Progress</CardTitle>
            <Target className="h-4 w-4 text-eco-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(((userStats?.xp || 0) % 100))}%</div>
            <p className="text-xs text-muted-foreground">to next level</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Weekly Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Study/Fitness Time:</span>
                <span className="font-medium">{Math.floor(studyTime / 60)}h {studyTime % 60}m</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Eco Actions:</span>
                <span className="font-medium">{ecoActions}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">XP Earned:</span>
                <span className="font-medium">+{weeklyXp} XP</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {activities.slice(0, 5).map((activity) => (
                <div key={activity.id} className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">
                    {activity.category === 'Sustainability' 
                      ? `${activity.duration} eco actions`
                      : `${activity.duration}min ${activity.category.toLowerCase()}`
                    }
                  </span>
                  <span className="font-medium text-green-600">+{activity.xp_earned} XP</span>
                </div>
              ))}
              {activities.length === 0 && (
                <p className="text-sm text-gray-500">No recent activities</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};