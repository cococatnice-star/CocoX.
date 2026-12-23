import { describe, expect, it } from "vitest";
import { buildIceServers, hasCallRelay } from "@/components/cocox/call-network";

describe("call network", () => {
  it("has no relay until the owner sets one", () => {
    expect(hasCallRelay(buildIceServers({}))).toBe(false);
    expect(hasCallRelay(buildIceServers({ urls: "turn:relay.example.com:443", username: "me" }))).toBe(false);
  });
  it("uses the owner's relay when all three values are set", () => {
    const servers = buildIceServers({ urls: "turn:relay.example.com:80, turns:relay.example.com:443?transport=tcp, nonsense", username: "me", credential: "pw" });
    expect(hasCallRelay(servers)).toBe(true);
    expect(servers.at(-1)).toEqual({ urls: ["turn:relay.example.com:80", "turns:relay.example.com:443?transport=tcp"], username: "me", credential: "pw" });
  });
});
