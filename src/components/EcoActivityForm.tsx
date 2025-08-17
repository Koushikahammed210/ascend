import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Leaf } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export const EcoActivityForm = () => {
  const [actions, setActions] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !actions) return;

    const actionCount = parseInt(actions);
    
    // Validate action limits
    if (actionCount < 1 || actionCount > 20) {
      toast({
        title: "Invalid Number of Actions",
        description: "Please enter between 1 and 20 eco actions per submission.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const xpEarned = actionCount * 10; // Updated to 10 XP per eco action
      
      // Validate against database rules first
      const { error: validationError } = await supabase.rpc('validate_activity_submission', {
        p_user_id: user.id,
        p_category: 'Sustainability',
        p_duration: actionCount,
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
          category: 'Sustainability',
          duration: actionCount,
          xp_earned: xpEarned,
          timestamp: new Date().toISOString(),
          description: `${actionCount} eco actions completed`
        });

      if (activityError) throw activityError;

      // Get or create user record
      let { data: userData, error: userFetchError } = await (supabase as any)
        .from('users')
        .select('xp, level')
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
          .select('xp, level')
          .single();

        if (createError) throw createError;
        userData = newUser;
      }

      const newXp = (userData?.xp || 0) + xpEarned;
      const newLevel = Math.floor(newXp / 100) + 1;

      const { error: updateError } = await (supabase as any)
        .from('users')
        .update({
          xp: newXp,
          level: newLevel
        })
        .eq('id', user.id);

      if (updateError) throw updateError;

      const co2Saved = (actionCount * 0.5).toFixed(1); // Estimate 0.5kg CO2 per action

      toast({
        title: "Eco Activity Logged!",
        description: `+${xpEarned} XP earned! Estimated ${co2Saved}kg CO2 saved!`,
      });

      setActions('');
    } catch (error) {
      console.error('Error logging eco activity:', error);
      toast({
        title: "Error",
        description: "Failed to log eco activity. Please try again.",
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
          <Leaf className="h-5 w-5 text-eco-500 mr-2" />
          Log Eco Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="actions">Number of Eco Actions</Label>
            <Input
              id="actions"
              type="number"
              value={actions}
              onChange={(e) => setActions(e.target.value)}
              placeholder="Enter number of eco actions"
              min="1"
              max="20"
              required
            />
            <p className="text-xs text-gray-500">
              Max 20 eco actions per submission. Examples: recycling, using public transport, reducing water usage
            </p>
          </div>
          
          <Button 
            type="submit" 
            className="w-full gradient-eco text-white" 
            disabled={loading || !actions}
          >
            {loading ? 'Logging...' : 'Log Eco Activity'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
