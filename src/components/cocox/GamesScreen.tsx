import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Search } from "lucide-react";

// Each game opens in the publisher's own game-only frame (no site around it).
const GAME_FRAME_BASE = "https://games.crazygames.com/en_US";

export const cocoxGames: ReadonlyArray<{ name: string; slug: string }> = [
  { name: "Smash Karts", slug: "smash-karts" },
  { name: "Shell Shockers", slug: "shellshockersio" },
  { name: "1v1.LOL", slug: "1v1-lol" },
  { name: "Bullet Force", slug: "bullet-force-multiplayer" },
  { name: "Kirka.io", slug: "kirka-io" },
  { name: "Voxiom.io", slug: "voxiom-io" },
  { name: "Time Shooter 2", slug: "time-shooter-2" },
  { name: "Time Shooter 3: SWAT", slug: "time-shooter-3-swat" },
  { name: "Funny Shooter 2", slug: "funny-shooter-2" },
  { name: "Rocket Bot Royale", slug: "rocket-bot-royale" },
  { name: "ZombsRoyale.io", slug: "zombsroyaleio" },
  { name: "Drift Hunters", slug: "drift-hunters" },
  { name: "Madalin Stunt Cars 2", slug: "madalin-stunt-cars-2" },
  { name: "Burnout Drift", slug: "burnout-drift" },
  { name: "Highway Racer", slug: "highway-racer" },
  { name: "Night City Racing", slug: "night-city-racing" },
  { name: "Super Star Car", slug: "super-star-car" },
  { name: "PolyTrack", slug: "polytrack" },
  { name: "MX Offroad Master", slug: "mx-offroad-master" },
  { name: "Sky Riders", slug: "sky-riders-buk" },
  { name: "Moto X3M", slug: "moto-x3m" },
  { name: "Moto X3M Pool Party", slug: "moto-x3m-pool-party" },
  { name: "Eggy Car", slug: "eggy-car" },
  { name: "Crazy Flips 3D", slug: "crazy-flips-3d" },
  { name: "Crazy Roll 3D", slug: "crazy-roll-3d" },
  { name: "Helix Jump", slug: "helix-jump" },
  { name: "Geometry Dash Online", slug: "geometry-dash-online" },
  { name: "Space Waves", slug: "space-waves" },
  { name: "Count Masters", slug: "count-masters-stickman-games" },
  { name: "Ragdoll Archers", slug: "ragdoll-archers" },
  { name: "Getaway Shootout", slug: "getaway-shootout" },
  { name: "Rooftop Snipers", slug: "rooftop-snipers" },
  { name: "House of Hazards", slug: "house-of-hazards" },
  { name: "Tube Jumpers", slug: "tube-jumpers" },
  { name: "Basket Random", slug: "basket-random" },
  { name: "Basketball Stars", slug: "basketball-stars-2019" },
  { name: "Basketball Legends 2020", slug: "basketball-legends-2020" },
  { name: "Run 3", slug: "run-3" },
  { name: "Snow Rider 3D", slug: "snow-rider-3d" },
  { name: "Only Up 3D Parkour", slug: "only-up-3d-parkour-go-ascend" },
  { name: "Table Tennis World Tour", slug: "table-tennis-world-tour" },
  { name: "Pool Club", slug: "pool-club" },
  { name: "Soccer Random", slug: "soccer-random" },
  { name: "Boxing Random", slug: "boxing-random" },
  { name: "Volley Random", slug: "volley-random" },
  { name: "Penalty Shooters 2", slug: "penalty-shooters-2" },
  { name: "8 Ball Billiards Classic", slug: "8-ball-billiards-classic" },
  { name: "Bloxd Hop", slug: "bloxdhop-io" },
  { name: "Paper.io 2", slug: "paper-io-2" },
  { name: "Agar.io", slug: "agario" },
  { name: "Holey.io", slug: "holey-io-battle-royale" },
  { name: "Worms Zone", slug: "worms-zone" },
  { name: "EvoWars.io", slug: "evowarsio" },
  { name: "Cubes 2048.io", slug: "cubes-2048-io" },
  { name: "Skribbl.io", slug: "skribblio" },
  { name: "Squid Game Online", slug: "squid-game-online" },
  { name: "2048", slug: "2048" },
  { name: "Uno Online", slug: "uno-online" },
  { name: "Ludo Hero", slug: "ludo-hero" },
  { name: "Master Chess", slug: "master-chess" },
  { name: "Mahjongg Solitaire", slug: "mahjongg-solitaire" },
  { name: "Tiny Fishing", slug: "tiny-fishing" },
  { name: "Idle Breakout", slug: "idle-breakout" },
  { name: "Capybara Clicker", slug: "capybara-clicker" },
  { name: "Planet Clicker", slug: "planet-clicker" },
  { name: "Mergest Kingdom", slug: "mergest-kingdom" },
];

export function gameFrameUrl(slug: string): string {
  return `${GAME_FRAME_BASE}/${slug}/index.html`;
}

export function GamesScreen({
  goHome,
  openOmegle,
  openAllGames,
}: {
  goHome: () => void;
  openOmegle: () => void;
  openAllGames: () => void;
}) {
  const [playing, setPlaying] = useState<{ name: string; slug: string } | null>(null);
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? cocoxGames.filter((game) => game.name.toLowerCase().includes(q)) : cocoxGames;
  }, [query]);

  if (playing) {
    return (
      <section className="browser-window" aria-label={playing.name}>
        <div className="tab-row">
          <button className="new-tab" type="button" aria-label="Back to games" title="Back to games" onClick={() => setPlaying(null)}>
            <ArrowLeft size={17} />
          </button>
          <span className="tab-title">{playing.name}</span>
        </div>
        <div className="games-embedded-page">
          <iframe src={gameFrameUrl(playing.slug)} title={playing.name} allow="autoplay; fullscreen; gamepad; pointer-lock" allowFullScreen />
        </div>
      </section>
    );
  }

  return (
    <section className="browser-window" aria-label="Games screen">
      <div className="tab-row">
        <button className="new-tab" type="button" aria-label="Return to home" title="Return to home" onClick={goHome}>
          <Plus size={17} />
        </button>
      </div>
      <div className="games-library">
        <div className="games-library-head">
          <h1>Games</h1>
          <label className="games-search">
            <Search size={15} />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games" aria-label="Search games" />
          </label>
          <button className="games-launch-button" type="button" onClick={openOmegle}>Omegle</button>
          <button className="games-launch-button" type="button" onClick={openAllGames}>All Games</button>
        </div>
        <div className="games-grid">
          {shown.map((game) => (
            <button key={game.slug} className="game-tile" type="button" onClick={() => setPlaying(game)}>
              <span className="game-tile-mark" aria-hidden="true">{game.name.charAt(0)}</span>
              <span className="game-tile-name">{game.name}</span>
            </button>
          ))}
          {shown.length === 0 ? <p className="games-empty">No games match that search.</p> : null}
        </div>
      </div>
    </section>
  );
}
