-- Fix security issues: Set search_path for functions
CREATE OR REPLACE FUNCTION public.validate_activity_submission(
  p_user_id UUID,
  p_category TEXT,
  p_duration INTEGER,
  p_xp_earned INTEGER
) RETURNS BOOLEAN 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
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
$$;

-- Update other functions with proper search_path
CREATE OR REPLACE FUNCTION public.update_daily_activity_stats()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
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
$$;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_goal_progress()
RETURNS TRIGGER 
LANGUAGE plpgsql 
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  -- Update XP goals
  UPDATE public.user_goals 
  SET current_value = (
    SELECT COALESCE(SUM(xp_earned), 0) 
    FROM public.activities 
    WHERE user_id = NEW.user_id 
    AND timestamp >= (SELECT created_at FROM public.user_goals WHERE id = user_goals.id)
  ),
  updated_at = now()
  WHERE user_id = NEW.user_id 
  AND goal_type = 'xp_target' 
  AND is_active = true;

  -- Update eco action goals
  UPDATE public.user_goals 
  SET current_value = (
    SELECT COUNT(*) 
    FROM public.activities 
    WHERE user_id = NEW.user_id 
    AND category = 'Sustainability'
    AND timestamp >= (SELECT created_at FROM public.user_goals WHERE id = user_goals.id)
  ),
  updated_at = now()
  WHERE user_id = NEW.user_id 
  AND goal_type = 'eco_actions' 
  AND is_active = true;

  -- Update study time goals (convert minutes to total)
  UPDATE public.user_goals 
  SET current_value = (
    SELECT COALESCE(SUM(duration), 0) 
    FROM public.activities 
    WHERE user_id = NEW.user_id 
    AND category = 'Studying'
    AND timestamp >= (SELECT created_at FROM public.user_goals WHERE id = user_goals.id)
  ),
  updated_at = now()
  WHERE user_id = NEW.user_id 
  AND goal_type = 'study_time' 
  AND is_active = true;

  RETURN NEW;
END;
$$;