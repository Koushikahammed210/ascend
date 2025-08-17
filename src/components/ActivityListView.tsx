import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Trophy, Filter, ArrowUpDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface Activity {
  id: string;
  user_id: string;
  category: 'Studying' | 'Fitness' | 'Sustainability';
  duration: number;
  xp_earned: number;
  timestamp: string;
  description?: string;
}

export const ActivityListView = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'xp' | 'duration'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchActivities();
    }
  }, [user]);

  useEffect(() => {
    let filtered = activities;

    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(activity => activity.category === categoryFilter);
    }

    // Apply sorting
    filtered = filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
          break;
        case 'xp':
          comparison = a.xp_earned - b.xp_earned;
          break;
        case 'duration':
          comparison = a.duration - b.duration;
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    setFilteredActivities(filtered);
  }, [activities, categoryFilter, sortBy, sortOrder]);

  const fetchActivities = async () => {
    if (!user) return;

    try {
      const { data: activitiesData, error } = await (supabase as any)
        .from('activities')
        .select('*')
        .eq('user_id', user.id)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      setActivities(activitiesData || []);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Studying':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Fitness':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Sustainability':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Studying':
        return '📚';
      case 'Fitness':
        return '💪';
      case 'Sustainability':
        return '🌱';
      default:
        return '📝';
    }
  };

  const toggleSort = (newSortBy: 'date' | 'xp' | 'duration') => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('desc');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Activity History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filters and Sorting */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-300 shadow-lg z-[9999] max-h-60 overflow-auto">
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Studying">📚 Studying</SelectItem>
                  <SelectItem value="Fitness">💪 Fitness</SelectItem>
                  <SelectItem value="Sustainability">🌱 Sustainability</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4" />
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleSort('date')}
                className={sortBy === 'date' ? 'bg-primary/10' : ''}
              >
                Date {sortBy === 'date' && (sortOrder === 'desc' ? '↓' : '↑')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleSort('xp')}
                className={sortBy === 'xp' ? 'bg-primary/10' : ''}
              >
                XP {sortBy === 'xp' && (sortOrder === 'desc' ? '↓' : '↑')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toggleSort('duration')}
                className={sortBy === 'duration' ? 'bg-primary/10' : ''}
              >
                Duration {sortBy === 'duration' && (sortOrder === 'desc' ? '↓' : '↑')}
              </Button>
            </div>
          </div>

          {/* Activities List */}
          <div className="space-y-3">
            {filteredActivities.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {categoryFilter === 'all' 
                  ? "No activities found. Start logging your activities!"
                  : `No ${categoryFilter.toLowerCase()} activities found.`
                }
              </div>
            ) : (
              filteredActivities.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-2xl">
                      {getCategoryIcon(activity.category)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <Badge 
                          variant="outline" 
                          className={getCategoryColor(activity.category)}
                        >
                          {activity.category}
                        </Badge>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {activity.category === 'Sustainability' 
                            ? `${activity.duration} actions`
                            : `${activity.duration} minutes`
                          }
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(activity.timestamp), 'MMM dd, yyyy • h:mm a')}
                      </div>
                      {activity.description && (
                        <div className="text-sm text-muted-foreground italic">
                          {activity.description}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-sm font-medium text-green-600">
                      <Trophy className="h-3 w-3" />
                      +{activity.xp_earned} XP
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Summary */}
          {filteredActivities.length > 0 && (
            <div className="mt-6 pt-4 border-t">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-primary">
                    {filteredActivities.length}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Activities</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {filteredActivities.reduce((sum, a) => sum + a.xp_earned, 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Total XP</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-600">
                    {filteredActivities
                      .filter(a => a.category !== 'Sustainability')
                      .reduce((sum, a) => sum + a.duration, 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Minutes</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {filteredActivities
                      .filter(a => a.category === 'Sustainability')
                      .reduce((sum, a) => sum + a.duration, 0)}
                  </div>
                  <div className="text-sm text-muted-foreground">Eco Actions</div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};