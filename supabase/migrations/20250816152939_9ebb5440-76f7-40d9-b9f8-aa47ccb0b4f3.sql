-- Add activity validation rules and daily limits
CREATE TABLE public.activity_validation_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  activity_type TEXT NOT NULL,
  min_value INTEGER NOT NULL DEFAULT 1,
  max_value INTEGER NOT NULL,
  max_daily_count INTEGER,
  max_daily_xp INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(activity_type)
);

-- Insert validation rules for different activity types
INSERT INTO public.activity_validation_rules (activity_type, min_value, max_value, max_daily_count, max_daily_xp) VALUES
('Studying', 1, 480, 10, 500),  -- Max 8 hours per session, 10 sessions per day, 500 XP daily cap
('Fitness', 1, 300, 5, 300),    -- Max 5 hours per session, 5 sessions per day, 300 XP daily cap
('Sustainability', 1, 20, 3, 200); -- Max 20 eco actions per submission, 3 submissions per day, 200 XP daily cap

-- Add daily activity tracking table
CREATE TABLE public.daily_activity_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
  activity_type TEXT NOT NULL,
  total_count INTEGER NOT NULL DEFAULT 0,
  total_xp INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, activity_date, activity_type)
);

-- Enable RLS on new tables
ALTER TABLE public.activity_validation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_activity_stats ENABLE ROW LEVEL SECURITY;

-- RLS policies for validation rules (read-only for all authenticated users)
CREATE POLICY "Anyone can view validation rules" 
ON public.activity_validation_rules 
FOR SELECT 
TO authenticated
USING (true);

-- RLS policies for daily stats
CREATE POLICY "Users can view their own daily stats" 
ON public.daily_activity_stats 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own daily stats" 
ON public.daily_activity_stats 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own daily stats" 
ON public.daily_activity_stats 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Add updated_at trigger for daily stats
CREATE TRIGGER update_daily_activity_stats_updated_at
BEFORE UPDATE ON public.daily_activity_stats
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create validation function
CREATE OR REPLACE FUNCTION public.validate_activity_submission(
  p_user_id UUID,
  p_category TEXT,
  p_duration INTEGER,
  p_xp_earned INTEGER
) RETURNS BOOLEAN AS $$
DECLARE
  v_rules RECORD;
  v_daily_stats RECORD;
  v_activity_date DATE := CURRENT_DATE;
BEGIN
  -- Get validation rules for this activity type
  SELECT * INTO v_rules 
  FROM public.activity_validation_rules 
  WHERE activity_type = p_category;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid activity type: %', p_category;
  END IF;
  
  -- Check duration/value limits
  IF p_duration < v_rules.min_value OR p_duration > v_rules.max_value THEN
    RAISE EXCEPTION 'Activity duration must be between % and % minutes', v_rules.min_value, v_rules.max_value;
  END IF;
  
  -- Get current daily stats
  SELECT * INTO v_daily_stats 
  FROM public.daily_activity_stats 
  WHERE user_id = p_user_id 
    AND activity_date = v_activity_date 
    AND activity_type = p_category;
  
  -- Check daily limits
  IF FOUND THEN
    IF v_daily_stats.total_count >= v_rules.max_daily_count THEN
      RAISE EXCEPTION 'Daily limit reached for % activities (%)', p_category, v_rules.max_daily_count;
    END IF;
    
    IF v_daily_stats.total_xp + p_xp_earned > v_rules.max_daily_xp THEN
      RAISE EXCEPTION 'Daily XP limit would be exceeded for % (max: %)', p_category, v_rules.max_daily_xp;
    END IF;
  END IF;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to update daily stats
CREATE OR REPLACE FUNCTION public.update_daily_activity_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert or update daily stats
  INSERT INTO public.daily_activity_stats (user_id, activity_date, activity_type, total_count, total_xp)
  VALUES (NEW.user_id, CURRENT_DATE, NEW.category, 1, NEW.xp_earned)
  ON CONFLICT (user_id, activity_date, activity_type)
  DO UPDATE SET 
    total_count = daily_activity_stats.total_count + 1,
    total_xp = daily_activity_stats.total_xp + NEW.xp_earned,
    updated_at = now();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to update daily stats after activity insertion
CREATE TRIGGER update_daily_stats_after_activity
AFTER INSERT ON public.activities
FOR EACH ROW
EXECUTE FUNCTION public.update_daily_activity_stats();