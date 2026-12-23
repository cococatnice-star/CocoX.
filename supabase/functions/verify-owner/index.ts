import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const ownerKey = Deno.env.get("COCOX_OWNER_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !ownerKey) {
    return json({ error: "Owner verification is not configured on the server." }, 500);
  }

  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return json({ error: "Sign in to chat before using the owner key." }, 401);

  let body: { ownerKey?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (typeof body.ownerKey !== "string" || body.ownerKey !== ownerKey) {
    return json({ error: "Incorrect owner key." }, 403);
  }

  // Validate the caller's actual Supabase session. Never trust a user ID
  // supplied by the browser.
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Your chat session expired. Refresh and try again." }, 401);

  // Only this server-side function uses the service-role key to register the
  // authenticated user. The service-role key is never sent to the browser.
  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: insertError } = await admin
    .from("cocox_owner_accounts")
    .upsert({ user_id: authData.user.id }, { onConflict: "user_id" });

  if (insertError) {
    console.error("Could not register verified owner:", insertError.message);
    return json({ error: "Owner verification could not be saved. Check the owner-name SQL setup." }, 500);
  }

  return json({ verified: true });
});
