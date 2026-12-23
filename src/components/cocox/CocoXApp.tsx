import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import {
  PROXY_MODE_EVENT,
  engineFor,
  ensureProxy,
  fromProxyUrl,
  getProxyMode,
  isYouTubeUrl,
  setProxyMode,
  setWispServer,
  toProxyUrl,
  type ProxyMode,
} from "./proxy";
import { christmasCountdownLabel } from "./christmas";
import { ChatNoticeStack, ChatScreen, useCocoXChat } from "./ChatScreen";
import { CallLayer, DmNoticeStack, useCocoXSocial } from "./social";
import { supabase } from "@/lib/supabase";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Bot,
  LoaderCircle,
  Send,
  ArrowRight,
  Clapperboard,
  ExternalLink,
  Gamepad2,
  Gift,
  House,
  Info,
  MessageCircle,
  Music2,
  Plus,
  RotateCw,
  Search,
  Settings,
  Sparkles,
  X,
  Users,
  Wifi,
} from "lucide-react";

import { GamesScreen } from "./GamesScreen";
import { Activity, Globe } from "lucide-react";
import { TaskManager, type OsTask } from "./TaskManager";
import { OsWelcome, OsWhatsNew, WELCOME_ANSWER_KEY, welcomeIsDone, whatsNewIsDone } from "./welcome";
import { OsDesktop, OsLockScreen, OsStartMenu, OsTaskbar, OsWindow, type OsApp } from "./os";
const shortcuts = [
  { name: "DuckDuckGo", mark: "D", style: "duck", href: "https://duckduckgo.com/" },
  { name: "YouTube", mark: "Y", style: "youtube", href: "https://www.youtube.com/" },
  { name: "ChatGPT", mark: "C", style: "chatgpt", href: "https://chatgpt.com/" },
  { name: "Discord", mark: "D", style: "discord", href: "https://discord.com/app" },
  { name: "TikTok", mark: "T", style: "tiktok", href: "https://www.tiktok.com/" },
];

const GAMES_SCREEN = "coconut://games";
const ALL_GAMES_SCREEN = "coconut://all-games";
const OMEGLE_SCREEN = "coconut://omegle";
const MUSIC_SCREEN = "coconut://music";
const MOVIES_SCREEN = "coconut://movies";
const CHAT_SCREEN = "coconut://chat";
const SETTINGS_SCREEN = "coconut://settings";
const INFO_SCREEN = "coconut://info";
const ONLINE_SCREEN = "coconut://online";
const AI_SCREEN = "coconut://ai";
const TASKS_SCREEN = "coconut://tasks";

const homeTaglines = [
  "CocoX.wtf on Top",
  "LOL YOU CANT BLOCK THIS",
  "Welcome to the CocoX.wtf zone",
];

// Apps shown on the CocoX.wtf OS desktop, taskbar and Start menu.
const osApps = [
  { name: "browser", label: "Browser", icon: Globe, color: "linear-gradient(135deg,#35c1f1,#0f6cbd)", screen: "about:blank" },
  { name: "games", label: "Games", icon: Gamepad2, color: "linear-gradient(135deg,#6ccb5f,#107c10)", screen: GAMES_SCREEN },
  { name: "music", label: "Music", icon: Music2, color: "linear-gradient(135deg,#ff8c5a,#e3008c)", screen: MUSIC_SCREEN },
  { name: "movies", label: "Movies", icon: Clapperboard, color: "linear-gradient(135deg,#f25c5c,#a4262c)", screen: MOVIES_SCREEN },
  { name: "chat", label: "Chat", icon: MessageCircle, color: "linear-gradient(135deg,#8b8cf7,#4f52b2)", screen: CHAT_SCREEN },
  { name: "ai", label: "CocoX.wtf AI", icon: Sparkles, color: "linear-gradient(135deg,#c084fc,#2b88d8)", screen: AI_SCREEN },
  { name: "online people", label: "People Online", icon: Users, color: "linear-gradient(135deg,#40c9b4,#038387)", screen: ONLINE_SCREEN },
  { name: "settings", label: "Settings", icon: Settings, color: "linear-gradient(135deg,#9aa0a6,#5b6168)", screen: SETTINGS_SCREEN },
  { name: "task manager", label: "Task Manager", icon: Activity, color: "linear-gradient(135deg,#4cc2ff,#0b5cad)", screen: TASKS_SCREEN },
  { name: "info", label: "About", icon: Info, color: "linear-gradient(135deg,#ffc83d,#e67e00)", screen: INFO_SCREEN },
];
const osScreenTitles: Record<string, string> = {
  [GAMES_SCREEN]: "Games", [ALL_GAMES_SCREEN]: "All Games", [OMEGLE_SCREEN]: "Omegle", [MUSIC_SCREEN]: "Music",
  [MOVIES_SCREEN]: "Movies", [CHAT_SCREEN]: "Chat", [SETTINGS_SCREEN]: "Settings", [INFO_SCREEN]: "About CocoX.wtf OS",
  [ONLINE_SCREEN]: "People Online", [AI_SCREEN]: "CocoX.wtf AI", [TASKS_SCREEN]: "Task Manager",
};

// What the address bar shows for the browser's own home page (a blank tab).
const HOME_ADDRESS = "coconut://home";
const shownAddress = (url: string) => (url === "about:blank" ? HOME_ADDRESS : url);

type BrowserTab = { id: number; url: string; shown?: string | undefined };

