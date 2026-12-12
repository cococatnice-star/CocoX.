import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env["VITE_SUPABASE_URL"];
const supabasePublishableKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

export const supabase =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      })
    : null;

let pendingSession: Promise<string | null> | null = null;

// One shared anonymous sign-in. Two parallel sign-ins create two different users, and the app
// then acts as one while its saved session belongs to the other (sends and alerts get refused).
export function ensureChatUserId(): Promise<string | null> {
  const client = supabase;
  if (!client) return Promise.resolve(null);
  pendingSession ??= (async () => {
    const { data } = await client.auth.getSession();
    if (data.session) return data.session.user.id;
    const result = await client.auth.signInAnonymously();
    if (result.error) throw result.error;
    return result.data.session?.user.id ?? null;
  })().finally(() => {
    pendingSession = null;
  });
  return pendingSession;
}
