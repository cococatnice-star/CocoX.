# Set up the CocoX [Owner] key

This change makes the owner key verification happen on the Supabase server. The key is no longer checked in browser code.

1. In Supabase Dashboard, open **SQL Editor** and run `supabase/owner-name-protection.sql`.
2. In the project terminal, install/use the Supabase CLI and link this project if it is not linked already.
3. Set the server-only secret (choose your existing owner key as its value):

   ```sh
   supabase secrets set COCOX_OWNER_KEY='YOUR_OWNER_KEY'
   ```

4. Deploy the verification function:

   ```sh
   supabase functions deploy verify-owner
   ```

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge Functions automatically. Do not put the service-role key or `COCOX_OWNER_KEY` in the site's `.env`, `VITE_` variables, or browser code.

After deployment, open Coconut Water, make sure chat has connected, press **Ctrl+A**, enter the owner key, and send a chat message. The function registers the current anonymous Supabase user as the owner, so you do not need to create a separate account or copy a UUID.

If the function has not been deployed or the SQL has not been run, verification will fail safely and the reserved name will remain blocked.