export function normalizeAddress(raw: string) {
  const value = raw.trim();
  if (!value) return "";
  if (/^(https?:\/\/|about:blank)/i.test(value)) return value;
  if (/^(localhost|[\w-]+\.[a-z]{2,})(:\d+)?([/?#].*)?$/i.test(value)) return `https://${value}`;
  return `https://duckduckgo.com/?q=${encodeURIComponent(value)}`;
}

function tabTitle(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "") || "New tab";
  } catch {
    return "New tab";
  }
}

const LIGHT_SWAGS = 7;
const LIGHT_COLORS = ["#ff4d5a", "#ffc857", "#3ddc84", "#5db7ff"];
const holidayBulbs = Array.from({ length: LIGHT_SWAGS * 3 }, (_, index) => {
  const swag = Math.floor(index / 3);
  const t = [0.25, 0.5, 0.75][index % 3] ?? 0.5;
  return {
    left: ((swag + t) / LIGHT_SWAGS) * 100,
    top: 2 + 2 * t * (1 - t) * 44,
    color: LIGHT_COLORS[index % LIGHT_COLORS.length] ?? "#ff4d5a",
    delay: (index * 0.37) % 2.2,
    minor: t !== 0.5,
  };
});
const holidayWire = Array.from({ length: LIGHT_SWAGS }, (_, i) => `M${i * 100} 2Q${i * 100 + 50} 46 ${i * 100 + 100} 2`).join("");

function HolidayLights() {
  return (
    <div className="holiday-lights" aria-hidden="true">
      <svg viewBox={`0 0 ${LIGHT_SWAGS * 100} 48`} preserveAspectRatio="none"><path d={holidayWire} /></svg>
      {holidayBulbs.map((bulb, index) => (
        <i
          key={index}
          className={bulb.minor ? "minor" : undefined}
          style={{ left: `${bulb.left}%`, top: `${bulb.top}px`, animationDelay: `${bulb.delay}s`, "--bulb": bulb.color } as CSSProperties}
        />
      ))}
    </div>
  );
}

const TWINKLE_STARS = [
  { left: 8, top: 12, size: 3, delay: 0 },
  { left: 19, top: 27, size: 2, delay: 1.4 },
  { left: 31, top: 9, size: 3, delay: 2.6 },
  { left: 44, top: 19, size: 2, delay: 0.8 },
  { left: 55, top: 8, size: 3, delay: 3.1 },
  { left: 63, top: 29, size: 2, delay: 1.9 },
  { left: 74, top: 14, size: 3, delay: 0.4 },
  { left: 90, top: 30, size: 2, delay: 2.2 },
  { left: 96, top: 11, size: 3, delay: 1.1 },
  { left: 4, top: 38, size: 2, delay: 3.6 },
];

function TwinkleStars() {
  return (
    <div className="twinkle-stars">
      {TWINKLE_STARS.map((star, index) => (
        <i
          key={index}
          style={{ left: `${star.left}%`, top: `${star.top}%`, width: star.size, height: star.size, animationDelay: `${star.delay}s` }}
        />
      ))}
      <b className="shooting-star" />
    </div>
  );
}

function Reindeer({ x, y, lead = false }: { x: number; y: number; lead?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="18" cy="16" rx="9" ry="4.2" />
      <path d="M25 14 30 7l5 1-1 2.5-4 .5-3 6Z" />
      <path className="sleigh-line" d="M30 7 28 2M29.2 4.5 26.5 3.5M31 7l2-4.5M12 18 7 25M14 19l-1 7M23 19l3 6M25 18l6 4M9 14 6 12" />
      {lead && <circle className="sleigh-nose" cx="35.4" cy="8.6" r="1.7" />}
    </g>
  );
}

function SantaSleigh() {
  return (
    <div className="santa-sleigh">
      <svg viewBox="0 0 160 36">
        <path className="sleigh-line sleigh-reins" d="M40 15C52 20 60 20 72 19M72 19c12 0 20-1 32-3M104 16c10-1 18-2 30-4" />
        <circle cx="11" cy="11" r="5.5" />
        <path d="M4 12c0 9 6 11 26 11h8c4 0 6-4 4-10h-6c0 4-2 5-8 5H16c-4 0-4-5-4-9Z" />
        <path className="sleigh-line" d="M2 28h34c6 0 8-3 7-6M12 23v5M30 23v5" />
        <path d="M17 18c0-6 10-6 10 0Z" />
        <circle cx="22" cy="9" r="3.2" />
        <path d="M19.5 7 26 2.5 24.5 8Z" />
        <Reindeer x={50} y={6} />
        <Reindeer x={82} y={3} />
        <Reindeer x={114} y={0} lead />
      </svg>
      <span className="sleigh-trail" />
    </div>
  );
}

function Snowman() {
  return (
    <svg className="snowman" viewBox="0 0 70 96">
      <defs>
        <radialGradient id="snowman-body" cx=".38" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".7" stopColor="#dbe8f2" />
          <stop offset="1" stopColor="#a9bfd2" />
        </radialGradient>
      </defs>
      <path d="M17 52 3 40M6 42l-4 5M53 52l14-12M64 42l4 5" stroke="#5a3a26" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <circle cx="35" cy="72" r="22" fill="url(#snowman-body)" />
      <circle cx="35" cy="44" r="16" fill="url(#snowman-body)" />
      <circle cx="35" cy="23" r="11.5" fill="url(#snowman-body)" />
      <path d="M22 31c8 5 18 5 26 0l1 5c-9 5-19 5-28 0Z" fill="#e3263c" />
      <path d="M43 34l5 15-6 1-3-14Z" fill="#c41c33" />
      <rect x="23" y="11" width="24" height="4" rx="2" fill="#141c26" />
      <path d="M27 12 28 0h14l1 12Z" fill="#1b2532" />
      <rect x="27.4" y="7" width="15.2" height="3" fill="#e3263c" />
      <circle cx="31" cy="20.5" r="1.5" fill="#1b2532" />
      <circle cx="39" cy="20.5" r="1.5" fill="#1b2532" />
      <path d="M35 23.5 46 26l-11 1.6Z" fill="#ff8a2b" />
      <circle cx="35" cy="42" r="1.7" fill="#1b2532" />
      <circle cx="35" cy="50" r="1.7" fill="#1b2532" />
      <circle cx="35" cy="66" r="1.7" fill="#1b2532" />
    </svg>
  );
}

function Gifts() {
  return (
    <g>
      <rect x="134" y="200" width="24" height="20" rx="2" fill="#d92b40" />
      <rect x="143.5" y="200" width="5" height="20" fill="#ffd66b" />
      <rect x="132" y="196" width="28" height="6" rx="2" fill="#f0485b" />
      <rect x="143.5" y="196" width="5" height="6" fill="#ffe08a" />
      <path d="M146 196c-5-7-11-3-5 0ZM146 196c5-7 11-3 5 0Z" fill="#ffd66b" />
      <rect x="70" y="207" width="18" height="14" rx="2" fill="#2f9b6b" />
      <rect x="77" y="207" width="4" height="14" fill="#f3f9fe" />
      <rect x="68.5" y="204" width="21" height="5" rx="2" fill="#3fb57f" />
      <rect x="77" y="204" width="4" height="5" fill="#ffffff" />
    </g>
  );
}

function ChristmasCountdown() {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const update = () => setLabel(christmasCountdownLabel(new Date()));
    update();
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, []);
  return (
    <div className="xmas-countdown" data-testid="text-christmas-countdown">
      {label && (
        <span>
          <Gift size={12} aria-hidden="true" />
          {label}
        </span>
      )}
    </div>
  );
}

function SantaHat() {
  return (
    <svg viewBox="0 0 100 80">
      <defs>
        <linearGradient id="santa-hat-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6470" />
          <stop offset=".55" stopColor="#e3263c" />
          <stop offset="1" stopColor="#9f0d27" />
        </linearGradient>
      </defs>
      <path d="M13 60C15 34 34 9 58 8c19-1 31 14 33 31-7-9-17-11-23-6 8 9 14 19 16 27Z" fill="url(#santa-hat-red)" />
      <path d="M68 33c-9-7-22-6-32 3 12-3 22 0 28 6Z" fill="#8f0b23" opacity=".45" />
      <rect x="5" y="54" width="88" height="21" rx="10.5" fill="#fff" />
      <rect x="5" y="64" width="88" height="11" rx="5.5" fill="#dfe8ee" opacity=".7" />
      <circle cx="91" cy="42" r="10" fill="#fff" />
      <circle cx="93" cy="45" r="6" fill="#dfe8ee" opacity=".6" />
    </svg>
  );
}

function Pine({ x, base, height, width, lights = false }: { x: number; base: number; height: number; width: number; lights?: boolean }) {
  const tiers = 4;
  const top = base - height;
  const step = (height * 0.86) / tiers;
  const shapes = Array.from({ length: tiers }, (_, i) => {
    const y = top + i * step * 0.8;
    const h = step * 1.55;
    const hw = (width / 2) * (0.42 + (0.58 * (i + 1)) / tiers);
    return { y, h, hw };
  });
  return (
    <g>
      <rect x={x - width * 0.05} y={base - height * 0.14} width={width * 0.1} height={height * 0.14} fill="#3a2418" />
      {shapes.map(({ y, h, hw }, i) => (
        <g key={i}>
          <path d={`M${x} ${y}L${x + hw} ${y + h}Q${x} ${y + h + 7} ${x - hw} ${y + h}Z`} fill={i % 2 ? "#0f4a35" : "#0c3d2c"} />
          <path
            d={`M${x} ${y}L${x + hw * 0.44} ${y + h * 0.44}L${x + hw * 0.2} ${y + h * 0.36}L${x} ${y + h * 0.48}L${x - hw * 0.22} ${y + h * 0.36}L${x - hw * 0.44} ${y + h * 0.44}Z`}
            fill="#eef6fc"
            opacity=".92"
          />
        </g>
      ))}
      {lights && (
        <>
          {shapes.flatMap(({ y, h, hw }, i) =>
            [-0.55, 0.05, 0.6].map((offset, j) => (
              <circle
                key={`${i}-${j}`}
                className="pine-light"
                cx={x + hw * offset * 0.8}
                cy={y + h * (0.72 + j * 0.08)}
                r="2.6"
                fill={LIGHT_COLORS[(i + j) % LIGHT_COLORS.length]}
                style={{ filter: "drop-shadow(0 0 4px currentColor)", color: LIGHT_COLORS[(i + j) % LIGHT_COLORS.length] }}
              />
            )),
          )}
          <path
            d={`M${x} ${top - 13}l3.2 7.2 7.8.8-5.8 5.2 1.7 7.7-6.9-4-6.9 4 1.7-7.7-5.8-5.2 7.8-.8Z`}
            fill="#ffd66b"
            style={{ filter: "drop-shadow(0 0 7px #ffd66b)" }}
          />
        </>
      )}
    </g>
  );
}

function WinterGround() {
  const pines = (
    <>
      <Pine x={48} base={212} height={120} width={78} />
      <Pine x={176} base={220} height={92} width={62} />
      <Pine x={112} base={222} height={176} width={112} lights />
      <Gifts />
    </>
  );
  return (
    <div className="winter-ground">
      <svg className="snow-hills" viewBox="0 0 1200 150" preserveAspectRatio="none">
        <defs>
          <linearGradient id="snow-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8fa9bf" />
            <stop offset="1" stopColor="#3f566b" />
          </linearGradient>
          <linearGradient id="snow-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dce9f3" />
            <stop offset=".45" stopColor="#8fa8be" />
            <stop offset="1" stopColor="#3b5167" />
          </linearGradient>
        </defs>
        <path d="M0 62C170 18 330 30 480 78c130 40 250 40 380 4C990 44 1100 22 1200 50V150H0Z" fill="url(#snow-back)" opacity=".55" />
        <path d="M0 78C140 44 280 60 420 104c120 36 260 40 390 6C940 76 1080 52 1200 84V150H0Z" fill="url(#snow-front)" />
      </svg>
      <svg className="pines pines-left" viewBox="0 0 230 220">{pines}</svg>
      <svg className="pines pines-right" viewBox="0 0 230 220">{pines}</svg>
      <Snowman />
    </div>
  );
}

function ChristmasSnowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flakes: Array<{ x: number; y: number; radius: number; speed: number; drift: number; phase: number; opacity: number }> = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let lastTime = 0;
    let wind = 0;

    const randomize = (flake: typeof flakes[number], initial = false) => {
      flake.x = Math.random() * width;
      flake.y = initial ? Math.random() * height : -12;
      flake.radius = 0.7 + Math.random() * 2.5;
      flake.speed = 22 + Math.random() * 66;
      flake.drift = 7 + Math.random() * 24;
      flake.phase = Math.random() * Math.PI * 2;
      flake.opacity = 0.28 + Math.random() * 0.68;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(190, Math.max(65, Math.round(width * height / 6200)));
      // Setting array.length only creates empty slots, not flake objects.
      // Create each flake before randomize() writes its position and physics.
      flakes.splice(
        0,
        flakes.length,
        ...Array.from({ length: count }, () => ({
          x: 0,
          y: 0,
          radius: 0,
          speed: 0,
          drift: 0,
          phase: 0,
          opacity: 0,
        })),
      );
      for (const flake of flakes) randomize(flake, true);
    };

    const draw = (time: number) => {
      const delta = Math.min((time - (lastTime || time)) / 1000, 0.04);
      lastTime = time;
      wind = Math.sin(time * 0.00019) * 17 + Math.sin(time * 0.000071) * 11;
      context.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.phase += delta * (0.45 + flake.speed / 100);
        flake.y += flake.speed * delta;
        flake.x += (wind * 0.28 + Math.sin(flake.phase) * flake.drift) * delta;
        if (flake.y - flake.radius > height || flake.x < -18 || flake.x > width + 18) {
          randomize(flake);
          if (flake.x > width / 2) flake.x = Math.random() * width;
        }

        const depth = flake.radius / 3.2;
        context.beginPath();
        context.fillStyle = `rgba(255,255,255,${flake.opacity})`;
        context.shadowColor = "rgba(224,241,255,.8)";
        context.shadowBlur = flake.radius * 2.4;
        context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        context.fill();

        if (flake.speed > 70 && flake.radius > 2 && Math.abs(wind) > 8) {
          context.beginPath();
          context.strokeStyle = `rgba(235,246,255,${flake.opacity * 0.28})`;
          context.lineWidth = 0.7;
          context.moveTo(flake.x, flake.y);
          context.lineTo(flake.x - wind * 0.035, flake.y - 5 * depth);
          context.stroke();
        }
      }
      context.shadowBlur = 0;
      if (!reducedMotion) frame = window.requestAnimationFrame(draw);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (reducedMotion) draw(0);
    else frame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="christmas-snowfall" aria-hidden="true" />;
}

function liveDateLabel(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function InfoScreen({ goHome }: { goHome: () => void }) {
  return (
    <section className="browser-window cocox-info-screen" aria-label="CocoX.wtf information">
      <div className="settings-tabbar"><span>ⓘ CocoX.wtf Info</span><button onClick={goHome} aria-label="Close info">×</button></div>
      <div className="cocox-info-content">
        <div className="cocox-info-mark"><Info size={28} /></div>
        <p className="cocox-info-eyebrow">ABOUT COCONUT WATER</p>
        <h1>CocoX.wtf</h1>
        <p className="cocox-info-created">The website has been created in <strong>May 2025</strong>.</p>
        <p className="cocox-info-description">
          CocoX.wtf is a fun all-in-one web hub with a built-in browsing experience, shortcuts,
          games, music, movies, chat, AI tools, and community features — all brought together
          in one place.
        </p>
        <button type="button" className="cocox-info-home" onClick={goHome}>Back to Home</button>
      </div>
    </section>
  );
}

function WebsiteCredits() {
  const [names, setNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadCredits() {
      if (!supabase) { setAvailable(false); setLoading(false); return; }
      // Visitors who completed the welcome screen before this feature can sync their
      // locally saved answer the next time they open the site.
      try {
        const previousAnswer = localStorage.getItem(WELCOME_ANSWER_KEY)?.trim();
        if (previousAnswer) {
          const { ensureChatUserId } = await import("@/lib/supabase");
          const userId = await ensureChatUserId();
          if (userId) {
            await supabase.from("website_referral_credits").upsert(
              { user_id: userId, name: previousAnswer.slice(0, 60) },
              { onConflict: "user_id" },
            );
          }
        }
      } catch (migrationError) {
        console.warn("Could not sync an existing website credit:", migrationError);
      }
      const { data, error } = await supabase
        .from("website_referral_credits")
        .select("name")
        .order("created_at", { ascending: true })
        .limit(500);
      if (cancelled) return;
      if (error) { setAvailable(false); setLoading(false); return; }
      setNames([...new Set((data ?? []).map((row) => String(row.name ?? "").trim()).filter(Boolean))]);
      setLoading(false);
    }
    void loadCredits();
    return () => { cancelled = true; };
  }, []);

  return (
    <footer className="website-credits" aria-label="Website credits">
      <span className="website-credits-kicker">COMMUNITY CREDITS</span>
      <h2>Who shared CocoX.wtf</h2>
      <p>Thanks to everyone who helped people find this website.</p>
      {loading ? <span className="website-credits-muted">Loading names…</span>
        : !available ? <span className="website-credits-muted">Community credits are temporarily unavailable.</span>
        : names.length ? <ul>{names.map((name) => <li key={name}>{name}</li>)}</ul>
        : <span className="website-credits-muted">No names have been added yet.</span>}
      <span className="website-credits-maker">Website created by Josh.G</span>
    </footer>
  );
}

