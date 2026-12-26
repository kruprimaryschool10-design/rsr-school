import { createClient } from '@supabase/supabase-js';

const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
const key = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

export const isCloudConfigured = Boolean(url && key);

export const supabase = isCloudConfigured
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'rsr_auth' }
    })
  : null;

// Staff sign in with a username. Supabase Auth needs an email, so one is derived from it.
// ".local" can never be a real mailbox, so no message about an account can reach a stranger.
export const usernameToEmail = username => `${String(username).trim().toLowerCase()}@staff.rsr-school.local`;
