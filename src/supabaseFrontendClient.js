import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function createUnconfiguredFrontendStub() {
  const err = new Error('Authentication is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  return {
    auth: {
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } };
      },
      async getSession() {
        return { data: { session: null }, error: err };
      },
      async getUser() {
        return { data: { user: null }, error: err };
      },
      async signInWithPassword() {
        return { data: { user: null, session: null }, error: err };
      },
      async signOut() {
        return { error: null };
      }
    }
  };
}

if (!supabaseUrl || !supabaseKey) {
  console.error('Supabase configuration is missing. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.');
}

export const supabaseClient = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey)
  : createUnconfiguredFrontendStub();
