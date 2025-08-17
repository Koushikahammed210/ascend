
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key';

// Check if we have real Supabase credentials
export const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for our database tables
export interface User {
  id: string;
  email: string;
  xp: number;
  level: number;
  streak: number;
  last_activity_date?: string;
}

export interface Activity {
  id: string;
  user_id: string;
  category: 'Studying' | 'Fitness' | 'Sustainability';
  duration: number;
  xp_earned: number;
  timestamp: string;
  description?: string;
