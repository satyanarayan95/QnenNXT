import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn("⚠ Supabase env vars missing. Database features will not work.");
}

// Server-side client with service role key (bypasses RLS)
// Uses a placeholder URL during build if env vars aren't set yet
export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseServiceKey || "placeholder-key",
  { auth: { persistSession: false } }
);
