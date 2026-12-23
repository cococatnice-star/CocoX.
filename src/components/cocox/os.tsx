import { useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronsUp, ChevronUp, Copy, Minus, PanelsTopLeft, Plus, Power, Search, Square, Volume2, Wifi, X, type LucideIcon } from "lucide-react";

export const OS_NAME = "CocoX.wtf";
export const OS_WALLPAPER = "/cocox-os-wallpaper.png";

export type OsApp = {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  open: () => void;
  running: boolean;
  badge?: number;
};

export type OsShortcut = { name: string; mark: string; href: string };

function AppTile({ app, size = 22 }: { app: OsApp; size?: number }) {
  const Icon = app.icon;
  return (
    <span className="os-tile" style={{ background: app.color }}>
      <Icon size={size} strokeWidth={2} />
    </span>
  );
}

export function OsLogo({ size = 20 }: { size?: number }) {
  return (
    <span className="os-logo" style={{ width: size, height: size }} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}

// How far up (in pixels) a swipe must travel to open the desktop.
export const UNLOCK_SWIPE = 90;

// Lock screen shown before the desktop: only Enter or a swipe up gets past it.
export function OsLockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [now, setNow] = useState(() => new Date());
  const [leaving, setLeaving] = useState(false);
  const screenRef = useRef<HTMLElement>(null);
  const startY = useRef<number | null>(null);
  const wheel = useRef(0);
  const leavingRef = useRef(false);

  function unlock() {
    if (leavingRef.current) return;
    leavingRef.current = true;
    if (screenRef.current) screenRef.current.style.transform = "";
    setLeaving(true);
    // The screen slides away first; the desktop is already drawn underneath.
    window.setTimeout(onUnlock, 420);
  }

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      unlock();
    };
    window.addEventListener("keydown", onKey);
    return () => { window.clearInterval(timer); window.removeEventListener("keydown", onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function dragStart(event: PointerEvent<HTMLElement>) {
    if (leavingRef.current) return;
    startY.current = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.classList.add("dragging");
  }
  function dragMove(event: PointerEvent<HTMLElement>) {
    if (startY.current === null || leavingRef.current) return;
    const up = Math.max(0, startY.current - event.clientY);
    event.currentTarget.style.transform = `translate3d(0, ${-up}px, 0)`;
  }
  function dragEnd(event: PointerEvent<HTMLElement>) {
    if (startY.current === null) return;
    const up = startY.current - event.clientY;
    startY.current = null;
    event.currentTarget.classList.remove("dragging");
    if (up >= UNLOCK_SWIPE) unlock();
    else event.currentTarget.style.transform = "";
  }

  return (
    <section
      ref={screenRef}
      className={`os-lock${leaving ? " leaving" : ""}`}
      style={{ backgroundImage: `url(${OS_WALLPAPER})` }}
      aria-label="Lock screen"
      onPointerDown={dragStart}
      onPointerMove={dragMove}
      onPointerUp={dragEnd}
      onPointerCancel={dragEnd}
      onWheel={(event) => {
        // Two-finger swipe up on a trackpad, or scrolling the mouse wheel.
        wheel.current += Math.abs(event.deltaY);
        if (wheel.current >= UNLOCK_SWIPE) unlock();
      }}
    >
      <div className="os-lock-shade" />
      <div className="os-lock-clock">
        <span className="os-lock-time">{now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
        <span className="os-lock-date">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
      </div>
      <div className="os-lock-hint">
        <ChevronsUp size={22} aria-hidden="true" />
        <span>Press Enter or swipe up to enter {OS_NAME}</span>
      </div>
    </section>
  );
}

export function OsDesktop({ apps, onBackgroundClick }: { apps: OsApp[]; onBackgroundClick: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div
      className="os-desktop"
      style={{ backgroundImage: `url(${OS_WALLPAPER})` }}
      onClick={() => { setSelected(null); onBackgroundClick(); }}
    >
      <div className="os-desktop-icons">
        {apps.map((app) => (
          <button
            type="button"
            key={app.id}
            className={`os-desktop-icon${selected === app.id ? " selected" : ""}`}
            title={`Open ${app.label}`}
            onClick={(event) => {
              event.stopPropagation();
              // Touch screens have no double click: one tap opens.
              if (window.matchMedia("(pointer: coarse)").matches) app.open();
              else setSelected(app.id);
            }}
            onDoubleClick={app.open}
            onKeyDown={(event) => { if (event.key === "Enter") app.open(); }}
          >
            <AppTile app={app} size={26} />
            <span className="os-desktop-label">{app.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function OsWindow({
  title,
  icon: Icon,
  hidden,
  onClose,
  onMinimize,
  children,
}: {
  title: string;
  icon: LucideIcon;
  hidden: boolean;
  onClose: () => void;
  onMinimize: () => void;
  children: ReactNode;
}) {
  const [maximized, setMaximized] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ startX: number; startY: number; x: number; y: number } | null>(null);
  const windowRef = useRef<HTMLElement>(null);
  const pending = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef(0);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The window shrinks away first, then the app really closes.
  function closeSmoothly() {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(onClose, 150);
  }
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (maximized || (event.target as HTMLElement).closest("button")) return;
    drag.current = { startX: event.clientX, startY: event.clientY, x: offset.x, y: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
    windowRef.current?.classList.add("dragging");
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    // Move the window straight on screen, once per frame, so dragging never redraws the app inside it.
    pending.current = { x: d.x + event.clientX - d.startX, y: Math.max(-20, d.y + event.clientY - d.startY) };
    if (frame.current) return;
    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0;
      const next = pending.current;
      if (next && windowRef.current) windowRef.current.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
    });
  }
  function endDrag() {
    if (!drag.current) return;
    drag.current = null;
    windowRef.current?.classList.remove("dragging");
    if (pending.current) setOffset(pending.current);
    pending.current = null;
  }
  useEffect(() => () => window.cancelAnimationFrame(frame.current), []);

  return (
    <section
      ref={windowRef}
      className={`os-window${maximized ? " maximized" : ""}${hidden ? " minimized" : ""}${closing ? " closing" : ""}`}
      style={maximized ? undefined : { transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      aria-label={`${title} window`}
    >
      <div
        className="os-titlebar"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest("button")) setMaximized((v) => !v); }}
      >
        <span className="os-titlebar-title"><Icon size={14} /> {title}</span>
        <div className="os-window-controls">
          <button type="button" aria-label="Minimize" title="Minimize" onClick={onMinimize}><Minus size={15} strokeWidth={1.5} /></button>
          <button type="button" aria-label={maximized ? "Restore" : "Maximize"} title={maximized ? "Restore" : "Maximize"} onClick={() => setMaximized((v) => !v)}>
            {maximized ? <Copy size={12} strokeWidth={1.5} /> : <Square size={11} strokeWidth={1.5} />}
          </button>
          <button type="button" className="os-close" aria-label="Close" title="Close" onClick={closeSmoothly}><X size={16} strokeWidth={1.5} /></button>
        </div>
      </div>
      <div className="os-window-body">{children}</div>
    </section>
  );
}

export function OsStartMenu({
  apps,
  shortcuts,
  onSearch,
  onOpenSite,
  onClose,
  onPower,
}: {
  apps: OsApp[];
  shortcuts: OsShortcut[];
  onSearch: (text: string) => void;
  onOpenSite: (href: string) => void;
  onClose: () => void;
  onPower: () => void;
}) {
  const [text, setText] = useState("");
  const query = text.trim().toLowerCase();
  const shown = query ? apps.filter((app) => app.label.toLowerCase().includes(query)) : apps;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    const exact = shown.length === 1 ? shown[0] : undefined;
    if (exact) exact.open(); else onSearch(text);
    onClose();
  }

  return (
    <div className="os-start" role="dialog" aria-label="Start menu">
      <form className="os-start-search" onSubmit={submit} role="search">
        <Search size={16} aria-hidden="true" />
        <input
          autoFocus
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search for apps, or type a website address"
          aria-label="Search for apps, or type a website address"
          data-testid="input-web-search"
        />
      </form>
      <div className="os-start-heading">{query ? "Apps" : "Pinned"}</div>
      <div className="os-start-grid">
        {shown.map((app) => (
          <button type="button" key={app.id} className="os-start-app" onClick={() => { app.open(); onClose(); }}>
            <AppTile app={app} />
            <span>{app.label}</span>
          </button>
        ))}
        {shown.length === 0 && <p className="os-start-empty">No app with that name. Press Enter to search the web.</p>}
      </div>
      {!query && (
        <>
          <div className="os-start-heading">Recommended</div>
          <div className="os-start-recommended">
            {shortcuts.map((site) => (
              <button type="button" key={site.name} onClick={() => { onOpenSite(site.href); onClose(); }} data-testid={`link-${site.name.toLowerCase()}`}>
                <span className="os-site-mark">{site.mark}</span>
                <span><b>{site.name}</b><small>Website</small></span>
              </button>
            ))}
          </div>
        </>
      )}
      <div className="os-start-footer">
        <span className="os-start-user"><OsLogo size={16} /> {OS_NAME}</span>
        <button type="button" aria-label="Close all windows" title="Close all windows" onClick={() => { onPower(); onClose(); }}><Power size={16} /></button>
      </div>
    </div>
  );
}

export function OsTaskbar({
  apps,
  startOpen,
  onToggleStart,
  onShowDesktop,
  desktops,
  activeDesktopId,
  onSwitchDesktop,
  onAddDesktop,
  onlineCount,
}: {
  apps: OsApp[];
  startOpen: boolean;
  onToggleStart: () => void;
  onShowDesktop: () => void;
  desktops: { id: number; name: string }[];
  activeDesktopId: number;
  onSwitchDesktop: (id: number) => void;
  onAddDesktop: () => void;
  onlineCount: number | null;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <nav className="os-taskbar" aria-label="Taskbar">
      <div className="os-taskbar-center">
        <button type="button" className={`os-task${startOpen ? " active" : ""}`} aria-label="Start" title="Start" onClick={onToggleStart}>
          <OsLogo size={22} />
        </button>
        <button type="button" className="os-task-search" onClick={onToggleStart} aria-label="Search">
          <Search size={15} /> <span>Search</span>
        </button>
        <div className="os-desktop-switcher" role="group" aria-label="Virtual desktops">
          {desktops.map((desktop) => (
            <button
              type="button"
              key={desktop.id}
              className={`os-desktop-switch${desktop.id === activeDesktopId ? " active" : ""}`}
              onClick={() => onSwitchDesktop(desktop.id)}
              title={desktop.name}
              aria-label={`Switch to ${desktop.name}`}
              aria-pressed={desktop.id === activeDesktopId}
            >
              <PanelsTopLeft size={14} />
              <span>{desktop.name}</span>
            </button>
          ))}
          <button type="button" className="os-desktop-add" onClick={onAddDesktop} title="Create desktop" aria-label="Create desktop">
            <Plus size={15} />
          </button>
        </div>
        {apps.map((app) => {
          const Icon = app.icon;
          return (
            <button
              type="button"
              key={app.id}
              className={`os-task${app.running ? " running" : ""}`}
              aria-label={app.id}
              title={app.label}
              onClick={app.open}
            >
              <span className="os-tile small" style={{ background: app.color }}><Icon size={15} strokeWidth={2} /></span>
              {app.badge ? <span className="os-task-badge">{app.badge > 9 ? "9+" : app.badge}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="os-tray">
        <span className="os-tray-icon os-tray-extra"><ChevronUp size={15} /></span>
        <span className="os-tray-icon" title={onlineCount === null ? "Connecting" : `${onlineCount} online`}>
          <Wifi size={15} />{onlineCount !== null && <small>{onlineCount}</small>}
        </span>
        <span className="os-tray-icon os-tray-extra"><Volume2 size={15} /></span>
        <span className="os-clock">
          <span>{now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span>
          <span>{now.toLocaleDateString(undefined, { month: "numeric", day: "numeric", year: "numeric" })}</span>
        </span>
        <button type="button" className="os-show-desktop" aria-label="Show desktop" title="Show desktop" onClick={onShowDesktop} />
      </div>
    </nav>
  );
}
