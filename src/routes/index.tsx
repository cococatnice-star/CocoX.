import { createFileRoute } from "@tanstack/react-router";

function SiteLanding() {
  return (
    <iframe
      title="Coconut Water site landing page"
      src="/cocox-landing.html"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", border: 0 }}
    />
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Coconut Water — your browser home" },
      { name: "description", content: "Coconut Water brings browsing, games, music, movies, chat with friends and AI tools together in one place." },
      { property: "og:title", content: "Coconut Water — your browser home" },
      { property: "og:description", content: "Browsing, games, music, movies, chat with friends and AI tools in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SiteLanding,
});
