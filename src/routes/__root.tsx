import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CocoX.wtf" },
      { name: "description", content: "CocoX.wtf — your browser home." },
      { name: "theme-color", content: "#ff8a00" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "CocoX.wtf" },
      { property: "og:title", content: "CocoX.wtf" },
      { property: "og:description", content: "CocoX.wtf — your browser home." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap",
      },
      { rel: "icon", href: "/cocox-app-icon-192.png?v=2", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/cocox-app-icon-192.png?v=2" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}


type PolicyName = "Terms of Service" | "Acceptable Use Policy" | "Privacy Policy" | "Copyright Policy";
const policyText: Record<PolicyName, string[]> = {
  "Terms of Service": [
    "By accessing or using CocoX.wtf, you agree to these Terms of Service. If you do not agree, select Decline and do not use the site.",
    "You must be at least 13 years old to use CocoX.wtf. If you are under 18, you must have permission from a parent or legal guardian. You are responsible for using the site lawfully and for activity carried out through your access.",
    "CocoX.wtf is provided on an as-available basis. Features may change, become unavailable, or be removed. We do not guarantee uninterrupted access, compatibility, accuracy, or availability.",
    "You may not misuse the site, interfere with its operation, attempt to access accounts or systems without authorization, or use the site in a way that violates applicable law or another person's rights.",
    "You are responsible for content you submit, upload, or share. Do not submit content that is unlawful, infringing, deceptive, threatening, or harmful.",
    "We may restrict or suspend access when reasonably necessary to protect the site, its users, or its services, or to address violations of these terms.",
    "These terms may be updated from time to time. Continued use after an updated version is presented means you accept the updated terms."
  ],
  "Acceptable Use Policy": [
    "Use CocoX.wtf respectfully and only for lawful purposes. Do not use the site to threaten, harass, bully, impersonate, defraud, or exploit other people.",
    "Do not attempt to disrupt, overload, damage, reverse engineer, bypass access controls on, or gain unauthorized access to CocoX.wtf, its accounts, servers, or connected services.",
    "Do not distribute malware, phishing links, spam, scams, or content intended to compromise another person's device, account, privacy, or security.",
    "Do not post or share content that infringes copyright, trademarks, privacy, or other legal rights. Do not upload private information about another person without a lawful basis and permission where required.",
    "Do not use the site to facilitate illegal activity or to encourage others to engage in dangerous or harmful conduct.",
    "We may investigate reported misuse and limit or suspend access where appropriate. If you see a safety or policy issue, report it through the available site contact or reporting feature."
  ],
  "Privacy Policy": [
    "This policy explains, in general terms, how information may be handled when you use CocoX.wtf. The exact information collected depends on the features you choose to use and the services enabled on the site.",
    "The site may use essential browser storage, including cookies or local storage, to remember settings and your acceptance of this notice. Features such as sign-in, chat, or saved preferences may process information you provide.",
    "Information you submit, such as an account name, messages, or uploaded content, may be processed to provide the feature you requested. The site or its infrastructure providers may also process basic technical information needed to operate, secure, and troubleshoot the service.",
    "We do not ask you to submit sensitive personal information unless a feature clearly requires it. Do not share passwords, payment details, private addresses, or another person's personal information in public areas.",
    "Some features may rely on third-party services. Their handling of information is governed by their own privacy notices and settings.",
    "You can clear site cookies and local storage through your browser settings. Doing so may reset saved preferences and may cause this notice to appear again.",
    "This notice may be updated as the site changes. It is a general site policy and does not replace any additional disclosures shown by a specific feature or third-party provider."
  ],
  "Copyright Policy": [
    "CocoX.wtf and its original design, layout, branding, graphics, text, code, and other original materials are protected by applicable copyright and intellectual property laws.",
    "You may not copy, reproduce, republish, redistribute, mirror, scrape for the purpose of recreating, or commercially exploit the site or its original materials without prior written permission from the applicable rights holder.",
    "You may not create an exact copy, clone, imitation, or substantially similar reproduction of CocoX.wtf, including a copy intended to look or function like the site or to mislead users into believing it is the original.",
    "You may not remove copyright notices, branding, attribution, or other ownership notices. Access to CocoX.wtf does not transfer ownership of any code, design, logo, content, or other intellectual property.",
    "You may link to CocoX.wtf in a normal, non-misleading way. This does not grant permission to copy the site's pages, source code, visual design, branding, or proprietary materials.",
    "If you believe material on CocoX.wtf infringes your copyright, provide a notice identifying the copyrighted work, the material you believe is infringing, your contact information, and a statement that you have a good-faith belief the use is unauthorized. A notice may be sent through the site's available contact channel.",
    "CocoX.wtf may remove or restrict material in response to a credible infringement report and may take appropriate action against repeat infringement."
  ]
};

function ConsentGate() {
  const [accepted, setAccepted] = useState(false);
  const [checking, setChecking] = useState(true);
  const [stage, setStage] = useState<"intro" | "waiting" | "declined">("intro");
  const [seconds, setSeconds] = useState(10);
  const [policy, setPolicy] = useState<PolicyName | null>(null);

  useEffect(() => {
    const saved = document.cookie.split("; ").some((item) => item.startsWith("cocox_terms_accepted=") && item.split("=")[1] === "yes") || window.localStorage.getItem("cocox_terms_accepted") === "yes";
    if (saved) setAccepted(true);
    setChecking(false);
  }, []);

  useEffect(() => {
    if (stage !== "waiting" || seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [stage, seconds]);

  const continueToSite = () => {
    document.cookie = "cocox_terms_accepted=yes; Max-Age=31536000; Path=/; SameSite=Lax";
    window.localStorage.setItem("cocox_terms_accepted", "yes");
    setAccepted(true);
  };
  if (checking || accepted) return null;

  return <div className="cocox-consent-backdrop" role="dialog" aria-modal="true" aria-labelledby="cocox-consent-title">
    <div className="cocox-consent-panel">
      
      {stage === "declined" ? <>
        <p className="cocox-consent-eyebrow">ACCESS NOT GRANTED</p><h1 id="cocox-consent-title">Before you continue</h1>
        <p className="cocox-consent-copy">You declined the site policies, so you cannot continue to CocoX.wtf. You can close this tab or go back and agree if you meet the age and permission requirements.</p>
        <button className="cocox-consent-secondary" onClick={() => { setStage("intro"); setPolicy(null); }}>Go back</button>
      </> : policy ? <>
        <button className="cocox-consent-back" onClick={() => setPolicy(null)}>← Back to agreement</button>
        <p className="cocox-consent-eyebrow">COCOX.WTF POLICIES</p><h1 id="cocox-consent-title">{policy}</h1>
        <div className="cocox-policy-scroll">{policyText[policy].map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      </> : <>
        <h1 id="cocox-consent-title">Before you continue</h1>
        <p className="cocox-consent-copy">By using CocoX.wtf, you agree to the <button className="cocox-policy-link" onClick={() => setPolicy("Terms of Service")}>Terms of Service</button>, <button className="cocox-policy-link" onClick={() => setPolicy("Acceptable Use Policy")}>Acceptable Use Policy</button>, <button className="cocox-policy-link" onClick={() => setPolicy("Privacy Policy")}>Privacy Policy</button> and <button className="cocox-policy-link" onClick={() => setPolicy("Copyright Policy")}>Copyright Policy</button>.</p>
        <p className="cocox-consent-age">You must be 13 or older, and have a parent or guardian's permission if you're under 18.</p>
        <div className="cocox-consent-actions">
          <button className="cocox-consent-secondary" onClick={() => setStage("declined")}>Decline</button>
          {stage === "intro" ? <button className="cocox-consent-primary" onClick={() => { setSeconds(10); setStage("waiting"); }}>I agree</button> : <button className="cocox-consent-primary" disabled={seconds > 0} onClick={continueToSite}>{seconds > 0 ? `Continue in ${seconds}s` : "Continue"}</button>}
        </div>
        
      </>}
    </div>
    <style>{`
      .cocox-consent-backdrop{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(4,4,5,.78);backdrop-filter:blur(13px) saturate(135%);font-family:Arial,Helvetica,sans-serif;color:#f7f7f7}
      .cocox-consent-panel{position:relative;width:min(100%,440px);max-height:min(86vh,680px);overflow:hidden;display:flex;flex-direction:column;padding:27px 28px 25px;border:1px solid rgba(255,151,49,.42);border-radius:19px;background:linear-gradient(135deg,rgba(42,29,18,.78),rgba(18,17,17,.82) 58%,rgba(35,22,12,.78));backdrop-filter:blur(28px) saturate(160%);-webkit-backdrop-filter:blur(28px) saturate(160%);box-shadow:0 24px 80px rgba(0,0,0,.58),inset 0 1px 0 rgba(255,255,255,.13),0 0 38px rgba(255,126,24,.13)}
      .cocox-consent-panel:before{content:"";position:absolute;inset:0 0 auto;height:1px;background:linear-gradient(90deg,transparent,rgba(255,190,120,.8),transparent);pointer-events:none}
      .cocox-consent-panel h1{margin:0 0 11px;font-size:21px;line-height:1.25;font-weight:750;letter-spacing:-.45px;color:#fff}
      .cocox-consent-copy,.cocox-consent-age{font-size:14px;line-height:1.55;color:rgba(255,255,255,.66);margin:0 0 12px}
      .cocox-consent-age{margin-top:1px;margin-bottom:17px;color:rgba(255,255,255,.68)}
      .cocox-policy-link{display:inline;padding:0;border:0;background:none;color:#ffad61;text-decoration:underline;text-decoration-color:rgba(255,160,75,.75);text-underline-offset:2px;font:inherit;cursor:pointer}
      .cocox-policy-link:hover{color:#ffd0a1}
      .cocox-consent-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:1px}
      .cocox-consent-actions button,.cocox-consent-secondary,.cocox-consent-primary{min-height:41px;padding:0 19px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;transition:transform .16s ease,filter .16s ease,opacity .16s ease}
      .cocox-consent-actions button:hover{transform:translateY(-1px);filter:brightness(1.08)}
      .cocox-consent-secondary{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.075);color:#f0ece8;box-shadow:inset 0 1px 0 rgba(255,255,255,.07)}
      .cocox-consent-primary{border:1px solid rgba(255,190,125,.8);background:linear-gradient(135deg,rgba(255,160,65,.98),rgba(255,112,20,.94));color:#211309;box-shadow:0 5px 18px rgba(255,119,22,.22),inset 0 1px 0 rgba(255,255,255,.4)}
      .cocox-consent-primary:disabled{cursor:not-allowed;opacity:.48;transform:none;filter:grayscale(.25)}
      .cocox-consent-back{align-self:flex-start;margin:0 0 17px;padding:5px 0;border:0;background:none;color:#ffad61;font-size:13px;font-weight:700;cursor:pointer}
      .cocox-policy-scroll{overflow:auto;padding:2px 8px 2px 0}
      .cocox-policy-scroll p{margin:0 0 12px;color:rgba(255,255,255,.76);font-size:13px;line-height:1.65}
      @media(max-width:520px){.cocox-consent-backdrop{padding:15px}.cocox-consent-panel{padding:23px 21px 21px;border-radius:16px}.cocox-consent-panel h1{font-size:20px}.cocox-consent-actions{gap:8px}.cocox-consent-actions button{min-height:40px;padding:0 17px}}
    `}</style>
  </div>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      // On US keyboards, Shift+3 produces #. Also support layouts that emit # directly.
      if (event.shiftKey && (event.key === "#" || event.code === "Digit3")) {
        event.preventDefault();
        window.location.assign("/");
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <ConsentGate />
    </QueryClientProvider>
  );
}
