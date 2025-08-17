import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export const StudySessionForm = () => {
  const [category, setCategory] = useState<string>('');
  const [duration, setDuration] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !category || !duration) return;

    const durationNum = parseInt(duration);
    
    // Validate duration limits
    if (category === 'Studying' && (durationNum < 1 || durationNum > 480)) {
      toast({
        title: "Invalid Duration",
        description: "Study sessions must be between 1 and 480 minutes (8 hours).",
        variant: "destructive",
      });
      return;
    }
    
    if (category === 'Fitness' && (durationNum < 1 || durationNum > 300)) {
      toast({
        title: "Invalid Duration", 
        description: "Fitness sessions must be between 1 and 300 minutes (5 hours).",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const xpEarned = Math.floor((durationNum / 30) * 10);
      
      // Validate against database rules first
      const { error: validationError } = await supabase.rpc('validate_activity_submission', {
        p_user_id: user.id,
        p_category: category,
        p_duration: durationNum,
        p_xp_earned: xpEarned
      });
      
      if (validationError) {
        toast({
          title: "Daily Limit Reached",
          description: validationError.message,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Save activity
      const { error: activityError } = await (supabase as any)
        .from('activities')
        .insert({
          user_id: user.id,
          category: category as 'Studying' | 'Fitness',
          duration: durationNum,
          xp_earned: xpEarned,
          timestamp: new Date().toISOString()
        });

      if (activityError) throw activityError;

      // Get or create user record
      let { data: userData, error: userFetchError } = await (supabase as any)
        .from('users')
        .select('xp, level, streak, last_activity_date')
        .eq('id', user.id)
        .maybeSingle();

      // If user doesn't exist, create them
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

        if (createError) throw createError;
        userData = newUser;
      }

      if (userFetchError) throw userFetchError;

      const newXp = (userData?.xp || 0) + xpEarned;
      const newLevel = Math.floor(newXp / 100) + 1;
      
      // Check streak
      const lastActivity = userData?.last_activity_date;
      const today = new Date().toDateString();
      let newStreak = userData?.streak || 0;
      
      if (lastActivity) {
        const lastDate = new Date(lastActivity).toDateString();
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        
        if (lastDate === yesterday) {
          newStreak += 1;
        } else if (lastDate !== today) {
          newStreak = 1;
        }
      } else {
        newStreak = 1;
      }

      const { error: updateError } = await (supabase as any)
        .from('users')
        .update({
          xp: newXp,
          level: newLevel,
          streak: newStreak,
          last_activity_date: today
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      toast({
        title: "Study Session Logged!",
        description: `+${xpEarned} XP earned! Keep up the great work!`,
      });

      setCategory('');
      setDuration('');
    } catch (error) {
      console.error('Error logging study session:', error);
      toast({
        title: "Error",
        description: "Failed to log study session. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center">
          <BookOpen className="h-5 w-5 text-study-500 mr-2" />
          Log Study Session
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="category">Activity Type</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select activity type" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-300 shadow-lg z-[9999] max-h-60 overflow-auto">
                <SelectItem value="Studying">📚 Studying</SelectItem>
                <SelectItem value="Fitness">💪 Fitness</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Input
              id="duration"
              type="number"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Enter duration in minutes"
              min="1"
              max={category === 'Studying' ? "480" : "300"}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              {category === 'Studying' ? 'Max 480 minutes (8 hours) per session' : 
               category === 'Fitness' ? 'Max 300 minutes (5 hours) per session' : 
               'Select activity type for duration limits'}
            </p>
          </div>
          
          <Button 
            type="submit" 
            className="w-full gradient-study text-white" 
            disabled={loading || !category || !duration}
          >
            {loading ? 'Logging...' : 'Log Session'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
