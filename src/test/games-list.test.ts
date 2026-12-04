import { describe, expect, it } from "vitest";
import { cocoxGames, gameFrameUrl } from "@/components/cocox/GamesScreen";

describe("games list", () => {
  it("offers at least 45 games, each listed once", () => {
    expect(cocoxGames.length).toBeGreaterThanOrEqual(45);
    expect(new Set(cocoxGames.map((game) => game.slug)).size).toBe(cocoxGames.length);
  });

  it("opens a game in its game-only frame", () => {
    expect(gameFrameUrl("smash-karts")).toBe("https://games.crazygames.com/en_US/smash-karts/index.html");
  });
});
