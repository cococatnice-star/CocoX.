# Coconut Water Chat setup

## Supabase settings

1. In Supabase, open **Authentication → Sign In / Providers** and enable **Anonymous Sign-Ins**.
2. The project URL and publishable key are set in `.env` for this project. They are public frontend values; never add a `service_role` or secret key to the browser app.
3. In **SQL Editor**, run `supabase/chat-reports.sql` once. The `messages` table and its basic read/insert policies should already exist from the first setup step.
4. Confirm `public.messages` is enabled in the `supabase_realtime` publication (the original setup SQL added it).

## Deploying

The app reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` at build time. If you remove `.env` from the repository, add those exact names and values under Render → Environment before deploying.

## Chat behavior

- One shared community room; no direct messages.
- Display names are nicknames saved in the current browser.
- Incoming messages create a right-side notification and unread count, including while the in-app browser is open.
- Users can locally block another sender and submit a report for review.
- The supplied SQL adds basic link/contact-detail checks and a server-side send-rate limit.

## Calls on strict networks

Voice and face calls connect directly between two people. Some networks (school Wi-Fi, mobile data, some routers) block that, and the call then needs a relay (a TURN server). Create a free TURN account (for example Metered or Cloudflare Calls), then add these to `.env` and to Render → Environment, and rebuild:

```
VITE_TURN_URLS=turn:your-relay:80,turns:your-relay:443?transport=tcp
VITE_TURN_USERNAME=your-username
VITE_TURN_CREDENTIAL=your-password
```

Without these the app still calls over direct connections only.

## Group chats and group calls

Run `supabase/group-chats.sql` once in Supabase SQL Editor after `friends-dms.sql`. The Friends sidebar then has a Groups section with a + button. Create a group by selecting accepted friends. Group messages sync live through Supabase Realtime.

The **Voice / Face Call** button opens a shared Jitsi room for that group in a new tab. Everyone must open the same group's call link to join; microphone/camera permissions are required. For production/private calls, configure a managed Jitsi deployment or another authenticated SFU provider. The public meet.jit.si service is an external service and is not controlled by Coconut Water.
