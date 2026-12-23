import { useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { OS_NAME, OS_WALLPAPER } from "./os";
import { ensureChatUserId, supabase } from "@/lib/supabase";

// Set once the visitor has finished the first-visit questions on this device.
export const WELCOME_DONE_KEY = "coconut-water-welcome-done";
export const WELCOME_ANSWER_KEY = "coconut-water-welcome-from";
export const WHATS_NEW_VERSION = "coconut-water-whats-new-2026-12-22-cinify-music-movies";
export const SITE_MAKER = "Josh.G";

/** The "who gave you the website" answer must contain something other than spaces. */
export function cleanWelcomeAnswer(answer: string): string | null {
  const cleaned = answer.trim().replace(/\s+/g, " ").slice(0, 60);
  return cleaned ? cleaned : null;
}

export function welcomeIsDone(): boolean {
  try { return localStorage.getItem(WELCOME_DONE_KEY) === "1"; } catch { return false; }
}

export function whatsNewIsDone(): boolean {
  try { return localStorage.getItem(WHATS_NEW_VERSION) === "1"; } catch { return false; }
}

type Change = { kind: "Added" | "Changed" | "Replaced"; text: string };

// Shown after the questions. Update this list when a new version ships.
export const whatsNew: ReadonlyArray<Change> = [
  { kind: "Replaced", text: "The name CocoX OS / CocoX.wtf is now Coconut Water OS." },
  { kind: "Added", text: "800 more games — 1,058 in total, each with its picture." },
  { kind: "Added", text: "Task Manager app to see and close what is open." },
  { kind: "Added", text: "Lock screen: press Enter or swipe up to go in." },
  { kind: "Changed", text: "The Browser keeps the Windows bar at the bottom." },
  { kind: "Changed", text: "Windows open, minimize and close more smoothly." },
  { kind: "Changed", text: "Fixed Music and Movies." },
  { kind: "Changed", text: "Calls and face calls retry on their own when the connection drops." },
];

export function OsWelcome({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<"ask" | "maker" | "news">("ask");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  async function submitAnswer(event: FormEvent) {
    event.preventDefault();
    const cleaned = cleanWelcomeAnswer(answer);
    if (!cleaned) { setError("This can't be blank. Type who gave you the website."); return; }
    try { localStorage.setItem(WELCOME_ANSWER_KEY, cleaned); } catch { /* private mode: still continue */ }
    // Save the answer to the shared community credits list when Supabase is configured.
    if (supabase) {
      try {
        const userId = await ensureChatUserId();
        if (userId) {
          const { error: saveError } = await supabase.from("website_referral_credits").upsert(
            { user_id: userId, name: cleaned },
            { onConflict: "user_id" },
          );
          if (saveError) console.warn("Could not save website credit:", saveError.message);
        }
      } catch (saveError) {
        console.warn("Could not connect to the shared website credits list:", saveError);
      }
    }
    setStep("maker");
  }

  function finish() {
    try {
      localStorage.setItem(WELCOME_DONE_KEY, "1");
      localStorage.setItem(WHATS_NEW_VERSION, "1");
    } catch { /* private mode: asked again next time */ }
    onDone();
  }

  return (
    <section className="os-welcome" style={{ backgroundImage: `url(${OS_WALLPAPER})` }} aria-label="Welcome">
      <div className="os-welcome-shade" />
      <div className="os-welcome-card" key={step}>
        <p className="os-welcome-brand">{OS_NAME}</p>
        {step === "ask" && (
          <form onSubmit={submitAnswer} noValidate>
            <h1 id="os-welcome-q">Who gave you the website?</h1>
            <input
              autoFocus
              type="text"
              value={answer}
              maxLength={60}
              aria-labelledby="os-welcome-q"
              aria-invalid={error ? true : undefined}
              placeholder="Type a name"
              onChange={(event) => { setAnswer(event.target.value); if (error) setError(""); }}
            />
            {error ? <p className="os-welcome-error" role="alert">{error}</p> : null}
            <button type="submit" className="os-welcome-next">Next <ArrowRight size={16} /></button>
          </form>
        )}
        {step === "maker" && (
          <div>
            <h1>{SITE_MAKER} Made This Site</h1>
            <button type="button" autoFocus className="os-welcome-next" onClick={() => setStep("news")}>Next <ArrowRight size={16} /></button>
          </div>
        )}
        {step === "news" && (
          <div>
            <h1>What's new</h1>
            <ul className="os-welcome-news">
              {whatsNew.map((change) => (
                <li key={change.text}>
                  <span className={`os-welcome-tag ${change.kind.toLowerCase()}`}>{change.kind}</span>
                  <span>{change.text}</span>
                </li>
              ))}
            </ul>
            <button type="button" autoFocus className="os-welcome-next" onClick={finish}>Continue <Check size={16} /></button>
          </div>
        )}
      </div>
    </section>
  );
}


/** Release notes shown to returning visitors without repeating the referral question. */
export function OsWhatsNew({ onDone }: { onDone: () => void }) {
  function finish() {
    try { localStorage.setItem(WHATS_NEW_VERSION, "1"); } catch { /* private mode */ }
    onDone();
  }

  return (
    <section className="os-welcome" style={{ backgroundImage: `url(${OS_WALLPAPER})` }} aria-label="What's new">
      <div className="os-welcome-shade" />
      <div className="os-welcome-card">
        <p className="os-welcome-brand">{OS_NAME}</p>
        <h1>What's new</h1>
        <ul className="os-welcome-news">
          {whatsNew.map((change) => (
            <li key={change.text}>
              <span className={`os-welcome-tag ${change.kind.toLowerCase()}`}>{change.kind}</span>
              <span>{change.text}</span>
            </li>
          ))}
        </ul>
        <button type="button" autoFocus className="os-welcome-next" onClick={finish}>Continue <Check size={16} /></button>
      </div>
    </section>
  );
}
