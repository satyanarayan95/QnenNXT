-- ============================================
-- QuenNXT Database Schema for Supabase
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================

-- 1. Users (synced from NextAuth on login)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  image TEXT,
  role TEXT DEFAULT 'bde',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Leads
CREATE TABLE IF NOT EXISTS leads (
  id SERIAL PRIMARY KEY,
  contact_name TEXT,
  company_name TEXT,
  phone TEXT,
  email TEXT,
  website TEXT,
  linkedin TEXT,
  twitter TEXT,
  industry TEXT,
  company_size TEXT,
  location TEXT,
  lead_source TEXT,
  lead_quality TEXT DEFAULT 'Cold',
  quality_score INTEGER,
  reason_for_shortlisting TEXT,
  pain_points TEXT,
  decision_maker TEXT DEFAULT 'Yes',
  lead_status TEXT DEFAULT 'New',
  reachout_timeline TEXT,
  first_reachout_date DATE,
  reachout_method TEXT,
  lead_response TEXT,
  response_date DATE,
  connected_date_time TEXT,
  follow_up_count INTEGER DEFAULT 0,
  next_follow_up_date DATE,
  meeting_scheduled TEXT DEFAULT 'No',
  meeting_date_time TEXT,
  deal_value NUMERIC,
  conversion_probability INTEGER,
  lead_found_date DATE,
  notes TEXT,
  owner_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Attendance
CREATE TABLE IF NOT EXISTS attendance (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  date DATE NOT NULL,
  status TEXT DEFAULT 'idle',
  punch_in_time TIMESTAMPTZ,
  sessions JSONB DEFAULT '[]',
  elapsed_seconds INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

-- 4. Daily Objectives
CREATE TABLE IF NOT EXISTS objectives (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  date DATE NOT NULL,
  html TEXT NOT NULL,
  done BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Weekly Goals
CREATE TABLE IF NOT EXISTS weekly_goals (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  week_start DATE NOT NULL,
  week_goal TEXT DEFAULT '',
  day_goals JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, week_start)
);

-- 6. Activity Logs
CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  user_email TEXT NOT NULL,
  user_name TEXT,
  role TEXT,
  action TEXT NOT NULL,
  details JSONB DEFAULT '{}',
  flag TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_leads_owner ON leads(owner_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(lead_status);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance(user_id, date);
CREATE INDEX IF NOT EXISTS idx_objectives_user_date ON objectives(user_id, date);
CREATE INDEX IF NOT EXISTS idx_weekly_goals_user_week ON weekly_goals(user_id, week_start);
CREATE INDEX IF NOT EXISTS idx_activity_logs_email ON activity_logs(user_email);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at);
