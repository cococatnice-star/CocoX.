import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Check, Copy, Globe2, Headphones, Mic, MessageCircle, MoreVertical, Plus, Search, Send, Settings, UserPlus, Users, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { callInviteLabel, parseCallInvite } from "./call-invite";
import { CallButtons, type CocoXSocial } from "./social";

type Profile = { id: string; username: string; friend_code: string; avatar_url: string | null; status_text: string };
type Friendship = { id: number; requester_id: string; addressee_id: string; status: "pending" | "accepted" };
type DM = { id: number; sender_id: string; recipient_id: string; content: string; created_at: string };
type Group = { id: string; name: string; owner_id: string };
type GroupMessage = { id: number; group_id: string; sender_id: string; content: string; created_at: string };
type Tab = "online" | "all" | "pending" | "add";
type View = { kind: "friends" } | { kind: "everyone" } | { kind: "dm"; id: string } | { kind: "group"; id: string };

function Avatar({ profile, size = 32, online }: { profile?: Pick<Profile, "username" | "avatar_url"> | null | undefined; size?: number; online?: boolean | undefined }) {
  const name = profile?.username ?? "?";
  return (
    <span className="dm-avatar" style={{ width: size, height: size }}>
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span className="dm-avatar-letter" style={{ fontSize: size * 0.42 }}>{name.slice(0, 1).toUpperCase()}</span>}
      {online !== undefined && <i className={`dm-dot ${online ? "on" : "off"}`} />}
    </span>
  );
}

