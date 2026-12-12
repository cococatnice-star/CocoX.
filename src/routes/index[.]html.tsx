import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CocoXApp } from "@/components/cocox/CocoXApp";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function AppEntry() {
  const [isAppWindow, setIsAppWindow] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    setIsAppWindow(standalone);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/cocox-pwa-sw.js", { scope: "/" }).catch((error) => {
        console.warn("Coconut Water app worker registration failed", error);
      });
    }

    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onInstallPrompt);
  }, []);

  const installApp = async () => {
    if (!installPrompt) return;
    setInstalling(true);
    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } finally {
      setInstalling(false);
    }
  };

  if (isAppWindow) return <CocoXApp />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#09090b] px-5 text-white">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center shadow-2xl">
        <img src="/cocox-app-icon-512.png" alt="Coconut Water app icon" className="mx-auto mb-5 h-28 w-28 rounded-3xl object-cover shadow-lg" />
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.28em] text-orange-400">Coconut Water</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Please Open From App</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">
          Open Coconut Water from your Chromebook app launcher. If you haven’t installed it yet, install Coconut Water first, then launch it from the app icon.
        </p>
        {installPrompt ? (
          <button onClick={installApp} disabled={installing} className="mt-7 w-full rounded-xl bg-orange-500 px-5 py-3 font-bold text-black transition hover:bg-orange-400 disabled:opacity-60">
            {installing ? "Installing…" : "Install Coconut Water App"}
          </button>
        ) : (
          <div className="mt-7 rounded-xl bg-white/[0.06] px-4 py-3 text-left text-sm text-zinc-300">
            <p className="font-semibold text-white">Install on Chromebook</p>
            <p className="mt-1">In Chrome, open the ⋮ menu and choose <b>Install page as app</b> or <b>Install Coconut Water</b>. Then open Coconut Water from the launcher.</p>
          </div>
        )}
        <p className="mt-5 text-xs text-zinc-600">This page is the browser check. The installed app opens Coconut Water in its own window.</p>
      </section>
    </main>
  );
}

export const Route = createFileRoute("/index.html")({
  head: () => ({
    meta: [
      { title: "Coconut Water OS" },
      { name: "description", content: "Open Coconut Water: browse, play, watch, and chat or call your friends." },
      { property: "og:title", content: "Coconut Water OS" },
      { property: "og:description", content: "Open Coconut Water: browse, play, watch, and chat or call your friends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AppEntry,
});
