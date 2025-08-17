import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Clock, Zap, Leaf, TrendingUp, Target, Calendar } from 'lucide-react';

interface DetailedMetricsProps {
  userStats: {
    totalXp: number;
    level: number;
    streak: number;
    ecoActionsThisWeek: number;
    monthlyProgress: number;
  };
}

interface MetricData {
  avgStudyTime: number;
  totalStudyMinutes: number;
  studySessions: number;
  carbonSavings: number;
  weeklyTrend: Array<{ day: string; xp: number; activities: number }>;
  categoryDistribution: Array<{ category: string; count: number; color: string }>;
  efficiencyMetrics: {
    xpPerMinute: number;
    bestDayOfWeek: string;
    longestStreak: number;
  };
}

const COLORS = {
  Studying: 'hsl(var(--primary))',
  Fitness: 'hsl(var(--secondary))',
  Sustainability: 'hsl(var(--accent))'
};

// CO2 savings mapping for eco activities (kg CO2 per action)
const ECO_SAVINGS = {
  'Used public transport': 2.3,
  'Recycled waste': 0.5,
  'Used renewable energy': 1.8,
  'Reduced water usage': 0.3,
  'Bought local produce': 0.7,
  'Carpooled': 1.5,
  'Used reusable items': 0.2,
  'Energy conservation': 1.2
};

export const DetailedMetrics: React.FC<DetailedMetricsProps> = ({ userStats }) => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<MetricData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDetailedMetrics();
    }
  }, [user]);

  const fetchDetailedMetrics = async () => {
    if (!user) return;

    try {
      // Fetch activities for calculations
      const { data: activities, error } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .order('timestamp', { ascending: false });

      if (error) throw error;

      // Calculate metrics
      const studyActivities = activities?.filter(a => a.category === 'Studying') || [];
      const ecoActivities = activities?.filter(a => a.category === 'Sustainability') || [];
      
      const totalStudyMinutes = studyActivities.reduce((sum, a) => sum + a.duration, 0);
      const studySessions = studyActivities.length;
      const avgStudyTime = studySessions > 0 ? Math.round(totalStudyMinutes / studySessions) : 0;

      // Calculate carbon savings
      const carbonSavings = ecoActivities.reduce((sum, activity) => {
        const savings = ECO_SAVINGS[activity.description as keyof typeof ECO_SAVINGS] || 0.5;
        return sum + savings;
      }, 0);

      // Weekly trend (last 7 days)
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - i);
        return date.toISOString().split('T')[0];
      }).reverse();

      const weeklyTrend = last7Days.map(date => {
        const dayActivities = activities?.filter(a => 
          a.timestamp.split('T')[0] === date
        ) || [];
        
        return {
          day: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
          xp: dayActivities.reduce((sum, a) => sum + a.xp_earned, 0),
          activities: dayActivities.length
        };
      });

      // Category distribution
      const categoryDistribution = Object.entries(
        activities?.reduce((acc, activity) => {
          acc[activity.category] = (acc[activity.category] || 0) + 1;
          return acc;
        }, {} as Record<string, number>) || {}
      ).map(([category, count]) => ({
        category,
        count,
        color: COLORS[category as keyof typeof COLORS] || 'hsl(var(--muted))'
      }));

      // Efficiency metrics
      const totalXP = activities?.reduce((sum, a) => sum + a.xp_earned, 0) || 0;
      const xpPerMinute = totalStudyMinutes > 0 ? Number((totalXP / totalStudyMinutes).toFixed(2)) : 0;

      // Best day of week analysis
      const dayOfWeekStats = activities?.reduce((acc, activity) => {
        const dayOfWeek = new Date(activity.timestamp).toLocaleDateString('en-US', { weekday: 'long' });
        acc[dayOfWeek] = (acc[dayOfWeek] || 0) + activity.xp_earned;
        return acc;
      }, {} as Record<string, number>) || {};

      const bestDayOfWeek = Object.entries(dayOfWeekStats).sort(([,a], [,b]) => b - a)[0]?.[0] || 'Monday';

      setMetrics({
        avgStudyTime,
        totalStudyMinutes,
        studySessions,
        carbonSavings,
        weeklyTrend,
        categoryDistribution,
        efficiencyMetrics: {
          xpPerMinute,
          bestDayOfWeek,
          longestStreak: userStats.streak // Using current streak as placeholder
        }
      });
    } catch (error) {
      console.error('Error fetching detailed metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !metrics) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Detailed Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-3/4"></div>
            <div className="h-32 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Detailed Analytics
        </CardTitle>
        <CardDescription>
          Deep insights into your learning and sustainability journey
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="study">Study Stats</TabsTrigger>
            <TabsTrigger value="eco">Eco Impact</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Avg Study Time</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.avgStudyTime}min</p>
                  <p className="text-xs text-muted-foreground">per session</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-secondary" />
                    <span className="text-sm font-medium">XP Efficiency</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.efficiencyMetrics.xpPerMinute}</p>
                  <p className="text-xs text-muted-foreground">XP per minute</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Leaf className="h-4 w-4 text-accent" />
                    <span className="text-sm font-medium">CO2 Saved</span>
                  </div>
                  <p className="text-2xl font-bold">{metrics.carbonSavings.toFixed(1)}kg</p>
                  <p className="text-xs text-muted-foreground">this month</p>
                </CardContent>
              </Card>
            </div>

            {metrics.categoryDistribution.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Activity Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={metrics.categoryDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="count"
                        label={({ category, count }) => `${category}: ${count}`}
                      >
                        {metrics.categoryDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="study" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-4">
                  <h3 className="font-medium mb-2">Study Summary</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total Sessions:</span>
                      <Badge variant="secondary">{metrics.studySessions}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Minutes:</span>
                      <Badge variant="secondary">{metrics.totalStudyMinutes}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Best Day:</span>
                      <Badge variant="secondary">{metrics.efficiencyMetrics.bestDayOfWeek}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <h3 className="font-medium mb-2">Performance Insights</h3>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      You're most productive on {metrics.efficiencyMetrics.bestDayOfWeek}s
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Average session length is {metrics.avgStudyTime > 25 ? 'optimal' : 'could be longer'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="eco" className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium mb-4">Environmental Impact</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">CO2 Reduction Goal</span>
                      <span className="text-sm font-medium">{metrics.carbonSavings.toFixed(1)}kg / 10kg</span>
                    </div>
                    <Progress value={(metrics.carbonSavings / 10) * 100} className="h-2" />
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div>
                      <p className="text-lg font-bold text-accent">{userStats.ecoActionsThisWeek}</p>
                      <p className="text-xs text-muted-foreground">Actions this week</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-accent">{(metrics.carbonSavings * 2.2).toFixed(1)}lbs</p>
                      <p className="text-xs text-muted-foreground">CO2 equivalent</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="trends" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Weekly Activity Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={metrics.weeklyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="xp" fill="hsl(var(--primary))" name="XP Earned" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};