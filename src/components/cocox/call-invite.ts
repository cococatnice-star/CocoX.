// A call starts as a private message with this exact shape, so only accepted friends can ring each other
// (the database only lets friends message) and only the two of them learn the call room.
export type CallKind = "voice" | "video";
export type CallInvite = { kind: CallKind; roomId: string };

const INVITE_PATTERN = /^\[\[cocox-call:(voice|video):([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\]\]$/;

export function makeCallInvite(kind: CallKind, roomId: string): string {
  return `[[cocox-call:${kind}:${roomId}]]`;
}

export function parseCallInvite(content: string): CallInvite | null {
  const match = INVITE_PATTERN.exec(content.trim());
  const kind = match?.[1];
  const roomId = match?.[2];
  if (!roomId || (kind !== "voice" && kind !== "video")) return null;
  return { kind, roomId };
}

export function callInviteLabel(kind: CallKind): string {
  return kind === "video" ? "📹 Started a face call" : "📞 Started a voice call";
}
