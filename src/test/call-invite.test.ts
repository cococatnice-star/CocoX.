import { describe, expect, it } from "vitest";
import { makeCallInvite, parseCallInvite } from "@/components/cocox/call-invite";

const ROOM = "3f2b8c1e-9a4d-4e7b-8c21-5d6f7a8b9c0d";

describe("call invites", () => {
  it("reads back a voice call and a face call invite", () => {
    expect(parseCallInvite(makeCallInvite("voice", ROOM))).toEqual({ kind: "voice", roomId: ROOM });
    expect(parseCallInvite(makeCallInvite("video", ROOM))).toEqual({ kind: "video", roomId: ROOM });
  });
  it("treats normal messages as messages, not calls", () => {
    expect(parseCallInvite("want to call?")).toBeNull();
    expect(parseCallInvite(`hey [[cocox-call:voice:${ROOM}]]`)).toBeNull();
    expect(parseCallInvite("[[cocox-call:voice:not-a-room]]")).toBeNull();
  });
});
