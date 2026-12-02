// lib/supabase/admin.js
// Server-only Supabase client that uses the secret / service-role key.
// It BYPASSES Row Level Security, so it must never be imported by client components.
import "server-only"; // build fails if a client component imports this file (npm i server-only)
import { createClient } from "@lib/supabase/supabase-js";

let adminClient = null;

export function getSupabaseAdmin() {
  if (adminClient) return adminClient;

  const url =  process.env.NEXT_PUBLIC_SUPABASE_URL;
  
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !secretKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY / SUPABASE_SERVICE_ROLE_KEY");
  }

  adminClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return adminClient;
}