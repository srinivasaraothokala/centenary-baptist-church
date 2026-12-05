import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
const supabaseKey = (process.env.SUPABASE_SERVICE_KEY || '').trim();

function createUnconfiguredSupabaseStub() {
  const err = new Error('Backend Supabase is not configured (missing SUPABASE_URL or SUPABASE_SERVICE_KEY).');
  const createChain = () => {
    const chain = new Proxy(() => chain, {
      get(_target, prop) {
        if (prop === 'then') {
          return (resolve) => resolve({ data: null, error: err });
        }
        if (prop === 'getPublicUrl') {
          return () => ({ data: { publicUrl: '' }, error: err });
        }
        return chain;
      },
      apply() {
        return chain;
      }
    });
    return chain;
  };
  return createChain();
}

if (!supabaseUrl || !supabaseKey) {
  console.error('[FATAL] Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variable.');
}

export const supabase = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey, { auth: { autoRefreshToken: false, persistSession: false } })
  : createUnconfiguredSupabaseStub();