async function shrinkImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const side = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
  URL.revokeObjectURL(url);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export function FriendsHub({ displayName, everyone, everyoneUnread, social }: { displayName: string; everyone: ReactNode; everyoneUnread: number; social: CocoXSocial }) {
  const [me, setMe] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [dms, setDms] = useState<DM[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);
  const [onlineIds, setOnlineIds] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>("online");
  const [view, setView] = useState<View>({ kind: "friends" });
  const [search, setSearch] = useState("");
  const [codeDraft, setCodeDraft] = useState("");
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [statusDraft, setStatusDraft] = useState("");
  const [setupError, setSetupError] = useState("");
  const [unreadDm, setUnreadDm] = useState<Record<string, number>>({});
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const viewRef = useRef<View>(view);
  viewRef.current = view;
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadProfiles(ids: string[]) {
    const missing = ids.filter((id) => !profiles[id]);
    if (!supabase || !missing.length) return;
    const { data } = await supabase.from("profiles").select("id,username,friend_code,avatar_url,status_text").in("id", missing);
    if (data) setProfiles((cur) => ({ ...cur, ...Object.fromEntries((data as Profile[]).map((p) => [p.id, p])) }));
  }

  useEffect(() => {
    if (!supabase) return;
    let channel: RealtimeChannel | undefined;
    let alive = true;
    (async () => {
      const { data: s } = await supabase!.auth.getSession();
      let uid = s.session?.user.id;
      for (let i = 0; !uid && i < 20; i++) {
        await new Promise((r) => setTimeout(r, 300));
        uid = (await supabase!.auth.getSession()).data.session?.user.id;
      }
      if (!uid || !alive) return;
      let { data: mine, error } = await supabase!.from("profiles").select("id,username,friend_code,avatar_url,status_text").eq("id", uid).maybeSingle();
      if (error) { setSetupError("Friends need a one-time database setup (run supabase/friends-dms.sql)."); return; }
      if (!mine) {
        const ins = await supabase!.from("profiles").insert({ id: uid, username: displayName || "Coconut Water user" }).select("id,username,friend_code,avatar_url,status_text").single();
        mine = ins.data;
      }
      if (!mine || !alive) return;
      setMe(mine as Profile);
      setStatusDraft((mine as Profile).status_text);
      const fr = await supabase!.from("friendships").select("id,requester_id,addressee_id,status");
      const list = (fr.data ?? []) as Friendship[];
      setFriendships(list);
      const dm = await supabase!.from("direct_messages").select("id,sender_id,recipient_id,content,created_at").order("created_at", { ascending: true }).limit(2000);
      setDms((dm.data ?? []) as DM[]);
      const gm = await supabase!.from("chat_group_members").select("group_id,chat_groups(id,name,owner_id)").eq("user_id", uid);
      setGroups(((gm.data ?? []).map((x: any) => x.chat_groups).filter(Boolean)) as Group[]);
      const ids = list.flatMap((f) => [f.requester_id, f.addressee_id]).filter((id) => id !== uid);
      if (ids.length) {
        const { data } = await supabase!.from("profiles").select("id,username,friend_code,avatar_url,status_text").in("id", ids);
        setProfiles(Object.fromEntries(((data ?? []) as Profile[]).map((p) => [p.id, p])));
      }
      channel = supabase!.channel("cocox-friends", { config: { presence: { key: uid } } })
        .on("presence", { event: "sync" }, () => setOnlineIds(Object.keys(channel!.presenceState())))
        .on("postgres_changes", { event: "*", schema: "public", table: "friendships" }, (p) => {
          const row = (p.new && "id" in p.new ? p.new : p.old) as Friendship;
          setFriendships((cur) => p.eventType === "DELETE" ? cur.filter((f) => f.id !== row.id) : [...cur.filter((f) => f.id !== row.id), row]);
          if (p.eventType !== "DELETE") void loadProfiles([row.requester_id, row.addressee_id].filter((id) => id !== uid));
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_group_messages" }, (p) => {
          const m = p.new as GroupMessage;
          setGroupMessages((cur) => cur.some((x) => x.id === m.id) ? cur : [...cur, m]);
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, (p) => {
          const m = p.new as DM;
          setDms((cur) => cur.some((x) => x.id === m.id) ? cur : [...cur, m]);
          const v = viewRef.current;
          if (m.sender_id !== uid && !(v.kind === "dm" && v.id === m.sender_id)) setUnreadDm((c) => ({ ...c, [m.sender_id]: (c[m.sender_id] ?? 0) + 1 }));
        })
        .subscribe((st) => { if (st === "SUBSCRIBED") void channel!.track({ at: Date.now() }); });
    })();
    return () => { alive = false; if (channel) void supabase!.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView(); }, [view, dms.length, groupMessages.length]);

  // Tell the app-wide alerts which private chat is open, so it doesn't alert for the one on screen.
  const activeDmId = view.kind === "dm" ? view.id : null;
  const { setActiveDm, openDmRequest, clearOpenDmRequest } = social;
  useEffect(() => {
    setActiveDm(activeDmId);
    return () => setActiveDm(null);
  }, [activeDmId, setActiveDm]);
  useEffect(() => {
    if (!openDmRequest) return;
    setView({ kind: "dm", id: openDmRequest });
    setUnreadDm((c) => ({ ...c, [openDmRequest]: 0 }));
    void loadProfiles([openDmRequest]);
    clearOpenDmRequest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openDmRequest, clearOpenDmRequest]);

  const friends = useMemo(() => friendships.filter((f) => f.status === "accepted").map((f) => profiles[f.requester_id === me?.id ? f.addressee_id : f.requester_id]).filter((p): p is Profile => p !== undefined), [friendships, profiles, me]);
  const incoming = friendships.filter((f) => f.status === "pending" && f.addressee_id === me?.id);
  const outgoing = friendships.filter((f) => f.status === "pending" && f.requester_id === me?.id);
  const isOnline = (id: string) => onlineIds.includes(id);
  const q = search.trim().toLowerCase();
  const shown = (tab === "online" ? friends.filter((p) => isOnline(p.id)) : friends).filter((p) => !q || p.username.toLowerCase().includes(q));

  async function sendRequest(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !me) return;
    const code = codeDraft.trim().toUpperCase();
    if (code === me.friend_code) { setNote("That's your own friend code."); return; }
    const { data } = await supabase.from("profiles").select("id,username,friend_code,avatar_url,status_text").eq("friend_code", code).maybeSingle();
    if (!data) { setNote("No one has that friend code."); return; }
    const { data: row, error } = await supabase.from("friendships").insert({ requester_id: me.id, addressee_id: data.id }).select().single();
    if (error) { setNote(error.code === "23505" ? "You're already friends or a request is pending." : error.message); return; }
    setProfiles((c) => ({ ...c, [data.id]: data as Profile }));
    setFriendships((c) => [...c, row as Friendship]);
    setNote(`Friend request sent to ${data.username}.`);
    setCodeDraft("");
  }

  async function accept(f: Friendship) {
    if (!supabase) return;
    const { error } = await supabase.from("friendships").update({ status: "accepted" }).eq("id", f.id);
    if (!error) setFriendships((c) => c.map((x) => x.id === f.id ? { ...x, status: "accepted" } : x));
  }
  async function remove(f: Friendship) {
    if (!supabase) return;
    await supabase.from("friendships").delete().eq("id", f.id);
    setFriendships((c) => c.filter((x) => x.id !== f.id));
  }
  function friendshipWith(id: string) { return friendships.find((f) => f.requester_id === id || f.addressee_id === id); }

  async function sendDm(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !me || view.kind !== "dm") return;
    const content = draft.trim();
    if (!content) return;
    setDraft("");
    const { data, error } = await supabase.from("direct_messages").insert({ sender_id: me.id, recipient_id: view.id, content: content.slice(0, 500) }).select().single();
    if (error) { setNote(error.message); return; }
    setDms((c) => c.some((x) => x.id === data.id) ? c : [...c, data as DM]);
  }

  async function createGroup() {
    if (!supabase || !me || !friends.length) { setNote("Add at least one accepted friend first."); return; }
    const name = window.prompt("Name your group");
    if (!name?.trim()) return;
    const chosen = friends.filter((p) => window.confirm(`Add ${p.username} to ${name.trim()}?`));
    if (!chosen.length) { setNote("Choose at least one friend to add."); return; }
    const { data: group, error } = await supabase.from("chat_groups").insert({ name: name.trim().slice(0,48), owner_id: me.id }).select("id,name,owner_id").single();
    if (error || !group) { setNote(error?.message ?? "Couldn't create group. Run supabase/group-chats.sql first."); return; }
    const { error: ownerError } = await supabase.from("chat_group_members").insert({ group_id: group.id, user_id: me.id });
    if (ownerError) { setNote(ownerError.message); return; }
    const { error: memberError } = await supabase.from("chat_group_members").insert(chosen.map((p) => ({ group_id: group.id, user_id: p.id })));
    if (memberError) { setNote(memberError.message); return; }
    setGroups((cur) => [...cur, group as Group]); setView({ kind: "group", id: group.id }); setNote(`Created ${group.name}.`);
  }
  async function sendGroupMessage(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !me || view.kind !== "group" || !draft.trim()) return;
    const content = draft.trim().slice(0,500); setDraft("");
    const { data, error } = await supabase.from("chat_group_messages").insert({ group_id: view.id, sender_id: me.id, content }).select().single();
    if (error) { setNote(error.message); return; }
    if (data) setGroupMessages((cur) => cur.some((m) => m.id === data.id) ? cur : [...cur, data as GroupMessage]);
  }
  async function openGroup(group: Group) {
    setView({ kind: "group", id: group.id });
    const { data, error } = await supabase!.from("chat_group_messages").select("id,group_id,sender_id,content,created_at").eq("group_id", group.id).order("created_at", { ascending: true }).limit(500);
    if (!error && data) setGroupMessages((cur) => [...cur.filter((m) => m.group_id !== group.id), ...(data as GroupMessage[])]);
  }

  async function changeAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !supabase || !me) return;
    const avatar_url = await shrinkImage(file);
    const { error } = await supabase.from("profiles").update({ avatar_url }).eq("id", me.id);
    if (!error) setMe({ ...me, avatar_url });
  }
  async function saveProfile() {
    if (!supabase || !me) return;
    const patch = { username: (displayName || me.username).slice(0, 24), status_text: statusDraft.slice(0, 60) };
    await supabase.from("profiles").update(patch).eq("id", me.id);
    setMe({ ...me, ...patch });
    setProfileOpen(false);
  }
  useEffect(() => {
    if (supabase && me && displayName && displayName !== me.username) {
      void supabase.from("profiles").update({ username: displayName.slice(0, 24) }).eq("id", me.id);
      setMe({ ...me, username: displayName.slice(0, 24) });
    }
  }, [displayName, me]);

  function openDm(id: string) { setView({ kind: "dm", id }); setUnreadDm((c) => ({ ...c, [id]: 0 })); setMenuFor(null); }

  const dmPeople = useMemo(() => {
    const ids = new Set<string>();
    [...dms].reverse().forEach((m) => ids.add(m.sender_id === me?.id ? m.recipient_id : m.sender_id));
    friends.forEach((f) => ids.add(f.id));
    return [...ids].map((id) => profiles[id]).filter((p): p is Profile => p !== undefined);
  }, [dms, friends, profiles, me]);

  const dmPartner = view.kind === "dm" ? profiles[view.id] : null;
  const thread = view.kind === "dm" ? dms.filter((m) => (m.sender_id === view.id && m.recipient_id === me?.id) || (m.recipient_id === view.id && m.sender_id === me?.id)) : [];
  const canDm = view.kind === "dm" && friendshipWith(view.id)?.status === "accepted";

  return (
    <div className="dm-shell">
      <aside className="dm-side">
        <div className="dm-side-search"><button type="button" onClick={() => { setView({ kind: "friends" }); setTab("all"); }}>Find or start a conversation</button></div>
        <div className="dm-side-scroll">
          <button type="button" className={`dm-nav ${view.kind === "friends" ? "active" : ""}`} onClick={() => setView({ kind: "friends" })}>
            <Users size={20} /><span>Friends</span>{incoming.length > 0 && <b className="dm-badge">{incoming.length}</b>}
          </button>
          <button type="button" className={`dm-nav ${view.kind === "everyone" ? "active" : ""}`} onClick={() => setView({ kind: "everyone" })}>
            <Globe2 size={20} /><span>Everyone</span>{everyoneUnread > 0 && <b className="dm-badge">{everyoneUnread > 99 ? "99+" : everyoneUnread}</b>}
          </button>
          <div className="dm-divider" />
          <div className="dm-heading"><span>Direct Messages</span><button type="button" title="Add friend" aria-label="Add friend" onClick={() => { setView({ kind: "friends" }); setTab("add"); }}><Plus size={16} /></button></div>
          {dmPeople.length === 0 && <p className="dm-side-empty">Add friends with their code to start messaging.</p>}
          {dmPeople.map((p) => (
            <button type="button" key={p.id} className={`dm-person ${view.kind === "dm" && view.id === p.id ? "active" : ""}`} onClick={() => openDm(p.id)}>
              <Avatar profile={p} online={isOnline(p.id)} />
              <span className="dm-person-text"><strong>{p.username}</strong>{p.status_text && <small>{p.status_text}</small>}</span>
              {(unreadDm[p.id] ?? 0) > 0 && <b className="dm-badge">{unreadDm[p.id]}</b>}
            </button>
          ))}
          <div className="dm-heading"><span>Groups</span><button type="button" title="Create group" aria-label="Create group" onClick={() => void createGroup()}><Plus size={16} /></button></div>
          {groups.map((g) => <button type="button" key={g.id} className={`dm-person ${view.kind === "group" && view.id === g.id ? "active" : ""}`} onClick={() => void openGroup(g)}><span className="dm-avatar"><Users size={17} /></span><span className="dm-person-text"><strong>{g.name}</strong><small>Group chat</small></span></button>)}
        </div>
        <div className="dm-account">
          <button type="button" className="dm-account-id" onClick={() => setProfileOpen(true)} title="Edit profile">
            <Avatar profile={me ?? { username: displayName || "C", avatar_url: null }} size={34} online />
            <span><strong>{me?.username ?? (displayName || "Coconut Water")}</strong><small>{me ? `#${me.friend_code}` : "coconut water"}</small></span>
          </button>
          <button type="button" className="dm-icon" aria-label="Microphone"><Mic size={18} /></button>
          <button type="button" className="dm-icon" aria-label="Sound"><Headphones size={18} /></button>
          <button type="button" className="dm-icon" aria-label="Profile settings" onClick={() => setProfileOpen(true)}><Settings size={18} /></button>
        </div>
      </aside>

      <main className="dm-main" key={view.kind === "dm" ? `dm-${view.id}` : view.kind}>
        {view.kind === "everyone" ? (
          <div className="dm-everyone">{everyone}</div>
        ) : view.kind === "dm" ? (
          <>
            <header className="dm-top"><Avatar profile={dmPartner} size={24} online={dmPartner ? isOnline(dmPartner.id) : false} /><strong>{dmPartner?.username ?? "Friend"}</strong>{dmPartner && <span className="dm-top-actions"><CallButtons social={social} peer={dmPartner} disabled={!canDm} /></span>}</header>
            <div className="dm-thread">
              {thread.length === 0 && <p className="dm-muted dm-pad">This is the start of your conversation with {dmPartner?.username}.</p>}
              {thread.map((m) => {
                const p = m.sender_id === me?.id ? me : dmPartner;
                return (
                  <div className="dm-msg" key={m.id}>
                    <Avatar profile={p} size={36} />
                    <div><div className="dm-msg-meta"><strong>{p?.username}</strong><time>{new Date(m.created_at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time></div>{(() => { const invite = parseCallInvite(m.content); return invite ? <p className="dm-call-line">{callInviteLabel(invite.kind)}</p> : <p>{m.content}</p>; })()}</div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
            <form className="dm-composer" onSubmit={sendDm}>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500} disabled={!canDm} placeholder={canDm ? `Message @${dmPartner?.username ?? ""}` : "You can only message accepted friends"} />
              <button type="submit" aria-label="Send" disabled={!canDm || !draft.trim()}><Send size={16} /></button>
            </form>
          </>
        ) : view.kind === "group" ? (
          (() => { const group = groups.find((g) => g.id === view.id); const messages = groupMessages.filter((m) => m.group_id === view.id); return <>
            <header className="dm-top"><span className="dm-top-title"><Users size={20} /> {group?.name ?? "Group"}</span><span style={{ flex: 1 }} /><button type="button" className="dm-add" onClick={() => window.open(`https://meet.jit.si/coconut-water-${view.id}`, "_blank", "noopener,noreferrer")}>Voice / Face Call</button></header>
            <div className="dm-thread">{messages.map((m) => <div className="dm-msg" key={m.id}><Avatar profile={m.sender_id === me?.id ? me : profiles[m.sender_id]} size={34} /><div><div className="dm-msg-meta"><strong>{m.sender_id === me?.id ? me?.username : profiles[m.sender_id]?.username ?? "Friend"}</strong><time>{new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></div><p>{m.content}</p></div></div>)}<div ref={bottomRef} /></div>
            <form className="dm-composer" onSubmit={sendGroupMessage}><input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500} placeholder={`Message ${group?.name ?? "group"}`} /><button type="submit" aria-label="Send" disabled={!draft.trim()}><Send size={16} /></button></form>
          </>; })()
        ) : (
          <>
            <header className="dm-top">
              <span className="dm-top-title"><Users size={20} /> Friends</span>
              <i className="dm-sep" />
              {(["online", "all", "pending"] as const).map((t) => (
                <button type="button" key={t} className={`dm-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}{t === "pending" && incoming.length > 0 && <b className="dm-badge">{incoming.length}</b>}
                </button>
              ))}
              <button type="button" className={`dm-add ${tab === "add" ? "active" : ""}`} onClick={() => setTab("add")}>Add Friend</button>
            </header>
            {tab === "add" ? (
              <div className="dm-addpanel">
                <h3>Add Friend</h3>
                <p className="dm-muted">Ask a friend for their Coconut Water friend code and enter it below.</p>
                <form onSubmit={sendRequest} className="dm-addform">
                  <input value={codeDraft} onChange={(e) => setCodeDraft(e.target.value)} placeholder="Enter a friend code, e.g. 7F3A9C21" maxLength={8} />
                  <button type="submit" disabled={codeDraft.trim().length < 8}>Send Friend Request</button>
                </form>
                {note && <p className="dm-note">{note}</p>}
                {me && <p className="dm-muted">Your friend code: <strong className="dm-code">{me.friend_code}</strong> <button type="button" className="dm-link" onClick={() => void navigator.clipboard.writeText(me.friend_code)}><Copy size={13} /> Copy</button></p>}
              </div>
            ) : (
              <>
                <label className="dm-search"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" /></label>
                {setupError && <p className="dm-note dm-pad">{setupError}</p>}
                {!supabase && <p className="dm-note dm-pad">Chat isn't connected.</p>}
                <div className="dm-list">
                  {tab === "pending" ? (
                    <>
                      <h4 className="dm-count">Pending — {incoming.length + outgoing.length}</h4>
                      {[...incoming, ...outgoing].map((f) => {
                        const inc = f.addressee_id === me?.id;
                        const p = profiles[inc ? f.requester_id : f.addressee_id];
                        return (
                          <div className="dm-row" key={f.id}>
                            <Avatar profile={p} size={32} />
                            <span className="dm-row-text"><strong>{p?.username ?? "…"}</strong><small>{inc ? "Incoming Friend Request" : "Outgoing Friend Request"}</small></span>
                            {inc && <button type="button" className="dm-round" title="Accept" aria-label="Accept" onClick={() => void accept(f)}><Check size={18} /></button>}
                            <button type="button" className="dm-round" title={inc ? "Ignore" : "Cancel"} aria-label={inc ? "Ignore" : "Cancel"} onClick={() => void remove(f)}><X size={18} /></button>
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    <>
                      <h4 className="dm-count">{tab === "online" ? "Online" : "All friends"} — {shown.length}</h4>
                      {shown.length === 0 && <p className="dm-muted dm-pad">{friends.length ? "No one here right now." : "No friends yet. Use Add Friend to send a request."}</p>}
                      {shown.map((p) => (
                        <div className="dm-row" key={p.id} onClick={() => openDm(p.id)}>
                          <Avatar profile={p} size={32} online={isOnline(p.id)} />
                          <span className="dm-row-text"><strong>{p.username}</strong><small>{p.status_text || (isOnline(p.id) ? "Online" : "Offline")}</small></span>
                          <button type="button" className="dm-round" title="Message" aria-label="Message" onClick={(e) => { e.stopPropagation(); openDm(p.id); }}><MessageCircle size={18} /></button>
                          <CallButtons social={social} peer={p} />
                          <span className="dm-menu-wrap">
                            <button type="button" className="dm-round" title="More" aria-label="More" onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === p.id ? null : p.id); }}><MoreVertical size={18} /></button>
                            {menuFor === p.id && <span className="dm-menu"><button type="button" onClick={(e) => { e.stopPropagation(); const f = friendshipWith(p.id); if (f) void remove(f); setMenuFor(null); }}>Remove Friend</button></span>}
                          </span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>

      {profileOpen && (
        <div className="dm-modal" onClick={() => setProfileOpen(false)}>
          <div className="dm-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Your profile</h3>
            <button type="button" className="dm-avatar-edit" onClick={() => fileRef.current?.click()}>
              <Avatar profile={me} size={80} /><span><UserPlus size={13} /> Change picture</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => void changeAvatar(e)} />
            <p className="dm-muted">Name: <strong>{me?.username}</strong> (change it in Everyone chat)</p>
            <p className="dm-muted">Friend code: <strong className="dm-code">{me?.friend_code}</strong></p>
            <input className="dm-input" value={statusDraft} onChange={(e) => setStatusDraft(e.target.value)} maxLength={60} placeholder="Set a status" />
            <div className="dm-modal-actions"><button type="button" className="dm-link" onClick={() => setProfileOpen(false)}>Cancel</button><button type="button" className="dm-add" onClick={() => void saveProfile()}>Save</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
