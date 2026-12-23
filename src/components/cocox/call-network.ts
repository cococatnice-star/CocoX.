// Which servers a call may use to find a path between two people.
// STUN alone fails on strict networks (school, mobile data, some home routers); a TURN relay carries the call there.
// The relay is the owner's own account, set with VITE_TURN_URLS (comma-separated), VITE_TURN_USERNAME and VITE_TURN_CREDENTIAL.
const STUN_URLS = [
  "stun:stun.l.google.com:19302",
  "stun:stun1.l.google.com:19302",
  "stun:stun2.l.google.com:19302",
  "stun:stun.cloudflare.com:3478",
];

export type CallNetworkEnv = { urls?: string | undefined; username?: string | undefined; credential?: string | undefined };

export function buildIceServers(env: CallNetworkEnv): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: STUN_URLS }];
  const urls = (env.urls ?? "").split(",").map((url) => url.trim()).filter((url) => /^turns?:/.test(url));
  const username = env.username?.trim();
  const credential = env.credential?.trim();
  if (urls.length > 0 && username && credential) servers.push({ urls, username, credential });
  return servers;
}

export function hasCallRelay(servers: RTCIceServer[]): boolean {
  return servers.some((server) => [server.urls].flat().some((url) => /^turns?:/.test(url)));
}

export const callIceServers = buildIceServers({
  urls: import.meta.env["VITE_TURN_URLS"],
  username: import.meta.env["VITE_TURN_USERNAME"],
  credential: import.meta.env["VITE_TURN_CREDENTIAL"],
});
