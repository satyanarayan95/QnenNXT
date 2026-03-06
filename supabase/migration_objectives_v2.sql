-- Migration: Add mandatory objectives on punch-in/out, weekly goals submission lock, and objectives submission lock
-- Run this in Supabase SQL Editor before testing

-- 1. attendance: store what BDE planned (punch-in) and accomplished (punch-out)
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS punch_in_objectives text DEFAULT '';
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS punch_out_summary text DEFAULT '';

-- 2. weekly_goals: submission lock + last week review
ALTER TABLE weekly_goals ADD COLUMN IF NOT EXISTS submitted boolean DEFAULT false;
ALTER TABLE weekly_goals ADD COLUMN IF NOT EXISTS last_week_review text DEFAULT '';

-- 3. objectives: submission lock per objective
ALTER TABLE objectives ADD COLUMN IF NOT EXISTS submitted boolean DEFAULT false;
