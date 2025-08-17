-- Fix missing RLS policies for goal_milestones table
CREATE POLICY "Users can update milestones for their goals" ON public.goal_milestones
FOR UPDATE 
USING (EXISTS (
  SELECT 1 FROM public.user_goals 
  WHERE user_goals.id = goal_milestones.goal_id 
  AND user_goals.user_id = auth.uid()
));

CREATE POLICY "Users can delete milestones for their goals" ON public.goal_milestones
FOR DELETE 
USING (EXISTS (
  SELECT 1 FROM public.user_goals 
  WHERE user_goals.id = goal_milestones.goal_id 
  AND user_goals.user_id = auth.uid()
));

-- Fix missing RLS policies for detailed_metrics table
CREATE POLICY "Users can update their own metrics" ON public.detailed_metrics
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own metrics" ON public.detailed_metrics
FOR DELETE 
USING (auth.uid() = user_id);

-- Update activity validation rules to prevent XP gaming
UPDATE public.activity_validation_rules 
SET 
  max_value = CASE 
    WHEN activity_type = 'Studying' THEN 480  -- 8 hours max
    WHEN activity_type = 'Fitness' THEN 300   -- 5 hours max
    WHEN activity_type = 'Sustainability' THEN 20  -- 20 actions max
    ELSE max_value
  END,
  max_daily_xp = CASE 
    WHEN activity_type = 'Studying' THEN 2400    -- 480 min * 5 XP/min
    WHEN activity_type = 'Fitness' THEN 1500     -- 300 min * 5 XP/min  
    WHEN activity_type = 'Sustainability' THEN 400  -- 20 actions * 20 XP/action
    ELSE max_daily_xp
  END,
  max_daily_count = CASE
    WHEN activity_type = 'Studying' THEN 10      -- 10 sessions per day max
    WHEN activity_type = 'Fitness' THEN 10       -- 10 sessions per day max
    WHEN activity_type = 'Sustainability' THEN 5 -- 5 submissions per day max
    ELSE max_daily_count
  END
WHERE activity_type IN ('Studying', 'Fitness', 'Sustainability');

-- Clean up any users with unrealistic XP (over 1 million)
UPDATE public.users 
SET 
  xp = LEAST(xp, 999999),  -- Cap at 999,999 XP
  level = LEAST(level, 999) -- Cap at level 999
WHERE xp > 999999 OR level > 999;