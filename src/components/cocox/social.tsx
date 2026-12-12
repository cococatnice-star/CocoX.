import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { MessageCircle, Mic, MicOff, Phone, PhoneOff, Video, VideoOff, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { callIceServers, hasCallRelay } from "./call-network";
import { makeCallInvite, parseCallInvite, type CallKind } from "./call-invite";

export type CallPeer = { id: string; username: string; avatar_url: string | null };
export type DmNotice = { id: number; senderId: string; displayName: string; content: string };
type InboxMessage = { id: number; sender_id: string; recipient_id: string; content: string };
type CallState =
  | { phase: "idle" }
  | { phase: "outgoing" | "incoming" | "connecting" | "active"; kind: CallKind; roomId: string; peer: CallPeer };
type Signal = { type?: unknown; sdp?: unknown; candidate?: unknown };

const RING_MS = 45000;
const RETRY_MS = 15000;
const NO_PATH_NOTE = hasCallRelay(callIceServers)
  ? "The call couldn't connect on this network."
  : "This network blocks direct calls. Try another Wi-Fi or mobile data.";

// Lives at the top of the app so private-message alerts and calls reach the user on every screen.
export function useCocoXSocial(userId: string | null) {
  const [dmNotices, setDmNotices] = useState<DmNotice[]>([]);
  const [openDmRequest, setOpenDmRequest] = useState<string | null>(null);
  const [call, setCallState] = useState<CallState>({ phase: "idle" });
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [callNote, setCallNote] = useState("");

  const callRef = useRef<CallState>(call);
  const activeDmRef = useRef<string | null>(null);
  const peers = useRef<Record<string, CallPeer>>({});
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);
  const ringTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCaller = useRef(false);
  const retried = useRef(false);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function setCall(next: CallState) {
    callRef.current = next;
    setCallState(next);
  }

  function showNote(text: string) {
    setCallNote(text);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setCallNote(""), 4500);
  }

  function cleanup(note?: string) {
    if (ringTimer.current) clearTimeout(ringTimer.current);
    ringTimer.current = null;
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = null;
    retried.current = false;
    pcRef.current?.close();
    pcRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    pendingIce.current = [];
    if (channelRef.current && supabase) void supabase.removeChannel(channelRef.current);
    channelRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setMuted(false);
    setCameraOff(false);
    setCall({ phase: "idle" });
    if (note) showNote(note);
  }

  function send(payload: Record<string, unknown>) {
    void channelRef.current?.send({ type: "broadcast", event: "signal", payload });
  }

  async function getMedia(kind: CallKind): Promise<MediaStream | null> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: kind === "video" });
      streamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch {
      showNote(kind === "video" ? "Allow your camera and microphone to face call." : "Allow your microphone to call.");
      return null;
    }
  }

  function createPeerConnection(stream: MediaStream) {
    const pc = new RTCPeerConnection({ iceServers: callIceServers, iceCandidatePoolSize: 2 });
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    pc.onicecandidate = (event) => {
      if (event.candidate) send({ type: "ice", candidate: event.candidate.toJSON() });
    };
    pc.ontrack = (event) => setRemoteStream(event.streams[0] ?? new MediaStream([event.track]));
    pc.onconnectionstatechange = () => {
      if (pcRef.current !== pc) return;
      const current = callRef.current;
      if (pc.connectionState === "connected" && current.phase === "connecting") setCall({ ...current, phase: "active" });
      if (pc.connectionState === "connected" && retryTimer.current) { clearTimeout(retryTimer.current); retryTimer.current = null; }
      if (pc.connectionState !== "failed") return;
      // One more try over a fresh path before giving up; the person who called sends the new offer.
      if (retried.current) { send({ type: "end" }); cleanup(NO_PATH_NOTE); return; }
      retried.current = true;
      retryTimer.current = setTimeout(() => {
        if (pcRef.current === pc && pc.connectionState !== "connected") { send({ type: "end" }); cleanup(NO_PATH_NOTE); }
      }, RETRY_MS);
      if (isCaller.current) {
        void pc.createOffer({ iceRestart: true })
          .then((offer) => pc.setLocalDescription(offer).then(() => send({ type: "offer", sdp: offer })))
          .catch(() => undefined);
      }
    };
    pcRef.current = pc;
    return pc;
  }

  async function flushIce(pc: RTCPeerConnection) {
    const queued = pendingIce.current;
    pendingIce.current = [];
    for (const candidate of queued) await pc.addIceCandidate(candidate).catch(() => undefined);
  }

  async function handleSignal(signal: Signal) {
    const current = callRef.current;
    if (current.phase === "idle") return;
    try {
      if (signal.type === "accept" && current.phase === "outgoing") {
        const stream = streamRef.current;
        if (!stream) return;
        if (ringTimer.current) clearTimeout(ringTimer.current);
        setCall({ ...current, phase: "connecting" });
        isCaller.current = true;
        const pc = createPeerConnection(stream);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        send({ type: "offer", sdp: offer });
      } else if (signal.type === "decline" && current.phase === "outgoing") {
        cleanup(`${current.peer.username} said no to the call.`);
      } else if (signal.type === "offer" && pcRef.current && (current.phase === "connecting" || current.phase === "active")) {
        const pc = pcRef.current;
        await pc.setRemoteDescription(signal.sdp as RTCSessionDescriptionInit);
        await flushIce(pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        send({ type: "answer", sdp: answer });
      } else if (signal.type === "answer" && pcRef.current) {
        await pcRef.current.setRemoteDescription(signal.sdp as RTCSessionDescriptionInit);
        await flushIce(pcRef.current);
      } else if (signal.type === "ice" && signal.candidate) {
        const candidate = signal.candidate as RTCIceCandidateInit;
        if (pcRef.current?.remoteDescription) await pcRef.current.addIceCandidate(candidate).catch(() => undefined);
        else pendingIce.current.push(candidate);
      } else if (signal.type === "end") {
        cleanup(current.phase === "incoming" ? `Missed call from ${current.peer.username}.` : "Call ended.");
      }
    } catch {
      send({ type: "end" });
      cleanup("The call couldn't connect.");
    }
  }
  const signalRef = useRef(handleSignal);
  signalRef.current = handleSignal;

  async function joinRoom(roomId: string) {
    if (!supabase) throw new Error("Chat isn't connected.");
    const channel = supabase.channel(`cocox-call-${roomId}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "signal" }, ({ payload }) => { void signalRef.current((payload ?? {}) as Signal); });
    channelRef.current = channel;
    await new Promise<void>((resolve, reject) => {
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") resolve();
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") reject(new Error("Couldn't reach the call."));
      });
    });
  }

  async function getPeer(id: string): Promise<CallPeer> {
    const known = peers.current[id];
    if (known) return known;
    const { data } = await supabase!.from("profiles").select("id,username,avatar_url").eq("id", id).maybeSingle();
    const peer: CallPeer = data ? (data as CallPeer) : { id, username: "A friend", avatar_url: null };
    if (data) peers.current[id] = peer;
    return peer;
  }

  async function startCall(peer: CallPeer, kind: CallKind) {
    if (!supabase || !userId || callRef.current.phase !== "idle") return;
    const roomId = crypto.randomUUID();
    setCall({ phase: "outgoing", kind, roomId, peer });
    const stream = await getMedia(kind);
    if (!stream) { setCall({ phase: "idle" }); return; }
    try {
      await joinRoom(roomId);
      const { error } = await supabase.from("direct_messages").insert({ sender_id: userId, recipient_id: peer.id, content: makeCallInvite(kind, roomId) });
      if (error) throw error;
    } catch {
      cleanup("Couldn't start the call. You can only call accepted friends.");
      return;
    }
    ringTimer.current = setTimeout(() => {
      send({ type: "end" });
      cleanup(`${peer.username} didn't answer.`);
    }, RING_MS);
  }

  async function acceptCall() {
    const current = callRef.current;
    if (current.phase !== "incoming") return;
    if (ringTimer.current) clearTimeout(ringTimer.current);
    const stream = await getMedia(current.kind);
    if (callRef.current.phase !== "incoming") { stream?.getTracks().forEach((track) => track.stop()); return; }
    if (!stream) { send({ type: "decline" }); cleanup(); return; }
    setCall({ ...current, phase: "connecting" });
    isCaller.current = false;
    createPeerConnection(stream);
    send({ type: "accept" });
  }

  function declineCall() {
    if (callRef.current.phase !== "incoming") return;
    send({ type: "decline" });
    cleanup();
  }

  function hangUp() {
    if (callRef.current.phase === "idle") return;
    send({ type: "end" });
    cleanup("Call ended.");
  }

  function toggleMute() {
    const next = !muted;
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  }

  function toggleCamera() {
    const next = !cameraOff;
    streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = !next; });
    setCameraOff(next);
  }

  async function handleInbox(message: InboxMessage) {
    if (!userId || message.sender_id === userId) return;
    const invite = parseCallInvite(message.content);
    const peer = await getPeer(message.sender_id);
    if (invite) {
      if (callRef.current.phase !== "idle") return;
      setCall({ phase: "incoming", kind: invite.kind, roomId: invite.roomId, peer });
      try {
        await joinRoom(invite.roomId);
      } catch {
        cleanup();
        return;
      }
      ringTimer.current = setTimeout(() => cleanup(`Missed call from ${peer.username}.`), RING_MS);
      return;
    }
    if (activeDmRef.current === message.sender_id) return;
    setDmNotices((current) => [{ id: message.id, senderId: message.sender_id, displayName: peer.username, content: message.content }, ...current.filter((notice) => notice.id !== message.id)].slice(0, 3));
  }
  const inboxRef = useRef(handleInbox);
  inboxRef.current = handleInbox;

  useEffect(() => {
    if (!supabase || !userId) return;
    const client = supabase;
    const channel = client.channel(`cocox-inbox-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages", filter: `recipient_id=eq.${userId}` }, (payload) => {
        void inboxRef.current(payload.new as InboxMessage);
      })
      .subscribe();
    return () => { void client.removeChannel(channel); };
  }, [userId]);

  // Leaving the page ends the call for the other person too.
  useEffect(() => {
    const onLeave = () => { if (callRef.current.phase !== "idle") void channelRef.current?.send({ type: "broadcast", event: "signal", payload: { type: "end" } }); };
    window.addEventListener("pagehide", onLeave);
    return () => window.removeEventListener("pagehide", onLeave);
  }, []);

  const setActiveDm = useCallback((id: string | null) => {
    activeDmRef.current = id;
    if (id) setDmNotices((current) => current.filter((notice) => notice.senderId !== id));
  }, []);
  const dismissDmNotice = useCallback((id: number) => setDmNotices((current) => current.filter((notice) => notice.id !== id)), []);
  const requestOpenDm = useCallback((id: string) => setOpenDmRequest(id), []);
  const clearOpenDmRequest = useCallback(() => setOpenDmRequest(null), []);

  return {
    dmNotices, dismissDmNotice, setActiveDm, openDmRequest, requestOpenDm, clearOpenDmRequest,
    call, callNote, localStream, remoteStream, muted, cameraOff,
    startCall, acceptCall, declineCall, hangUp, toggleMute, toggleCamera,
  };
}

export type CocoXSocial = ReturnType<typeof useCocoXSocial>;

export function DmNoticeStack({ social, onOpen }: { social: CocoXSocial; onOpen: (senderId: string) => void }) {
  if (!social.dmNotices.length) return null;
  return (
    <aside className="chat-notice-stack dm-notice-stack" aria-label="New private messages">
      {social.dmNotices.map((notice) => (
        <div className="chat-notice" key={notice.id}>
          <button className="chat-notice-open" type="button" onClick={() => { social.dismissDmNotice(notice.id); onOpen(notice.senderId); }}>
            <span className="chat-notice-icon"><MessageCircle size={16} /></span>
            <span className="chat-notice-copy"><strong>Private message · {notice.displayName}</strong><span>{notice.content}</span></span>
          </button>
          <button className="chat-notice-dismiss" type="button" onClick={() => social.dismissDmNotice(notice.id)} aria-label="Dismiss notification"><X size={13} /></button>
        </div>
      ))}
    </aside>
  );
}

function StreamVideo({ stream, muted, className, label }: { stream: MediaStream | null; muted: boolean; className: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <video ref={ref} className={className} aria-label={label} autoPlay playsInline muted={muted} />;
}

function CallAvatar({ peer }: { peer: CallPeer }) {
  return (
    <span className="call-avatar">
      {peer.avatar_url ? <img src={peer.avatar_url} alt="" /> : <span>{peer.username.slice(0, 1).toUpperCase()}</span>}
    </span>
  );
}

export function CallLayer({ social }: { social: CocoXSocial }) {
  const { call } = social;
  return (
    <>
      {social.callNote && call.phase === "idle" && <div className="call-note" role="status">{social.callNote}</div>}
      {call.phase === "incoming" && (
        <div className="call-backdrop">
          <div className="call-card call-incoming" role="alertdialog" aria-modal="true" aria-labelledby="call-incoming-title">
            <span className="call-ring"><CallAvatar peer={call.peer} /></span>
            <p className="call-kicker">{call.kind === "video" ? "Face call" : "Voice call"} from {call.peer.username}</p>
            <h2 id="call-incoming-title">Do You Want to Join The Call?</h2>
            <div className="call-choice">
              <button type="button" className="call-yes" onClick={() => void social.acceptCall()}>Yes</button>
              <button type="button" className="call-no" onClick={social.declineCall}>No</button>
            </div>
          </div>
        </div>
      )}
      {(call.phase === "outgoing" || call.phase === "connecting" || call.phase === "active") && (
        <div className="call-backdrop">
          <section className={`call-card call-live ${call.kind}`} aria-label={`Call with ${call.peer.username}`}>
            <div className="call-stage">
              <StreamVideo stream={social.remoteStream} muted={false} label={`${call.peer.username}'s camera`} className={`call-remote ${call.kind === "video" && call.phase === "active" ? "" : "call-hidden"}`} />
              {!(call.kind === "video" && call.phase === "active") && <span className={call.phase === "active" ? "" : "call-ring"}><CallAvatar peer={call.peer} /></span>}
              {call.kind === "video" && <StreamVideo stream={social.localStream} muted label="Your camera" className={`call-local ${social.cameraOff ? "call-hidden" : ""}`} />}
            </div>
            <div className="call-info">
              <strong>{call.peer.username}</strong>
              <span role="status">{call.phase === "outgoing" ? "Calling…" : call.phase === "connecting" ? "Connecting…" : call.kind === "video" ? "Face call" : "Voice call"}</span>
            </div>
            <div className="call-controls">
              <button type="button" className={social.muted ? "on" : ""} onClick={social.toggleMute} aria-label={social.muted ? "Unmute microphone" : "Mute microphone"} title={social.muted ? "Unmute" : "Mute"}>{social.muted ? <MicOff size={19} /> : <Mic size={19} />}</button>
              {call.kind === "video" && <button type="button" className={social.cameraOff ? "on" : ""} onClick={social.toggleCamera} aria-label={social.cameraOff ? "Turn camera on" : "Turn camera off"} title={social.cameraOff ? "Camera on" : "Camera off"}>{social.cameraOff ? <VideoOff size={19} /> : <Video size={19} />}</button>}
              <button type="button" className="call-end" onClick={social.hangUp} aria-label="End call" title="End call"><PhoneOff size={19} /></button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export function CallButtons({ social, peer, disabled }: { social: CocoXSocial; peer: CallPeer; disabled?: boolean }) {
  const busy = disabled === true || social.call.phase !== "idle";
  return (
    <>
      <button type="button" className="dm-round" title="Voice call" aria-label={`Voice call ${peer.username}`} disabled={busy} onClick={(event) => { event.stopPropagation(); void social.startCall(peer, "voice"); }}><Phone size={18} /></button>
      <button type="button" className="dm-round" title="Face call" aria-label={`Face call ${peer.username}`} disabled={busy} onClick={(event) => { event.stopPropagation(); void social.startCall(peer, "video"); }}><Video size={18} /></button>
    </>
  );
}
