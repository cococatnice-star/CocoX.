<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->


## Project rules

- The CocoX browser UI lives in `src/components/cocox/` with hand-written styles in `src/cocox.css` (imported from `src/styles.css`). Why: ported as-is from the user's earlier project to keep its exact look.
- In-app browser proxy: one engine in `src/components/cocox/proxy.ts`, Scramjet (`/public/scram`, libcurl transport over a bare-mux Wisp connection); YouTube video addresses can open in YouTube's embed player. Why: the user asked for Scramjet only.
- Chat, friends, DMs and calls use the user's own Supabase project through `src/lib/supabase.ts` (anonymous sign-in, publishable values in `.env`), not Lovable Cloud. Why: the app is built on nickname-only anonymous sessions and its live data is there. Schema changes are SQL files in `supabase/` that the user runs in their Supabase SQL editor.
- App-wide social state (private-message alerts, calls) lives in `useCocoXSocial` in `src/components/cocox/social.tsx`, mounted once in `CocoXApp`. Why: alerts and incoming calls must reach the user on every screen, not only the chat screen.
- A call is started by inserting a DM whose content is a call invite (`call-invite.ts`); WebRTC signalling then runs on a Realtime broadcast room named by the invite's random id. Why: DM inserts are friends-only by RLS, so this needs no extra tables and strangers cannot ring or join.
- `OPENROUTER_API_KEY` for CocoX AI is read from `process.env` inside the `/api/ai` handler only. Why: the hosting runtime has no local files, so the old `idk.env` loader was dropped.
- The user also deploys this app on Render: `vite.config.ts` switches Nitro to `node-server` only when `RENDER` is set, and `npm start` runs `.output/server/index.mjs`. Why: Render starts a Node process, while Lovable hosting needs the default target. Keep both the `start` script and that switch.
- The Games screen is `src/components/cocox/GamesScreen.tsx`: a searchable grid from the `cocoxGames` list, each game opened in the publisher's game-only frame (`gameFrameUrl`), never from game files copied into this project. Why: the user wants one click to open just the game, and the games are not ours to rehost.
- The app shell is "Coconut Water OS" (name in `OS_NAME`; code identifiers, file names, `coconut://` addresses and the chat owner name `CocoX [Owner]` keep the old CocoX spelling), a Windows-style desktop in `src/components/cocox/os.tsx` with styles in `src/cocox-os.css`: wallpaper `public/cocox-os-wallpaper.png` (a real file, so it also works on Render), desktop icons, taskbar, Start menu, and every screen shown inside `OsWindow`. Why: the user asked for the whole UI to look like Windows; add new screens to `osApps` in `CocoXApp.tsx` rather than building separate navigation.
- The Browser app is not shown in `OsWindow`: `CocoXApp` renders `BrowserWindow` filling the screen above the taskbar (`os-fullscreen` hides only the desktop); Home returns to the desktop. Why: the user wants the original browser look but with the Windows bar visible.
- `OsWindow` dragging writes the transform to the DOM once per frame and commits to state on release. Why: re-rendering embedded app frames on every pointer move made the desktop feel slow.
- Windows helpers at the project root: `install.cmd` (npm install, then start), `start.cmd` (`npm run dev`), `upload-to-github.cmd` (re-init git and force-push to the user's repo). Why: the user runs and uploads the downloaded zip from Command Prompt; keep them CRLF.
- `cocoxGames` entries carry `cover` (publisher picture); list only games the publisher marks available. Why: archived ones open to an error page.
- Browser `about:blank` tab is the home tab: `ClassicHome`, address `coconut://home`, no old dock. Why: user wants the old home minus that dock.
- Call servers come from `callIceServers` in `src/components/cocox/call-network.ts`: public STUN plus an optional TURN relay read from `VITE_TURN_URLS` / `VITE_TURN_USERNAME` / `VITE_TURN_CREDENTIAL`. Why: calls fail on strict networks without a relay, and the relay is the owner's own account, not something to hard-code.
- Game entries beyond the first batch live in `src/components/cocox/games-more.ts` and are joined into `cocoxGames` in `GamesScreen.tsx`. Why: the list is too long to keep beside the screen code; add new batches there.
- First-visit welcome flow is `OsWelcome` in `src/components/cocox/welcome.tsx`, shown before the lock screen until a done flag is in the browser's localStorage; its `whatsNew` list is the change log visitors see. Why: the question is asked once per device without needing an account; update `whatsNew` with each release.