// The classic CocoX.wtf home page, shown as the Browser app's home tab.
export function ClassicHome({ openSite }: { openSite: (url: string) => void }) {
  const [search, setSearch] = useState("");
  const [taglineIndex, setTaglineIndex] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTaglineIndex((current) => (current + 1) % homeTaglines.length);
    }, 4000);
    return () => window.clearInterval(interval);
  }, []);
  function submit(event: FormEvent) {
    event.preventDefault();
    const url = normalizeAddress(search);
    if (url) openSite(url);
  }
  return (
    <>
      <div className="space-scene christmas-scene" aria-hidden="true">
        <div className="starfield" />
        <TwinkleStars />
        <ChristmasSnowfall />
        <div className="winter-moon" />
        <SantaSleigh />
        <HolidayLights />
        <div className="aurora aurora-green" />
        <div className="aurora aurora-red" />
        <div className="aurora aurora-glow" />
        <WinterGround />
      </div>
      <section className="home-content christmas-home">
        <ChristmasCountdown />
        <div className="oxygen-brand">
          <h1><span className="santa-c"><span className="santa-hat" aria-hidden="true"><SantaHat /></span>C</span>oconut Water</h1>
        </div>
        <p className="tagline tagline-animated" key={taglineIndex}>{homeTaglines[taglineIndex]}</p>
        <form className="searchbar" onSubmit={submit} role="search">
          <Search size={17} className="search-icon" aria-hidden="true" />
          <input
            className="search-input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search or enter a website address"
            aria-label="Search or enter a website address"
            data-testid="input-web-search"
          />
          <button className="search-go" type="submit" aria-label="Search" data-testid="button-search">
            <ArrowRight size={17} />
          </button>
        </form>
        <div className="shortcuts" aria-label="Popular websites">
          {shortcuts.map((site) => (
            <button
              className="shortcut-chip"
              type="button"
              onClick={() => openSite(site.href)}
              key={site.name}
              aria-label={`Open ${site.name}`}
              data-testid={`link-${site.name.toLowerCase()}`}
            >
              <span className={`shortcut-mark ${site.style}`}>{site.mark}</span>
              <span>{site.name}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="date-line">{liveDateLabel(now)}</div>
    </>
  );
}

function BrowserWindow({
  tabs,
  activeId,
  setActiveId,
  openTab,
  closeTab,
  navigate,
  markShown,
  goHome,
}: {
  tabs: BrowserTab[];
  activeId: number;
  setActiveId: (id: number) => void;
  openTab: () => void;
  closeTab: (id: number) => void;
  navigate: (url: string) => void;
  markShown: (url: string) => void;
  goHome: () => void;
}) {
  const active = tabs.find((tab) => tab.id === activeId) ?? tabs[0];
  const [address, setAddress] = useState(active?.shown ?? shownAddress(active?.url ?? "about:blank"));
  const [reload, setReload] = useState(0);
  const [proxyState, setProxyState] = useState<"starting" | "ready" | "error">("starting");
  const [proxyError, setProxyError] = useState("");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const url = active?.url ?? "about:blank";
  const shownUrl = active?.shown ?? url;
  const [proxyMode, setMode] = useState<ProxyMode>("ytplayer");
  const engine = engineFor(url, proxyMode);
  // Page to return to when pressing Back while a video plays in YouTube Player mode.
  const beforePlayer = useRef<string | null>(null);

  useEffect(() => {
    setMode(getProxyMode());
    const onChange = () => setMode(getProxyMode());
    window.addEventListener(PROXY_MODE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(PROXY_MODE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setProxyState("starting");
    ensureProxy(engine)
      .then(() => !cancelled && setProxyState("ready"))
      .catch((error: unknown) => {
        if (cancelled) return;
        setProxyError(error instanceof Error ? error.message : "The proxy couldn't start.");
        setProxyState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [reload, engine]);

  const lastShown = useRef(shownUrl);
  useEffect(() => {
    if (proxyState !== "ready") return;
    const timer = window.setInterval(frameLoaded, 1000);
    return () => window.clearInterval(timer);
  });

  function frameLoaded() {
    try {
      const loc = frameRef.current?.contentWindow?.location;
      if (!loc) return;
      const real = fromProxyUrl(loc.pathname + loc.search);
      if (real) {
        const full = real + loc.hash;
        if (full === lastShown.current) return;
        lastShown.current = full;
        setAddress(full);
        if (engineFor(full, proxyMode) === "player") {
          // A video was opened inside YouTube: play it in YouTube's own player instead.
          beforePlayer.current = shownUrl;
          navigate(full);
          return;
        }
        markShown(full);
      }
    } catch {
      /* frame not readable yet */
    }
  }
  function frameHistory(step: -1 | 1) {
    if (engine === "player") {
      if (step === -1) {
        const back = beforePlayer.current ?? "https://www.youtube.com/";
        beforePlayer.current = null;
        navigate(back);
        setAddress(back);
      }
      return;
    }
    try {
      frameRef.current?.contentWindow?.history.go(step);
    } catch {
      /* ignore */
    }
  }

  function go(raw: string) {
    const typed = raw.trim().toLowerCase();
    if (typed === HOME_ADDRESS || typed === "about:blank") {
      navigate("about:blank");
      setAddress(HOME_ADDRESS);
      return;
    }
    const next = normalizeAddress(raw);
    if (next) {
      navigate(next);
      setAddress(next);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    go(address);
  }

  return (
    <section className="browser-window" aria-label="CocoX.wtf browser">
      <div className="tab-row">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`browser-tab ${tab.id === activeId ? "active" : ""}`}
            onClick={() => {
              setActiveId(tab.id);
              setAddress(tab.shown ?? shownAddress(tab.url));
            }}
          >
            <span className="tab-dot" />
            <span className="tab-title">
              {tab.url === "about:blank" ? "Home" : tabTitle(tab.shown ?? tab.url)}
            </span>
            <X
              size={13}
              className="tab-close"
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
            />
          </button>
        ))}
        <button type="button" className="new-tab" aria-label="New tab" onClick={openTab}>
          <Plus size={17} />
        </button>
      </div>
      <div className="address-row">
        <div className="browser-controls">
          {url !== "about:blank" && (
            <>
              <button aria-label="Back" onClick={() => frameHistory(-1)}>
                <ArrowLeft size={15} />
              </button>
              <button aria-label="Forward" onClick={() => frameHistory(1)}>
                <ArrowRight size={15} />
              </button>
              <button aria-label="Reload" onClick={() => setReload((n) => n + 1)}>
                <RotateCw size={15} />
              </button>
            </>
          )}
          <button aria-label="Home" onClick={goHome}>
            <House size={15} />
          </button>
        </div>
        <form className="address-bar" onSubmit={submit}>
          <input
            aria-label="Website address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="submit" aria-label="Go">
            <ArrowRight size={14} />
          </button>
        </form>
        {url !== "about:blank" && <button
          className="external-open"
          type="button"
          aria-label="Open current website in a regular browser tab"
          onClick={() => {
            if (url !== "about:blank") window.open(shownUrl, "_blank", "noopener,noreferrer");
          }}
        >
          <ExternalLink size={15} />
        </button>}
      </div>
      {url === "about:blank" ? (
        <div className="browser-home">
          <ClassicHome openSite={go} />
        </div>
      ) : (
        <div className="browser-page">
          {proxyState === "ready" ? (
            <iframe
              ref={frameRef}
              key={`${activeId}-${url}-${reload}-${engine}`}
              src={toProxyUrl(url, engine)}
              onLoad={frameLoaded}
              title={`CocoX.wtf browser: ${tabTitle(shownUrl)}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
            />
          ) : (
            <div className="browser-empty">
              <div className="empty-card">
                <h2>{proxyState === "starting" ? "Starting proxy…" : "Proxy couldn't start"}</h2>
                <p>
                  {proxyState === "starting"
                    ? "Connecting to the proxy server. This only takes a second."
                    : `${proxyError} Press reload to try again.`}
                </p>
              </div>
            </div>
          )}
          {engine === "player" ? (
            <div className="embed-note">
              <button type="button" onClick={() => setProxyMode("scramjet")}>Play through Scramjet</button>
            </div>
          ) : isYouTubeUrl(url) && proxyMode !== "ytplayer" ? (
            <div className="embed-note">
              <button type="button" onClick={() => setProxyMode("ytplayer")}>Use YouTube Player</button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}

function LaunchCocoX({ onLaunch }: { onLaunch: () => void }) {
  return (
    <main className="oxygen-page" style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: 24, boxSizing: "border-box" }}>
      <section style={{ width: "min(100%, 420px)", textAlign: "center" }}>
        <div className="oxygen-brand" style={{ marginBottom: 12 }}>
          <span className="oxygen-accent" />
          <h1>CocoX.wtf OS</h1>
        </div>
        <p className="tagline" style={{ fontSize: 13, marginBottom: 24 }}>
          Your browser, your way.
        </p>
        <button
          type="button"
          onClick={onLaunch}
          style={{ padding: "12px 22px", border: "1px solid #45454b", borderRadius: 10, background: "#f1f1f2", color: "#111", fontWeight: 700, cursor: "pointer" }}
        >
          Launch CocoX.wtf
        </button>
      </section>
    </main>
  );
}

export function CocoXApp() {
  const [launched, setLaunched] = useState(false);

  // /index.html is the direct launch entry point for CocoX.wtf.
  useEffect(() => {
    if (window.location.pathname.replace(/\/+$/, "") === "/index.html") {
      setLaunched(true);
    }
  }, []);

  const launchCocoX = () => {
    // Must run synchronously from the button click so popup blockers allow it.
    // Open the explicit index.html URL without adding a query parameter.
    const launchUrl = new URL("/index.html", window.location.origin);
    const opened = window.open(launchUrl.toString(), "_blank");
    if (!opened) {
      window.alert("Please allow pop-ups for this site, then press Launch CocoX.wtf again.");
    }
  };

  if (!launched) return <LaunchCocoX onLaunch={launchCocoX} />;
  return <CocoXBrowserApp />;
}

type AIMessage = { role: "user" | "assistant"; content: string };

function AIScreen({ goHome }: { goHome: () => void }) {
  const [model, setModel] = useState(() => typeof window !== "undefined" ? localStorage.getItem("cocox-openrouter-model") || "openai/gpt-4o-mini" : "openai/gpt-4o-mini");
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const content = prompt.trim();
    if (!content || busy) return;
    const nextMessages: AIMessage[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setPrompt("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: model.trim() || "openai/gpt-4o-mini", messages: nextMessages }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || `CocoX.wtf AI returned HTTP ${response.status}.`);
      const answer = data?.answer;
      if (typeof answer !== "string" || !answer.trim()) throw new Error("The selected model returned an empty response.");
      setMessages([...nextMessages, { role: "assistant", content: answer.trim() }]);
    } catch (err) {
      setMessages(nextMessages);
      setError(err instanceof Error ? err.message : "Couldn't contact CocoX.wtf AI. Check the server's idk.env file and model.");
    } finally {
      setBusy(false);
    }
  }

  function newChat() {
    setMessages([]);
    setError("");
    setPrompt("");
  }

  return <section className="cocox-ai-screen">
    <header className="ai-header">
      <button className="settings-back" onClick={goHome}><ArrowLeft size={16}/> Home</button>
      <div className="ai-brand"><span className="ai-brand-icon"><Sparkles size={18}/></span><div><span className="settings-kicker">POWERED BY OPENROUTER</span><h1>CocoX.wtf AI</h1><p>Chat with models from across the AI universe.</p></div></div>
      <div className="ai-header-actions">
        <button type="button" className="ai-icon-button" onClick={newChat} title="New chat" aria-label="New chat"><Plus size={17}/></button>
      </div>
    </header>
    <div className="ai-model-row"><span><span className="online-live-dot"/> Server-connected AI</span><label>Model <input aria-label="OpenRouter model ID" value={model} onChange={e=>{setModel(e.target.value);localStorage.setItem("cocox-openrouter-model",e.target.value);}} /></label><a href="https://openrouter.ai/models" target="_blank" rel="noreferrer">Browse models <ExternalLink size={11}/></a></div>
    <div className="ai-chat-area" ref={scrollRef}>
      {messages.length === 0 ? <div className="ai-empty-state"><div className="ai-empty-orb"><Bot size={34}/></div><h2>What can I help with?</h2><p>Ask CocoX.wtf AI anything. Your selected OpenRouter model will answer.</p><div className="ai-suggestions">{["Explain something simply", "Help me write code", "Give me creative ideas"].map(item=><button type="button" key={item} onClick={()=>setPrompt(item)}>{item}<ArrowRight size={13}/></button>)}</div></div> : <div className="ai-messages">{messages.map((message,index)=><article className={`ai-message ${message.role}`} key={`${index}-${message.role}`}><div className="ai-message-avatar">{message.role === "assistant" ? <Sparkles size={15}/> : "You"}</div><div className="ai-message-content"><span>{message.role === "assistant" ? "CocoX.wtf AI" : "You"}</span><p>{message.content}</p></div></article>)}{busy && <article className="ai-message assistant"><div className="ai-message-avatar"><Sparkles size={15}/></div><div className="ai-message-content"><span>CocoX.wtf AI</span><p className="ai-thinking"><LoaderCircle size={15}/> Thinking…</p></div></article>}</div>}
    </div>
    {error && <p className="ai-error" role="alert">{error}</p>}
    <form className="ai-composer" onSubmit={sendMessage}><textarea value={prompt} onChange={e=>setPrompt(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();e.currentTarget.form?.requestSubmit();}}} placeholder="Message CocoX.wtf AI…" rows={1} aria-label="Message CocoX.wtf AI"/><button type="submit" disabled={busy || !prompt.trim()} aria-label="Send message">{busy?<LoaderCircle size={17} className="ai-spin"/>:<Send size={17}/>}</button></form>
    <p className="ai-disclaimer">AI responses can be inaccurate. Model usage may cost money depending on your OpenRouter account.</p>
  </section>;
}

function SettingsScreen({ goHome }: { goHome: () => void }) {
  const presets = ["#ff7a00", "#ff4d00", "#ff9f1c", "#ff3b5c", "#a855f7", "#3b82f6", "#06b6d4", "#ec4899", "#ffffff"];
  const [accent, setAccent] = useState(() => (typeof window !== "undefined" && localStorage.getItem("cocox-accent")) || "#ff7a00");
  const [background, setBackground] = useState(() => (typeof window !== "undefined" && localStorage.getItem("cocox-background")) || "space");
  const [glass, setGlass] = useState(() => typeof window === "undefined" || localStorage.getItem("cocox-glass") !== "false");
  const [motion, setMotion] = useState(() => typeof window === "undefined" || localStorage.getItem("cocox-motion") !== "false");
  const [compact, setCompact] = useState(() => typeof window !== "undefined" && localStorage.getItem("cocox-compact") === "true");
  const [showShortcuts, setShowShortcuts] = useState(() => typeof window === "undefined" || localStorage.getItem("cocox-shortcuts") !== "false");
  const [fontSize, setFontSize] = useState(() => Number((typeof window !== "undefined" && localStorage.getItem("cocox-font-size")) || 100));
  const [proxyMode, setProxyModeState] = useState<ProxyMode>("ytplayer");
  const [relay, setRelay] = useState("");
  useEffect(() => { setProxyModeState(getProxyMode()); setRelay(localStorage.getItem("cocox-wisp-server") ?? ""); }, []);
  function saveRelay(value: string) { const v = value.trim(); if (v && !/^wss?:\/\//.test(v)) return; setWispServer(v); }
  function chooseProxy(mode: ProxyMode) { setProxyModeState(mode); setProxyMode(mode); }
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--cocox-accent", accent);
    root.style.setProperty("--cocox-font-scale", `${fontSize / 100}`);
    root.dataset["cocoxBackground"] = background;
    root.dataset["cocoxGlass"] = String(glass);
    root.dataset["cocoxMotion"] = String(motion);
    root.dataset["cocoxCompact"] = String(compact);
    root.dataset["cocoxShortcuts"] = String(showShortcuts);
    localStorage.setItem("cocox-accent", accent);
    localStorage.setItem("cocox-background", background);
    localStorage.setItem("cocox-glass", String(glass));
    localStorage.setItem("cocox-motion", String(motion));
    localStorage.setItem("cocox-compact", String(compact));
    localStorage.setItem("cocox-shortcuts", String(showShortcuts));
    localStorage.setItem("cocox-font-size", String(fontSize));
  }, [accent, background, glass, motion, compact, showShortcuts, fontSize]);
  function reset() {
    setAccent("#ff7a00"); setBackground("space"); setGlass(true); setMotion(true);
    setCompact(false); setShowShortcuts(true); setFontSize(100); chooseProxy("ytplayer");
  }
  return <section className="settings-screen">
    <header className="settings-header"><button className="settings-back" onClick={goHome}><ArrowLeft size={16}/> Home</button><div><span className="settings-kicker">COCOX CONTROL CENTER</span><h1>Customize CocoX.wtf</h1><p>Make your browser look and feel exactly how you want.</p></div></header>
    <div className="settings-grid">
      <section className="settings-card"><h2>Appearance color</h2><p>Choose your accent color for buttons, highlights and active icons.</p>
        <div className="settings-swatches">{presets.map(color => <button key={color} aria-label={`Choose ${color}`} title={color} className={`settings-swatch ${accent.toLowerCase()===color ? "active" : ""}`} style={{background:color}} onClick={()=>setAccent(color)}/>)}</div>
        <label className="settings-field">Custom color <input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/><code>{accent.toUpperCase()}</code></label>
      </section>
      <section className="settings-card"><h2>Background</h2><p>Pick the look behind your home screen.</p><div className="settings-options">
        {[{id:"space",name:"Space stars"},{id:"dark",name:"Pure black"},{id:"gradient",name:"Soft gradient"},{id:"orange",name:"Orange glow"}].map(item=><button key={item.id} className={`settings-option ${background===item.id?"active":""}`} onClick={()=>setBackground(item.id)}>{item.name}{background===item.id&&<span>✓</span>}</button>)}
      </div></section>
      <section className="settings-card"><h2>Interface</h2><p>Adjust the way CocoX.wtf is displayed.</p>
        <label className="settings-toggle"><span><b>Liquid glass dock</b><small>Use a translucent blurred navigation bar</small></span><input type="checkbox" checked={glass} onChange={e=>setGlass(e.target.checked)}/></label>
        <label className="settings-toggle"><span><b>Animations</b><small>Enable smooth transitions and entrance effects</small></span><input type="checkbox" checked={motion} onChange={e=>setMotion(e.target.checked)}/></label>
        <label className="settings-toggle"><span><b>Compact navigation</b><small>Make the bottom dock smaller</small></span><input type="checkbox" checked={compact} onChange={e=>setCompact(e.target.checked)}/></label>
        <label className="settings-toggle"><span><b>Home shortcuts</b><small>Show DuckDuckGo, YouTube and other shortcuts</small></span><input type="checkbox" checked={showShortcuts} onChange={e=>setShowShortcuts(e.target.checked)}/></label>
        <label className="settings-field settings-range">Website text size <strong>{fontSize}%</strong><input type="range" min="80" max="125" step="5" value={fontSize} onChange={e=>setFontSize(Number(e.target.value))}/></label>
      </section>
      <section className="settings-card"><h2>Proxy</h2><p>CocoX.wtf opens websites through one proxy: Scramjet. Choose whether YouTube videos play in YouTube's own player instead.</p><div className="settings-options">
        {([{id:"ytplayer",name:"Scramjet + YouTube Player — YouTube videos play in YouTube's own player (no bot check), every other page through Scramjet"},{id:"scramjet",name:"Scramjet for all sites — YouTube videos go through the proxy too"}] as const).map(item=><button key={item.id} className={`settings-option ${proxyMode===item.id?"active":""}`} onClick={()=>chooseProxy(item.id)}>{item.name}{proxyMode===item.id&&<span>✓</span>}</button>)}
      </div>
        <label className="settings-field">Proxy server (optional) <input type="text" placeholder="wss://your-server.com/" value={relay} onChange={e=>setRelay(e.target.value)} onBlur={e=>saveRelay(e.target.value)} style={{flex:1,minWidth:0}}/></label>
        <p style={{fontSize:12,opacity:.75}}>Leave empty to use Anura (wss://anura.pro/) by default. Paste a custom wss:// server here only if you want to override it, then reload the browser.</p>
      </section>
      <section className="settings-card settings-preview"><h2>Live preview</h2><p>Your accent color is applied across CocoX.wtf.</p><button className="settings-preview-button">CocoX.wtf button preview</button><span className="settings-preview-dot" style={{background:accent}}/></section>
    </div>
    <section className="settings-card settings-community-credits"><WebsiteCredits /></section>
    <button className="settings-reset" onClick={reset}>Reset all settings</button>
  </section>;
}

function CocoXPresenceTracker({
  onCount,
  onStatus,
}: {
  onCount: (count: number) => void;
  onStatus: (status: "connecting" | "live" | "offline") => void;
}) {
  useEffect(() => {
    if (!supabase) {
      onStatus("offline");
      return;
    }

    let alive = true;
    let channel: RealtimeChannel | null = null;
    const updateCount = () => {
      if (!alive || !channel) return;
      const presence = channel.presenceState();
      const total = Object.values(presence).reduce(
        (sum, sessions) => sum + sessions.length,
        0,
      );
      onCount(total);
    };

    // One shared channel both publishes this browser's presence and observes
    // the room. Opening the Online People screen must not create a second
    // subscription to the same topic.
    let presenceKey = "";
    try {
      const keyName = "cocox-online-presence-id";
      presenceKey = sessionStorage.getItem(keyName) || "";
      if (!presenceKey) {
        presenceKey = typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        sessionStorage.setItem(keyName, presenceKey);
      }
    } catch {
      presenceKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    channel = supabase.channel("cocox-online-people", {
      config: { presence: { key: presenceKey } },
    });

    channel
      .on("presence", { event: "sync" }, updateCount)
      .subscribe(async (subscriptionStatus) => {
        if (!alive) return;
        if (subscriptionStatus === "SUBSCRIBED") {
          onStatus("live");
          updateCount();
          try {
            await channel?.track({ online_at: new Date().toISOString() });
          } catch (error) {
            console.error("CocoX.wtf presence tracking failed:", error);
          }
        } else if (
          subscriptionStatus === "CHANNEL_ERROR" ||
          subscriptionStatus === "TIMED_OUT" ||
          subscriptionStatus === "CLOSED"
        ) {
          onStatus("offline");
        }
      });

    return () => {
      alive = false;
      if (channel) void supabase?.removeChannel(channel);
    };
  }, [onCount, onStatus]);

  return null;
}

function OnlinePeopleScreen({
  goHome,
  count,
  status,
}: {
  goHome: () => void;
  count: number | null;
  status: "connecting" | "live" | "offline";
}) {
  return <section className="online-people-screen">
    <header className="settings-header"><button className="settings-back" onClick={goHome}><ArrowLeft size={16}/> Home</button><div><span className="settings-kicker">COCOX COMMUNITY</span><h1>Online People</h1><p>See how many people are currently using CocoX.wtf.</p></div></header>
    <div className="online-board" aria-live="polite">
      <div className="online-board-top"><span className="online-live-dot"/><span>{status === "live" ? "LIVE BOARD" : status === "connecting" ? "CONNECTING" : "OFFLINE"}</span><Wifi size={17}/></div>
      <div className="online-count">{count === null ? "—" : count}</div>
      <h2>People Online</h2>
      <p>{status === "live" ? "Live count of active CocoX.wtf sessions" : status === "connecting" ? "Connecting to the live people counter…" : "Live count is unavailable. Check the Supabase connection settings."}</p>
      {status === "live" && <div className="online-people-list">{Array.from({ length: count ?? 0 }, (_, index) => <span className="online-person" key={index}><span className="online-person-dot"/> Person {index + 1}</span>)}</div>}
    </div>
    <p className="online-footnote">The number updates automatically as CocoX.wtf visitors connect and leave. Each browser session counts once.</p>
  </section>;
}

function CocoXBrowserApp() {
  const chat = useCocoXChat();
  const social = useCocoXSocial(chat.userId);
  const [ownerPromptOpen, setOwnerPromptOpen] = useState(false);
  const [ownerKeyInput, setOwnerKeyInput] = useState("");
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [ownerError, setOwnerError] = useState("");
  const [ownerChannelReady, setOwnerChannelReady] = useState(false);
  const [broadcastStartedAt, setBroadcastStartedAt] = useState<number | null>(null);
  const [selectedOwnerVideo, setSelectedOwnerVideo] = useState<"/owner-video-1.mp4" | "/owner-video-2.mp4" | "/owner-broadcast.mp4" | "/owner-video-4.mp4">("/owner-video-1.mp4");
  const [broadcastVideoSrc, setBroadcastVideoSrc] = useState("/owner-video-1.mp4");
  const [audioNeedsGesture, setAudioNeedsGesture] = useState(false);
  const broadcastVideoRef = useRef<HTMLVideoElement>(null);
  const ownerChannelRef = useRef<RealtimeChannel | null>(null);

  // Ctrl+E opens the owner-key prompt from anywhere in CocoX.wtf.
  useEffect(() => {
    const handleOwnerShortcut = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === "e") {
        event.preventDefault();
        setOwnerPromptOpen(true);
      }
    };
    window.addEventListener("keydown", handleOwnerShortcut);
    return () => window.removeEventListener("keydown", handleOwnerShortcut);
  }, []);

  // Supabase Broadcast sends play/stop commands to every connected CocoX.wtf visitor.
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const channel = supabase.channel("cocox-owner-video", { config: { broadcast: { self: true } } });
    ownerChannelRef.current = channel;
    channel
      .on("broadcast", { event: "video-control" }, ({ payload }) => {
        if (!alive || !payload) return;
        if (payload.action === "play" && Number.isFinite(Number(payload.startedAt))) {
          const requestedVideo = ["/owner-video-1.mp4", "/owner-video-2.mp4", "/owner-broadcast.mp4", "/owner-video-4.mp4"].includes(payload.videoSrc) ? payload.videoSrc : "/owner-video-1.mp4";
          setBroadcastVideoSrc(requestedVideo);
          setBroadcastStartedAt(Number(payload.startedAt));
          setAudioNeedsGesture(false);
        } else if (payload.action === "stop") {
          setBroadcastStartedAt(null);
        }
      })
      .subscribe((status) => {
        if (!alive) return;
        setOwnerChannelReady(status === "SUBSCRIBED");
      });
    return () => {
      alive = false;
      ownerChannelRef.current = null;
      void supabase?.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const video = broadcastVideoRef.current;
    if (!video || broadcastStartedAt === null) return;
    let cancelled = false;
    const syncAndPlay = async () => {
      const elapsed = Math.max(0, (Date.now() - broadcastStartedAt) / 1000);
      if (Number.isFinite(video.duration) && video.duration > 0 && elapsed >= video.duration) {
        setBroadcastStartedAt(null);
        return;
      }
      try {
        video.currentTime = elapsed;
        video.muted = false;
        video.volume = 1;
        await video.play();
        if (!cancelled) setAudioNeedsGesture(false);
      } catch {
        // Browsers may block audible autoplay until the visitor interacts once.
        if (!cancelled) setAudioNeedsGesture(true);
      }
    };
    if (video.readyState >= 1) void syncAndPlay();
    else video.addEventListener("loadedmetadata", syncAndPlay, { once: true });
    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", syncAndPlay);
    };
  }, [broadcastStartedAt, broadcastVideoSrc]);

  // Keep the broadcast in front of the CocoX.wtf app and intercept in-app back navigation.
  // Browser chrome and closing the tab remain under the visitor's control.
  useEffect(() => {
    if (broadcastStartedAt === null) return;
    const trapHistory = () => {
      window.history.pushState({ cocoxBroadcast: true }, "", window.location.href);
    };
    const handlePopState = () => trapHistory();
    const handleBroadcastKeys = (event: KeyboardEvent) => {
      if ((event.altKey && event.key === "ArrowLeft") || event.key === "Backspace" || event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        trapHistory();
      }
    };
    trapHistory();
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("keydown", handleBroadcastKeys, true);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("keydown", handleBroadcastKeys, true);
    };
  }, [broadcastStartedAt]);

  async function unlockOwner(event: FormEvent) {
    event.preventDefault();
    if (!supabase) {
      setOwnerError("Supabase is not connected. Refresh and try again.");
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("verify-owner", {
        body: { ownerKey: ownerKeyInput },
      });
      if (error || data?.verified !== true) {
        throw new Error(data?.error || error?.message || "Incorrect owner key.");
      }
      setOwnerUnlocked(true);
      setOwnerError("");
      setOwnerKeyInput("");
    } catch (cause) {
      setOwnerError(cause instanceof Error ? cause.message : "Owner verification failed.");
    }
  }

  async function sendVideoCommand(action: "play" | "stop") {
    const channel = ownerChannelRef.current;
    if (!channel || !ownerChannelReady) {
      setOwnerError("Live control is not connected. Refresh and try again.");
      return;
    }
    const startedAt = Date.now() + 1200;
    const payload = action === "play" ? { action, startedAt, videoSrc: selectedOwnerVideo } : { action };
    const result = await channel.send({ type: "broadcast", event: "video-control", payload });
    if (result !== "ok") {
      setOwnerError("Could not send the command. Check your Supabase Realtime settings.");
      return;
    }
    if (action === "play") { setBroadcastVideoSrc(selectedOwnerVideo); setBroadcastStartedAt(startedAt); }
    else setBroadcastStartedAt(null);
    setOwnerError("");
  }


  // Keep the leave confirmation active throughout CocoX.wtf, regardless of which
  // screen is open (Home, Chat, Games, Music, Movies, Settings, etc.).
  useEffect(() => {
    const confirmLeave = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", confirmLeave);
    return () => window.removeEventListener("beforeunload", confirmLeave);
  }, []);
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [onlineStatus, setOnlineStatus] = useState<"connecting" | "live" | "offline">("connecting");
  const [tabs, setTabs] = useState<BrowserTab[]>([]);
  const [activeId, setActiveId] = useState(0);
  const [nextId, setNextId] = useState(1);
  const [virtualDesktops, setVirtualDesktops] = useState([{ id: 1, name: "Desktop 1", tabs: [] as BrowserTab[], activeId: 0, nextId: 1 }]);
  const [activeDesktopId, setActiveDesktopId] = useState(1);
  const browsing = tabs.length > 0;

  function saveCurrentDesktop() {
    setVirtualDesktops((items) => items.map((desktop) => desktop.id === activeDesktopId
      ? { ...desktop, tabs, activeId, nextId }
      : desktop));
  }
  function switchDesktop(id: number) {
    if (id === activeDesktopId) return;
    const target = virtualDesktops.find((desktop) => desktop.id === id);
    if (!target) return;
    setVirtualDesktops((items) => items.map((desktop) => desktop.id === activeDesktopId
      ? { ...desktop, tabs, activeId, nextId }
      : desktop));
    setTabs(target.tabs);
    setActiveId(target.activeId);
    setNextId(target.nextId);
    setActiveDesktopId(id);
    setMinimized(false);
    setStartOpen(false);
  }
  function addVirtualDesktop() {
    const id = Math.max(0, ...virtualDesktops.map((desktop) => desktop.id)) + 1;
    setVirtualDesktops((items) => [
      ...items.map((desktop) => desktop.id === activeDesktopId ? { ...desktop, tabs, activeId, nextId } : desktop),
      { id, name: `Desktop ${items.length + 1}`, tabs: [], activeId: 0, nextId: 1 },
    ]);
    setTabs([]);
    setActiveId(0);
    setNextId(1);
    setActiveDesktopId(id);
    setMinimized(false);
    setStartOpen(false);
  }

  const [minimized, setMinimized] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  // Every visit starts on the lock screen: Enter or a swipe up lets the visitor in.
  const [locked, setLocked] = useState(true);
  // null until the browser has been asked whether this device already answered the welcome questions.
  const [welcomed, setWelcomed] = useState<boolean | null>(null);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  useEffect(() => {
    const done = welcomeIsDone();
    setWelcomed(done);
    setShowWhatsNew(done && !whatsNewIsDone());
  }, []);
  const activeUrl = tabs.find((tab) => tab.id === activeId)?.url ?? "";
  // The Browser app takes over the whole screen with its original look: no window frame, no taskbar.
  const browserFullscreen = browsing && !minimized && !activeUrl.startsWith("coconut://");

  function openSite(url: string) {
    setMinimized(false);
    setStartOpen(false);
    const id = nextId;
    setNextId(id + 1);
    setTabs((prev) => [...prev, { id, url }]);
    setActiveId(id);
  }
  function openTab() {
    openSite("about:blank");
  }
  function navigate(url: string) {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeId ? { ...tab, url, shown: undefined } : tab)),
    );
  }
  function markShown(shown: string) {
    setTabs((prev) => prev.map((tab) => (tab.id === activeId ? { ...tab, shown } : tab)));
  }
  function closeTab(id: number) {
    setTabs((prev) => {
      const next = prev.filter((tab) => tab.id !== id);
      if (!next.length) setActiveId(0);
      else if (id === activeId) setActiveId(next[next.length - 1]!.id);
      return next;
    });
  }
  function goHome() {
    setTabs([]);
    setActiveId(0);
  }

  // Everything currently open, as the Task Manager lists it.
  const tasks: OsTask[] = tabs.map((tab) => {
    const app = osApps.find((item) => item.screen === tab.url);
    const site = !tab.url.startsWith("coconut://");
    return {
      id: tab.id,
      name: osScreenTitles[tab.url] ?? (tab.url === "about:blank" ? "Browser: Home" : `Browser: ${tabTitle(tab.shown ?? tab.url)}`),
      icon: site ? Globe : app?.icon ?? Globe,
      color: (site ? osApps[0]?.color : app?.color) ?? "#0f6cbd",
      status: tab.id !== activeId ? "Background" : minimized ? "Minimized" : "Running",
    };
  });

  const apps: OsApp[] = osApps.map((app) => ({
    id: app.name,
    label: app.label,
    icon: app.icon,
    color: app.color,
    running: app.screen === "about:blank"
      ? tabs.some((tab) => !tab.url.startsWith("coconut://"))
      : tabs.some((tab) => tab.url === app.screen),
    badge: app.name === "chat" ? chat.unread : 0,
    open: () => {
      // A minimized window of the same app comes back instead of opening twice.
      if (minimized && activeUrl === app.screen) { setMinimized(false); setStartOpen(false); return; }
      openSite(app.screen);
      if (app.name === "chat") chat.markRead();
    },
  }));

  return (
    <>
      <CocoXPresenceTracker onCount={setOnlineCount} onStatus={setOnlineStatus} />
      <main className={`oxygen-page cocox-os ${browsing ? "is-browsing" : ""}${browserFullscreen ? " os-fullscreen" : ""}${locked ? " os-locked" : ""}`}>
      {welcomed === false && <OsWelcome onDone={() => { setWelcomed(true); setShowWhatsNew(false); }} />}
      {welcomed === true && showWhatsNew && <OsWhatsNew onDone={() => setShowWhatsNew(false)} />}
      {locked && welcomed === true && !showWhatsNew && <OsLockScreen onUnlock={() => setLocked(false)} />}
      <OsDesktop apps={apps} onBackgroundClick={() => setStartOpen(false)} />
      {browsing && !browserFullscreen && activeUrl.startsWith("coconut://") && (
      <OsWindow
        title={osScreenTitles[activeUrl] ?? "CocoX.wtf Browser"}
        icon={osApps.find((app) => app.screen === activeUrl)?.icon ?? Globe}
        hidden={minimized}
        onClose={goHome}
        onMinimize={() => setMinimized(true)}
      >
      {activeUrl === TASKS_SCREEN ? (
        <TaskManager
          tasks={tasks}
          onEnd={closeTab}
          onSwitch={(id) => { setActiveId(id); setMinimized(false); }}
          onlineCount={onlineCount}
        />
      ) : activeUrl === INFO_SCREEN ? (
        <InfoScreen goHome={goHome} />
      ) : tabs.find((tab) => tab.id === activeId)?.url === SETTINGS_SCREEN ? (
        <section className="browser-window" aria-label="CocoX.wtf Settings"><div className="settings-tabbar"><span>⚙ CocoX.wtf Settings</span><button onClick={goHome}>×</button></div><SettingsScreen goHome={goHome} /></section>
      ) : tabs.find((tab) => tab.id === activeId)?.url === ONLINE_SCREEN ? (
        <OnlinePeopleScreen goHome={goHome} count={onlineCount} status={onlineStatus} />
      ) : tabs.find((tab) => tab.id === activeId)?.url === AI_SCREEN ? (
        <AIScreen goHome={goHome} />
      ) : tabs.find((tab) => tab.id === activeId)?.url === CHAT_SCREEN ? (
        <ChatScreen chat={chat} social={social} goHome={goHome} />
      ) : tabs.find((tab) => tab.id === activeId)?.url === MUSIC_SCREEN ? (
        <section className="browser-window" aria-label="CocoX.wtf Music">
          <div className="tab-row">
            <button className="new-tab" type="button" aria-label="Return to home" title="Return to home" onClick={goHome}>
              <Plus size={17} />
            </button>
          </div>
          <div className="games-embedded-page">
            <iframe
              src="/cinify/index.html"
              title="CocoX.wtf Music Player"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
            />
          </div>
        </section>
      ) : tabs.find((tab) => tab.id === activeId)?.url === MOVIES_SCREEN ? (
        <section className="browser-window" aria-label="CocoX.wtf Movies">
          <div className="tab-row">
            <button className="new-tab" type="button" aria-label="Return to home" title="Return to home" onClick={goHome}>
              <Plus size={17} />
            </button>
          </div>
          <div className="games-embedded-page">
            <iframe
              src="https://ww1.hair/streamx/"
              title="CocoX.wtf Movies"
              allow="autoplay; encrypted-media; fullscreen"
              allowFullScreen
            />
          </div>
        </section>
      ) : tabs.find((tab) => tab.id === activeId)?.url === GAMES_SCREEN ? (
        <GamesScreen goHome={goHome} openOmegle={() => openSite(OMEGLE_SCREEN)} openAllGames={() => openSite(ALL_GAMES_SCREEN)} />
      ) : tabs.find((tab) => tab.id === activeId)?.url === ALL_GAMES_SCREEN ? (
        <section className="browser-window" aria-label="All Games">
          <div className="tab-row">
            <button className="new-tab" type="button" aria-label="Return to Games" title="Return to Games" onClick={() => openSite(GAMES_SCREEN)}>
              <Gamepad2 size={17} />
            </button>
            <span className="tab-title">All Games</span>
          </div>
          <div className="games-embedded-page">
            <iframe
              src="https://classroom-6x.io/home/"
              title="All Games"
              allow="autoplay; fullscreen; gamepad"
              allowFullScreen
            />
          </div>
        </section>
      ) : tabs.find((tab) => tab.id === activeId)?.url === OMEGLE_SCREEN ? (
        <section className="browser-window" aria-label="Omegle page">
          <div className="tab-row">
            <button className="new-tab" type="button" aria-label="Return to home" title="Return to home" onClick={goHome}>
              <Plus size={17} />
            </button>
          </div>
          <div className="games-embedded-page">
            <iframe src="https://xn--r8j.icu/storage/omegle.html" title="CocoX.wtf" allow="fullscreen" />
          </div>
        </section>
      ) : null}
      </OsWindow>
      )}
      {browserFullscreen && (
        <BrowserWindow
          key={activeId}
          tabs={tabs}
          activeId={activeId}
          setActiveId={setActiveId}
          openTab={openTab}
          closeTab={closeTab}
          navigate={navigate}
          markShown={markShown}
          goHome={goHome}
        />
      )}
      {startOpen && (
        <OsStartMenu
          apps={apps}
          shortcuts={shortcuts}
          onSearch={(text) => { const url = normalizeAddress(text); if (url) openSite(url); }}
          onOpenSite={openSite}
          onClose={() => setStartOpen(false)}
          onPower={goHome}
        />
      )}
      <OsTaskbar
        apps={apps}
        startOpen={startOpen}
        onToggleStart={() => setStartOpen((open) => !open)}
        onShowDesktop={() => { setStartOpen(false); setMinimized((value) => !value); }}
        desktops={virtualDesktops.map(({ id, name }) => ({ id, name }))}
        activeDesktopId={activeDesktopId}
        onSwitchDesktop={switchDesktop}
        onAddDesktop={addVirtualDesktop}
        onlineCount={onlineCount}
      />
      <ChatNoticeStack
        notices={chat.notices}
        onOpen={() => { openSite(CHAT_SCREEN); chat.markRead(); }}
        onDismiss={chat.dismissNotice}
      />
      <DmNoticeStack social={social} onOpen={(senderId) => { social.requestOpenDm(senderId); openSite(CHAT_SCREEN); }} />
      <CallLayer social={social} />

      {ownerPromptOpen && (
        <div className="cocox-owner-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOwnerPromptOpen(false);
        }}>
          <section className="cocox-owner-panel" role="dialog" aria-modal="true" aria-label="CocoX.wtf owner panel">
            <button className="cocox-owner-close" type="button" onClick={() => setOwnerPromptOpen(false)} aria-label="Close owner panel">×</button>
            {!ownerUnlocked ? (
              <form onSubmit={unlockOwner}>
                <span className="cocox-owner-kicker">COCOX PRIVATE ACCESS</span>
                <h2>Enter Owner Key</h2>
                <p>Owner access is required to manage site-wide video playback.</p>
                <input
                  autoFocus
                  type="password"
                  inputMode="numeric"
                  value={ownerKeyInput}
                  onChange={(event) => setOwnerKeyInput(event.target.value)}
                  placeholder="Owner key"
                  aria-label="Owner key"
                />
                {ownerError && <div className="cocox-owner-error">{ownerError}</div>}
                <button className="cocox-owner-primary" type="submit">Unlock Owner Panel</button>
              </form>
            ) : (
              <div>
                <span className="cocox-owner-kicker">COCOX CONTROL CENTER</span>
                <h2>Owner</h2>
                <p className="cocox-owner-status"><i className={ownerChannelReady ? "online" : ""} />{ownerChannelReady ? "Live broadcast connected" : "Connecting to live broadcast…"}</p>
                <div className="cocox-owner-video-card">
                  <strong>Choose a site-wide video</strong>
                  <span>Select which uploaded video everyone currently connected to CocoX.wtf should see.</span>
                  <div className="cocox-owner-video-options" role="group" aria-label="Choose broadcast video">
                    {([
                      { src: "/owner-video-1.mp4", label: "Video 1" },
                      { src: "/owner-video-2.mp4", label: "Video 2" },
                      { src: "/owner-broadcast.mp4", label: "Video 3" },
                      { src: "/owner-video-4.mp4", label: "Video 4" },
                    ] as const).map((video) => (
                      <label key={video.src} className={selectedOwnerVideo === video.src ? "selected" : ""}>
                        <input type="radio" name="owner-video" value={video.src} checked={selectedOwnerVideo === video.src} onChange={() => setSelectedOwnerVideo(video.src)} />
                        <video className="cocox-owner-video-preview" src={video.src} muted autoPlay loop playsInline preload="metadata" aria-label={`${video.label} preview`} />
                        <span>{video.label}</span>
                      </label>
                    ))}
                  </div>
                  <div className="cocox-owner-actions">
                    <button className="cocox-owner-primary" type="button" disabled={!ownerChannelReady} onClick={() => void sendVideoCommand("play")}>Play Selected for Everyone</button>
                    <button className="cocox-owner-secondary" type="button" disabled={!ownerChannelReady} onClick={() => void sendVideoCommand("stop")}>Stop Broadcast</button>
                  </div>
                </div>
                {ownerError && <div className="cocox-owner-error">{ownerError}</div>}
                <button className="cocox-owner-secondary cocox-owner-lock" type="button" onClick={() => { setOwnerUnlocked(false); setOwnerPromptOpen(false); }}>Lock Owner Panel</button>
              </div>
            )}
          </section>
        </div>
      )}

      {broadcastStartedAt !== null && (
        <div className="cocox-broadcast-overlay" role="dialog" aria-modal="true" aria-label="CocoX.wtf site announcement video">
          <video
            ref={broadcastVideoRef}
            src={broadcastVideoSrc}
            autoPlay
            playsInline
            preload="auto"
            onEnded={() => setBroadcastStartedAt(null)}
          />
          {audioNeedsGesture && (
            <button
              className="cocox-broadcast-audio-start"
              type="button"
              onClick={() => {
                const video = broadcastVideoRef.current;
                if (!video) return;
                video.muted = false;
                video.volume = 1;
                void video.play().then(() => setAudioNeedsGesture(false)).catch(() => setAudioNeedsGesture(true));
              }}
            >Tap once to start video with sound</button>
          )}
          <div className="cocox-broadcast-controls">
            <span>COCOX SITE BROADCAST</span>
            <span>Video ends automatically</span>
          </div>
        </div>
      )}
      </main>
    </>
  );
}