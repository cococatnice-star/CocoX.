import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Search } from "lucide-react";
import { moreCocoxGames } from "./games-more";

// Each game opens in the publisher's own game-only frame (no site around it).
const GAME_FRAME_BASE = "https://games.crazygames.com/en_US";

export type CocoXGame = { name: string; slug: string; cover: string };

// cover: the publisher's own picture for the game, loaded from its image host.
const firstCocoxGames: ReadonlyArray<CocoXGame> = [
  { name: "Smash Karts", slug: "smash-karts", cover: "smash-karts_16x9/20261106171644/smash-karts_16x9-cover.png" },
  { name: "Shell Shockers", slug: "shellshockersio", cover: "shellshockersio_16x9/20261109184759/shellshockersio_16x9-cover.png" },
  { name: "Bullet Force", slug: "bullet-force-multiplayer", cover: "bullet-force-multiplayer_16x9/20261007125152/bullet-force-multiplayer_16x9-cover.png" },
  { name: "Kirka.io", slug: "kirka-io", cover: "kirka-io_16x9/20260116015838/kirka-io_16x9-cover" },
  { name: "Voxiom.io", slug: "voxiom-io", cover: "games/voxiom-io/cover_16x9-1714408559317.png" },
  { name: "Time Shooter 2", slug: "time-shooter-2", cover: "time-shooter-2_16x9/20241113040556/time-shooter-2_16x9-cover" },
  { name: "Time Shooter 3: SWAT", slug: "time-shooter-3-swat", cover: "time-shooter-3-swat_16x9/20241113103402/time-shooter-3-swat_16x9-cover" },
  { name: "Funny Shooter 2", slug: "funny-shooter-2", cover: "funny-shooter-2_16x9/20241113090815/funny-shooter-2_16x9-cover" },
  { name: "Rocket Bot Royale", slug: "rocket-bot-royale", cover: "games/rocket-bot-royale/cover_16x9-1732723484943.png" },
  { name: "Drift Hunters", slug: "drift-hunters", cover: "games/drift-hunters/cover-1656950639575.png" },
  { name: "Madalin Stunt Cars 2", slug: "madalin-stunt-cars-2", cover: "games/madalin-stunt-cars-2/cover_16x9-1695113654654.png" },
  { name: "Burnout Drift", slug: "burnout-drift", cover: "burnoutdrift.png" },
  { name: "Highway Racer", slug: "highway-racer", cover: "games/highway-racer/cover-1655194175251.png" },
  { name: "Night City Racing", slug: "night-city-racing", cover: "night-city-racing_16x9/20261109101151/night-city-racing_16x9-cover.jpg" },
  { name: "Super Star Car", slug: "super-star-car", cover: "super-star-car_16x9/20260318150415/super-star-car_16x9-cover" },
  { name: "PolyTrack", slug: "polytrack", cover: "polytrack_16x9/20260310095956/polytrack_16x9-cover" },
  { name: "MX Offroad Master", slug: "mx-offroad-master", cover: "mx-offroad-master_16x9/20261109101215/mx-offroad-master_16x9-cover.jpg" },
  { name: "Sky Riders", slug: "sky-riders-buk", cover: "sky-riders-buk_16x9/20240206045724/sky-riders-buk_16x9-cover" },
  { name: "Moto X3M", slug: "moto-x3m", cover: "games/moto-x3m/cover_16x9-1700625476572.png" },
  { name: "Moto X3M Pool Party", slug: "moto-x3m-pool-party", cover: "moto-x3m-pool-party_16x9/20241128073648/moto-x3m-pool-party_16x9-cover" },
  { name: "Eggy Car", slug: "eggy-car", cover: "eggy-car/20230720050147/eggy-car-cover" },
  { name: "Crazy Flips 3D", slug: "crazy-flips-3d", cover: "crazy-flips-3d_16x9/20251020061837/crazy-flips-3d_16x9-cover" },
  { name: "Crazy Roll 3D", slug: "crazy-roll-3d", cover: "games/crazy-roll-3d/cover_16x9-1709124312204.png" },
  { name: "Helix Jump", slug: "helix-jump", cover: "games/helix-jump/cover_16x9-1733222901873.png" },
  { name: "Geometry Dash Online", slug: "geometry-dash-online", cover: "games/geometry-dash-online/cover_16x9-1732744370399.png" },
  { name: "Space Waves", slug: "space-waves", cover: "space-waves_16x9/20260805094726/space-waves_16x9-cover" },
  { name: "Count Masters", slug: "count-masters-stickman-games", cover: "count-masters-stickman-games_16x9/20260318145715/count-masters-stickman-games_16x9-cover" },
  { name: "Ragdoll Archers", slug: "ragdoll-archers", cover: "ragdoll-archers_16x9/20250926080758/ragdoll-archers_16x9-cover" },
  { name: "Getaway Shootout", slug: "getaway-shootout", cover: "getaway-shootout_16x9/20241230044730/getaway-shootout_16x9-cover" },
  { name: "Rooftop Snipers", slug: "rooftop-snipers", cover: "rooftop-snipers_16x9/20250108040440/rooftop-snipers_16x9-cover" },
  { name: "House of Hazards", slug: "house-of-hazards", cover: "house-of-hazards_16x9/20250108101728/house-of-hazards_16x9-cover" },
  { name: "Tube Jumpers", slug: "tube-jumpers", cover: "games/tube-jumpers/cover-1585549888767.png" },
  { name: "Basket Random", slug: "basket-random", cover: "basket-random_16x9/20240617090207/basket-random_16x9-cover" },
  { name: "Basketball Stars", slug: "basketball-stars-2019", cover: "games/basketball-stars-2019/cover-1583231506155.png" },
  { name: "Basketball Legends 2020", slug: "basketball-legends-2020", cover: "basketball-legends-2020_16x9/20231122050621/basketball-legends-2020_16x9-cover" },
  { name: "Snow Rider 3D", slug: "snow-rider-3d", cover: "snow-rider-3d_16x9/20260120063434/snow-rider-3d_16x9-cover" },
  { name: "Only Up 3D Parkour", slug: "only-up-3d-parkour-go-ascend", cover: "only-up-3d-parkour-go-ascend_16x9/20260217034424/only-up-3d-parkour-go-ascend_16x9-cover" },
  { name: "Table Tennis World Tour", slug: "table-tennis-world-tour", cover: "table-tennis-world-tour_16x9/20230908041108/table-tennis-world-tour_16x9-cover" },
  { name: "Pool Club", slug: "pool-club", cover: "games/pool-club/cover-1624014574246.png" },
  { name: "Soccer Random", slug: "soccer-random", cover: "games/soccer-random/cover_16x9-1732744645362.png" },
  { name: "Boxing Random", slug: "boxing-random", cover: "games/boxing-random/cover-1622139160089.jpeg" },
  { name: "Volley Random", slug: "volley-random", cover: "volley-random/20230131173658/volley-random-cover" },
  { name: "Penalty Shooters 2", slug: "penalty-shooters-2", cover: "penalty-shooters-2_16x9/20261016023506/penalty-shooters-2_16x9-cover.png" },
  { name: "8 Ball Billiards Classic", slug: "8-ball-billiards-classic", cover: "8-ball-billiards-classic_16x9/20231108025958/8-ball-billiards-classic_16x9-cover" },
  { name: "Bloxd Hop", slug: "bloxdhop-io", cover: "bloxdhop-io_16x9/20261027023447/bloxdhop-io_16x9-cover.png" },
  { name: "Paper.io 2", slug: "paper-io-2", cover: "paper-io-2_16x9/20250214024143/paper-io-2_16x9-cover" },
  { name: "Agar.io", slug: "agario", cover: "agario/20230719092731/agario-cover" },
  { name: "Holey.io", slug: "holey-io-battle-royale", cover: "holey-io-battle-royale_16x9/20260220104426/holey-io-battle-royale_16x9-cover" },
  { name: "Worms Zone", slug: "worms-zone", cover: "worms-zone_16x9/20241128100948/worms-zone_16x9-cover" },
  { name: "EvoWars.io", slug: "evowarsio", cover: "evowarsio_16x9/20251003061326/evowarsio_16x9-cover" },
  { name: "Cubes 2048.io", slug: "cubes-2048-io", cover: "games/cubes-2048-io/cover_16x9-1693298929425.png" },
  { name: "Skribbl.io", slug: "skribblio", cover: "skribblio.png" },
  { name: "Squid Game Online", slug: "squid-game-online", cover: "squid-game-online_16x9/20250403161318/squid-game-online_16x9-cover" },
  { name: "2048", slug: "2048", cover: "games/2048/cover_16x9-1707828856995.png" },
  { name: "Uno Online", slug: "uno-online", cover: "games/uno-online/cover-1679068977831.png" },
  { name: "Ludo Hero", slug: "ludo-hero", cover: "games/ludo-hero/cover-1586285558737.jpg" },
  { name: "Master Chess", slug: "master-chess", cover: "games/master-chess/cover-1624894080822.png" },
  { name: "Mahjongg Solitaire", slug: "mahjongg-solitaire", cover: "games/mahjongg-solitaire/cover_16x9-1707829450935.png" },
  { name: "Tiny Fishing", slug: "tiny-fishing", cover: "games/tiny-fishing/cover_16x9-1707829871473.png" },
  { name: "Idle Breakout", slug: "idle-breakout", cover: "games/idle-breakout/thumb-1553071737898.png" },
  { name: "Capybara Clicker", slug: "capybara-clicker", cover: "games/capybara-clicker/cover-1678290947532.png" },
  { name: "Planet Clicker", slug: "planet-clicker", cover: "games/planet-clicker/cover_16x9-1746160591691.png" },
  { name: "Mergest Kingdom", slug: "mergest-kingdom", cover: "mergest-kingdom_16x9/20251124121228/mergest-kingdom_16x9-cover" },
  { name: "Racing Limits", slug: "racing-limits", cover: "racing-limits_16x9/20250711091800/racing-limits_16x9-cover" },
  { name: "Traffic Rider", slug: "traffic-rider-vvq", cover: "traffic-rider-vvq_16x9/20250526021507/traffic-rider-vvq_16x9-cover" },
  { name: "Bridge Race", slug: "bridge-race", cover: "bridge-race_16x9/20241227062023/bridge-race_16x9-cover" },
  { name: "Mr. Racer - Car Racing", slug: "mr-racer---car-racing", cover: "mr-racer---car-racing_16x9/20250829075007/mr-racer---car-racing_16x9-cover" },
  { name: "Pixel Warfare", slug: "pixel-warfare", cover: "pixel-warfare_16x9/20250506070147/pixel-warfare_16x9-cover" },
  { name: "Snake.io", slug: "snake-io", cover: "snake-io_16x9/20260302021932/snake-io_16x9-cover" },
  { name: "Mini Golf Club", slug: "mini-golf-club", cover: "mini-golf-club_16x9/20260609101725/mini-golf-club_16x9-cover" },
  { name: "Wrestle Bros", slug: "wrestle-bros", cover: "wrestle-bros_16x9/20250320082313/wrestle-bros_16x9-cover" },
  { name: "Ninja Hands", slug: "ninja-hands", cover: "ninja-hands/20220609113103/ninja-hands-cover" },
  { name: "Papa's Freezeria", slug: "papas-freezeria", cover: "games/papas-freezeria/cover-1673879293069.png" },
  { name: "Draw Climber", slug: "draw-climber", cover: "draw-climber_16x9/20250327042947/draw-climber_16x9-cover" },
  { name: "Drunken Duel 2", slug: "drunken-duel-2", cover: "drunken-duel-2/20230221103853/drunken-duel-2-cover" },
  { name: "Papa's Pizzeria", slug: "papas-pizzeria", cover: "games/papas-pizzeria/cover-1628776612329.png" },
  { name: "Archery World Tour", slug: "archery-world-tour", cover: "archery-world-tour/20230727042624/archery-world-tour-cover" },
  { name: "Papa's Burgeria", slug: "papa-s-burgeria", cover: "games/papa-s-burgeria/cover-1629987418058.png" },
  { name: "Babel Tower", slug: "babel-tower", cover: "babel-tower_16x9/20241216072840/babel-tower_16x9-cover" },
  { name: "English Checkers Free", slug: "checkers-free", cover: "checkers-free_16x9/20261130014828/checkers-free_16x9-cover.jpg" },
  { name: "Gold Digger FRVR", slug: "gold-digger-frvr", cover: "gold-digger-frvr_16x9/20250519082511/gold-digger-frvr_16x9-cover" },
  { name: "Kingdom Rush", slug: "kingdom-rush", cover: "games/kingdom-rush/cover-1687954641924.png" },
  { name: "Real Cars in City", slug: "real-cars-in-city", cover: "real-cars-in-city_16x9/20240812065527/real-cars-in-city_16x9-cover" },
  { name: "Bloons Tower Defense", slug: "bloons-tower-defense", cover: "games/bloons-tower-defense/cover-1616498907107.jpg" },
  { name: "Trial Bike Epic Stunts", slug: "trial-bike-epic-stunts", cover: "trial-bike-epic-stunts_16x9/20241115025830/trial-bike-epic-stunts_16x9-cover" },
  { name: "Doge Miner", slug: "doge-miner", cover: "games/doge-miner/cover-1593443166599.png" },
  { name: "Big Tower Tiny Square", slug: "big-tower-tiny-square", cover: "big-tower-tiny-square/20210326104458/big-tower-tiny-square-cover" },
  { name: "Color Tunnel", slug: "color-tunnel", cover: "tunnelrushb.png" },
  { name: "Rally Point 4", slug: "rally-point-4", cover: "rally-point-4/20211129084802/rally-point-4-cover" },
  { name: "10x10", slug: "10x10", cover: "games/10x10/cover_16x9-1707828778641.png" },
  { name: "Idle Ants", slug: "idle-ants", cover: "idleants.png" },
  { name: "Idle Miner", slug: "idle-miner", cover: "idle-miner/20211023070302/idle-miner-cover" },
  { name: "BuildNow GG", slug: "buildnow-gg", cover: "buildnow-gg_16x9/20251229084241/buildnow-gg_16x9-cover" },
  { name: "Rally Racer Dirt", slug: "rally-racer-dirt", cover: "rally-racer-dirt_16x9/20260220034629/rally-racer-dirt_16x9-cover" },
  { name: "Slice Master", slug: "slice-master", cover: "slice-master_16x9/20240731033229/slice-master_16x9-cover" },
  { name: "Miniblox", slug: "miniblox", cover: "miniblox_16x9/20261203123600/miniblox_16x9-cover.jpg" },
  { name: "Fortzone Battle Royale", slug: "fortzone-battle-royale-xkd", cover: "fortzone-battle-royale-xkd_16x9/20261202060258/fortzone-battle-royale-xkd_16x9-cover.png" },
  { name: "SkillWarz", slug: "skillwarz", cover: "skillwarz_16x9/20260318145302/skillwarz_16x9-cover" },
  { name: "Fragen", slug: "fragen", cover: "fragen_16x9/20251022094210/fragen_16x9-cover" },
  { name: "WorldGuessr Free GeoGuessr", slug: "worldguessr", cover: "worldguessr_16x9/20241018082520/worldguessr_16x9-cover" },
  { name: "Super Bike The Champion", slug: "super-bike-the-champion", cover: "super-bike-the-champion_16x9/20260220044443/super-bike-the-champion_16x9-cover" },
  { name: "Sandbox City", slug: "sandbox-city---cars-zombies-ragdolls", cover: "sandbox-city---cars-zombies-ragdolls_16x9/20250909075759/sandbox-city---cars-zombies-ragdolls_16x9-cover" },
  { name: "Golf Orbit", slug: "golf-orbit", cover: "golf-orbit_16x9/20240620070701/golf-orbit_16x9-cover" },
  { name: "Words of Wonders", slug: "words-of-wonders", cover: "words-of-wonders_16x9/20231019163757/words-of-wonders_16x9-cover" },
  { name: "Stone Grass: Mowing Simulator", slug: "stone-grass-mowing-simulator", cover: "stone-grass-mowing-simulator_16x9/20260318150935/stone-grass-mowing-simulator_16x9-cover" },
  { name: "Kour.io", slug: "kour-io", cover: "kour-io_16x9/20241107024955/kour-io_16x9-cover" },
  { name: "Crazy Motorcycle", slug: "crazy-motorcycle", cover: "crazy-motorcycle_16x9/20250711063030/crazy-motorcycle_16x9-cover" },
  { name: "Doodle Road", slug: "doodle-road", cover: "doodle-road_16x9/20240912101139/doodle-road_16x9-cover" },
  { name: "Tap-Tap Shots", slug: "tap-tap-shots", cover: "games/tap-tap-shots/cover-1655202548222.png" },
  { name: "Puppet Fighter 2 Player", slug: "puppet-fighter-2-player", cover: "puppet-fighter-2-player/20221123094627/puppet-fighter-2-player-cover" },
  { name: "BodyCamera Shooter", slug: "bodycamera-shooter", cover: "bodycamera-shooter_16x9/20260702042958/bodycamera-shooter_16x9-cover" },
  { name: "Ships 3D", slug: "ships-3d", cover: "games/ships-3d/cover-1656950535291.png" },
  { name: "Obby World: Squid Escape", slug: "obby-world-squid-escape", cover: "obby-world-squid-escape_16x9/20261201075903/obby-world-squid-escape_16x9-cover.png" },
  { name: "Piece of Cake: Merge and Bake", slug: "piece-of-cake-merge-and-bake", cover: "piece-of-cake-merge-and-bake_16x9/20260812042932/piece-of-cake-merge-and-bake_16x9-cover" },
  { name: "8 Ball Pool Billiards Multiplayer", slug: "8-ball-pool-billiards-multiplayer", cover: "8-ball-pool-billiards-multiplayer_16x9/20260722044342/8-ball-pool-billiards-multiplayer_16x9-cover" },
  { name: "Free Kick Classic (3D Free Kick)", slug: "free-kick-classic", cover: "games/free-kick-classic/cover_16x9-1732743773302.png" },
  { name: "Merge & Construct", slug: "merge-construct", cover: "merge-construct_16x9/20260305092859/merge-construct_16x9-cover" },
  { name: "Demolition Derby 3", slug: "demolition-derby-3", cover: "demolition-derby-3_16x9/20250528102730/demolition-derby-3_16x9-cover" },
  { name: "Drive Quest", slug: "drive-quest---car-game", cover: "drive-quest---car-game_16x9/20260318150102/drive-quest---car-game_16x9-cover" },
  { name: "Build and Crush", slug: "build-and-crush", cover: "build-and-crush_16x9/20261026101231/build-and-crush_16x9-cover.png" },
  { name: "Racing in City", slug: "racing-in-city", cover: "racing-in-city_16x9/20231006103935/racing-in-city_16x9-cover" },
  { name: "Poxel.io", slug: "poxel-io", cover: "poxel-io_16x9/20250422021430/poxel-io_16x9-cover" },
  { name: "Exhibit of Sorrows", slug: "exhibit-of-sorrows", cover: "exhibit-of-sorrows_16x9/20241217031706/exhibit-of-sorrows_16x9-cover" },
  { name: "Haunted School", slug: "haunted-school---horror-game", cover: "games/haunted-school---horror-game/cover-1657021606968.png" },
  { name: "Leek Factory Tycoon", slug: "leek-factory-tycoon", cover: "leek-factory-tycoon_16x9/20260330040926/leek-factory-tycoon_16x9-cover" },
  { name: "Rolling Balls Sea Race", slug: "roling-balls-sea-race", cover: "roling-balls-sea-race_16x9/20261203032716/roling-balls-sea-race_16x9-cover.jpg" },
  { name: "Crazy Grand Prix", slug: "crazy-grand-prix", cover: "games/crazy-grand-prix/cover-1669033093125.png" },
  { name: "Sniper Shot: Bullet Time", slug: "sniper-shot-bullet-time", cover: "sniper-shot-bullet-time_16x9/20241113090628/sniper-shot-bullet-time_16x9-cover" },
  { name: "Escape From Prison Multiplayer", slug: "escape-from-prison-multiplayer", cover: "escape-from-prison-multiplayer_16x9/20250120074825/escape-from-prison-multiplayer_16x9-cover" },
  { name: "Designville: Merge & Design", slug: "designville-merge-design", cover: "designville-merge-design_16x9/20260827034042/designville-merge-design_16x9-cover" },
  { name: "Horror Tale", slug: "horror-tale-kidnapper", cover: "horror-tale-kidnapper_16x9/20241121093310/horror-tale-kidnapper_16x9-cover" },
  { name: "BasketBros", slug: "basketbros", cover: "basketbros_16x9/20251107022434/basketbros_16x9-cover" },
  { name: "StarBlast", slug: "starblastio", cover: "games/starblastio/cover_16x9-1732723943512.png" },
  { name: "Basketball Superstars", slug: "basketball-superstars", cover: "basketball-superstars_16x9/20250117063641/basketball-superstars_16x9-cover" },
  { name: "Gridpunk - 3v3 Battle Royale", slug: "gridpunk---3v3-battle-royale", cover: "gridpunk---3v3-battle-royale_16x9/20260126044546/gridpunk---3v3-battle-royale_16x9-cover" },
  { name: "Assault Bots", slug: "bot-machines", cover: "bot-machines_16x9/20261006091638/bot-machines_16x9-cover.png" },
  { name: "Offroad Island", slug: "offroad-island", cover: "offroad-island_16x9/20240304095255/offroad-island_16x9-cover" },
  { name: "Diep.io", slug: "diepio", cover: "diepio/20230629173952/diepio-cover" },
  { name: "Ultimate Flying Car", slug: "ultimate-flying-car", cover: "ultimate-flying-car_16x9/20241114025758/ultimate-flying-car_16x9-cover" },
  { name: "GT Cars Mega Ramps", slug: "gt-cars-mega-ramps", cover: "gt-cars-mega-ramps_16x9/20260921094953/gt-cars-mega-ramps_16x9-cover.png" },
  { name: "Prison Escape", slug: "prison-escape-lnj", cover: "prison-escape-lnj_16x9/20250509092652/prison-escape-lnj_16x9-cover" },
  { name: "BLOCOPS", slug: "blocops", cover: "blocops_16x9/20261207061047/blocops_16x9-cover.png" },
  { name: "Fleeing the Complex", slug: "fleeing-the-complex", cover: "games/fleeing-the-complex/cover-1657131607568.png" },
  { name: "Epic Sword Battle! Fight in Arena", slug: "epic-sword-battle-fight-in-arena", cover: "epic-sword-battle-fight-in-arena_16x9/20251117160647/epic-sword-battle-fight-in-arena_16x9-cover" },
  { name: "Open House", slug: "open-house", cover: "open-house_16x9/20260220024829/open-house_16x9-cover" },
  { name: "Papa's Cheeseria", slug: "papas-cheeseria", cover: "games/papas-cheeseria/cover-1676905476451.png" },
  { name: "Soccer Dash", slug: "soccer-dash", cover: "soccer-dash_16x9/20261207055644/soccer-dash_16x9-cover.png" },
  { name: "Gearshift One", slug: "gearshift-one", cover: "gearshift-one_16x9/20240426030640/gearshift-one_16x9-cover" },
  { name: "Farm Merge Valley", slug: "farm-merge-valley", cover: "farm-merge-valley_16x9/20260909072453/farm-merge-valley_16x9-cover" },
  { name: "Horde Killer: You vs 100", slug: "horde-killer-you-vs-100", cover: "horde-killer-you-vs-100_16x9/20261019085838/horde-killer-you-vs-100_16x9-cover.png" },
  { name: "Hoop World 3D", slug: "hoop-world-3d", cover: "hoop-world-3d_16x9/20250616033341/hoop-world-3d_16x9-cover" },
  { name: "Super Crime Steel War Hero", slug: "super-crime-steel-war-hero", cover: "super-crime-steel-war-hero-iron-flying-mech-robot.png" },
  { name: "Ragdoll Soccer 2 Players", slug: "ragdoll-soccer-2-players", cover: "ragdoll-soccer-2-players_16x9/20260511102344/ragdoll-soccer-2-players_16x9-cover" },
  { name: "Schoolboy Escape: Runaway", slug: "schoolboy-escape-runaway", cover: "schoolboy-escape-runaway_16x9/20260210042614/schoolboy-escape-runaway_16x9-cover" },
  { name: "Russian Car Driver ZIL 130", slug: "russian-car-driver-zil-130", cover: "games/russian-car-driver-zil-130/cover-1669910571833.png" },
  { name: "Moto X3M 4 Winter", slug: "moto-x3m-4", cover: "moto-x3m-4_16x9/20241128073655/moto-x3m-4_16x9-cover" },
  { name: "Basketball Orbit", slug: "basketball-orbit", cover: "basketball-orbit_16x9/20250505030520/basketball-orbit_16x9-cover" },
  { name: "Basket Battle", slug: "basket-battle-zmg", cover: "basket-battle-zmg_16x9/20250102082146/basket-battle-zmg_16x9-cover" },
  { name: "Riders Downhill Racing", slug: "riders-downhill-racing", cover: "riders-downhill-racing_16x9/20241118075431/riders-downhill-racing_16x9-cover" },
  { name: "FNaF Shooter", slug: "fnaf-shooter", cover: "fnaf-shooter/20220217120124/fnaf-shooter-cover" },
  { name: "Grand Cyber City", slug: "grand-cyber-city", cover: "grand-cyber-city_16x9/20241115030837/grand-cyber-city_16x9-cover" },
  { name: "Super MX - Last Season", slug: "super-mx-last-season", cover: "super-mx-last-season_16x9/20240822040520/super-mx-last-season_16x9-cover" },
  { name: "Ragdoll Throw Challenge", slug: "ragdoll-throw-challenge", cover: "ragdoll-throw-challenge_16x9/20240520080923/ragdoll-throw-challenge_16x9-cover" },
  { name: "Derby Crash 4", slug: "derby-crash-4", cover: "games/derby-crash-4/cover-1656950450071.png" },
  { name: "Chess Online Multiplayer", slug: "chess-online-multiplayer-game", cover: "chess-online-multiplayer-game_16x9/20261106114537/chess-online-multiplayer-game_16x9-cover.png" },
  { name: "Goalkeeper Wiz", slug: "goalkeeper-wiz", cover: "goalkeeper-wiz/20221121164216/goalkeeper-wiz-cover" },
  { name: "Xtreme Moto Mayhem", slug: "xtreme-moto-mayhem", cover: "xtreme-moto-mayhem_16x9/20240814042133/xtreme-moto-mayhem_16x9-cover" },
  { name: "Diner in the Storm", slug: "diner-in-the-storm", cover: "diner-in-the-storm_16x9/20240129051818/diner-in-the-storm_16x9-cover" },
  { name: "Soccer Bros", slug: "soccer-bros", cover: "soccer-bros_16x9/20240109055124/soccer-bros_16x9-cover" },
  { name: "MotoCross Riders", slug: "motocross-riders", cover: "motocross-riders/20210223143248/motocross-riders-cover" },
  { name: "Jet Boat Racing", slug: "jet-boat-racing", cover: "jet-boat-racing_16x9/20241118074729/jet-boat-racing_16x9-cover" },
  { name: "Grand Action Simulator: New York", slug: "grand-action-simulator-new-york-car-gang", cover: "grand-action-simulator-new-york-car-gang_16x9/20260130024153/grand-action-simulator-new-york-car-gang_16x9-cover" },
  { name: "TileMan.io", slug: "tileman-io", cover: "tileman-io_16x9/20241129083352/tileman-io_16x9-cover" },
  { name: "Ultimate Flying Car 2", slug: "ultimate-flying-car-2", cover: "ultimate-flying-car-2_16x9/20231227181517/ultimate-flying-car-2_16x9-cover" },
  { name: "Godzilla Daikaiju Battle Royale", slug: "godzilla-daikaiju-battle-royale", cover: "games/godzilla-daikaiju-battle-royale/cover-1654540930860.png" },
  { name: "Screw Out: Bolts and Nuts", slug: "screw-out-bolts-and-nuts", cover: "screw-out-bolts-and-nuts_16x9/20250711094331/screw-out-bolts-and-nuts_16x9-cover" },
  { name: "Derby Crash 5", slug: "derby-crash-5", cover: "derby-crash-5/20220922130125/derby-crash-5-cover" },
  { name: "DuckPark.io", slug: "duckpark-io", cover: "games/duckpark-io/cover-1585853392521.jpg" },
  { name: "Hexanaut.io", slug: "hexanaut-io", cover: "hexanaut-io_16x9/20260703024240/hexanaut-io_16x9-cover" },
  { name: "Mr. Mine", slug: "mister-mine", cover: "mister-mine_16x9/20260220044353/mister-mine_16x9-cover" },
  { name: "Horror Tale 2: Samantha", slug: "horror-tale-2-samantha", cover: "horror-tale-2-samantha_16x9/20241122025042/horror-tale-2-samantha_16x9-cover" },
  { name: "ATV Ultimate Offroad", slug: "atv-ultimate-offroad", cover: "atv-ultimate-offroad_16x9/20230907115417/atv-ultimate-offroad_16x9-cover" },
  { name: "What's The Difference?", slug: "what-s-the-difference-online", cover: "what-s-the-difference-online_16x9/20261109102141/what-s-the-difference-online_16x9-cover.png" },
  { name: "Monster Cars: Ultimate Simulator", slug: "monster-cars-ultimate-simulator", cover: "monster-cars-ultimate-simulator_16x9/20241118074357/monster-cars-ultimate-simulator_16x9-cover" },
  { name: "Basketball Skills", slug: "basketball-skills", cover: "games/basketball-skills/cover_16x9-1734346245128.png" },
  { name: "Trial Mania", slug: "trial-mania", cover: "trial-mania_16x9/20250121045401/trial-mania_16x9-cover" },
  { name: "Daily Room Escape", slug: "daily-room-escape", cover: "daily-room-escape_16x9/20240214031258/daily-room-escape_16x9-cover" },
  { name: "Fairyland Merge & Magic", slug: "fairyland-merge-and-magic", cover: "fairyland-merge-and-magic_16x9/20251124121235/fairyland-merge-and-magic_16x9-cover" },
  { name: "TimeWarriors", slug: "timewarriors", cover: "timewarriors_16x9/20261008020037/timewarriors_16x9-cover.png" },
  { name: "Creepy Granny Scream: Scary Freddy", slug: "creepy-granny-scream-scary-freddy", cover: "creepy-granny-scream-scary-freddy-horror-game.png" },
  { name: "Sunset Bike Racing", slug: "sunset-bike-racing", cover: "sunset-bike-racing_16x9/20240711023720/sunset-bike-racing_16x9-cover" },
  { name: "Amazing Crime Strange Stickman", slug: "amazing-crime-strange-stickman", cover: "amazing-crime-strange-stickman-rope-vice-vegas.png" },
  { name: "2 Minute Football QB Legend", slug: "qb-legend", cover: "qb-legend_16x9/20251222081515/qb-legend_16x9-cover" },
  { name: "Horror Tale 3: The Witch", slug: "horror-tale-3-the-witch", cover: "horror-tale-3-the-witch_16x9/20250424074351/horror-tale-3-the-witch_16x9-cover" },
  { name: "Evolution Factor", slug: "evolution-factor-1", cover: "evolution-factor-1_16x9/20250528055553/evolution-factor-1_16x9-cover" },
  { name: "Papa's Hot Doggeria", slug: "papas-hotdoggeria", cover: "games/papas-hotdoggeria/cover-1676907963250.png" },
  { name: "Baseball", slug: "baseball", cover: "games/baseball/cover-1628720458682.png" },
  { name: "Connect 4 Online Multiplayer", slug: "4-in-a-row-connected-multiplayer-online", cover: "games/4-in-a-row-connected-multiplayer-online/cover_16x9-1739759253546.png" },
  { name: "Dead Land: Survival", slug: "dead-land-survival", cover: "dead-land-survival_16x9/20250522020745/dead-land-survival_16x9-cover" },
  { name: "Nuts Puzzle: Sort By Color", slug: "nuts-puzzle-sort-by-color", cover: "nuts-puzzle-sort-by-color_16x9/20250602100233/nuts-puzzle-sort-by-color_16x9-cover" },
  { name: "Papa's Pancakeria", slug: "papas-pancakeria", cover: "games/papas-pancakeria/cover-1684228774621.png" },
  { name: "Room Escape: Strange Case", slug: "room-escape-strange-case", cover: "room-escape-strange-case_16x9/20231109043847/room-escape-strange-case_16x9-cover" },
  { name: "Antarctica 88", slug: "antarctica-88", cover: "antarctica-88_16x9/20260217034653/antarctica-88_16x9-cover" },
  { name: "Color Tap: Coloring by Numbers", slug: "color-tap-coloring-by-numbers", cover: "color-tap-coloring-by-numbers_16x9/20261207060239/color-tap-coloring-by-numbers_16x9-cover.png" },
  { name: "Street Racer 2", slug: "street-racer-2", cover: "street-racer-2_16x9/20261014025310/street-racer-2_16x9-cover.png" },
  { name: "Piles of Mahjong", slug: "piles-of-mahjong-jhb", cover: "piles-of-mahjong-jhb_16x9/20250203080756/piles-of-mahjong-jhb_16x9-cover" },
  { name: "Hexa Sort", slug: "hexa-sort", cover: "hexa-sort_16x9/20250219102231/hexa-sort_16x9-cover" },
  { name: "Dragon Vice City", slug: "dragon-vice-city", cover: "dragonvicecity.png" },
  { name: "Paperly: Paper Plane Adventure", slug: "paperly-paper-plane-adventure", cover: "paperly-paper-plane-adventure_16x9/20231227172334/paperly-paper-plane-adventure_16x9-cover" },
  { name: "Bloons Tower Defense 3", slug: "bloons-tower-defense-3", cover: "games/bloons-tower-defense-3/cover-1684226806810.png" },
  { name: "Escape Room: Strange Case 2", slug: "escape-room-strange-case-2", cover: "escape-room-strange-case-2_16x9/20241218055655/escape-room-strange-case-2_16x9-cover" },
  { name: "Find The Difference", slug: "find-the-difference", cover: "find-the-difference/20230711101336/find-the-difference-cover" },
  { name: "Hidden Objects", slug: "hidden-objects", cover: "hidden-objects_16x9/20261130032404/hidden-objects_16x9-cover.png" },
  { name: "Jump Up 3D", slug: "jump-up-3d-basketball-game", cover: "jump-up-3d-basketball-game_16x9/20240930101128/jump-up-3d-basketball-game_16x9-cover" },
  { name: "3D Bowling", slug: "3d-bowling", cover: "games/3d-bowling/cover-1685509607375.png" },
  { name: "What a Leg", slug: "what-a-leg", cover: "what-a-leg_16x9/20250627102553/what-a-leg_16x9-cover" },
  { name: "Flappy Dunk", slug: "flappy-dunk", cover: "flappy-dunk_16x9/20231204133706/flappy-dunk_16x9-cover" },
  { name: "Turnfight", slug: "turnfight-com-uap", cover: "turnfight-com-uap_16x9/20250422034256/turnfight-com-uap_16x9-cover" },
  { name: "Parking Jam", slug: "parking-jam-dqq", cover: "parking-jam-dqq_16x9/20250120063846/parking-jam-dqq_16x9-cover" },
  { name: "Billiards", slug: "billiards", cover: "games/billiards/cover-1636047040066.png" },
  { name: "TRACE", slug: "trace", cover: "trace/20221011080833/trace-cover" },
  { name: "ESPN Arcade Baseball", slug: "espn-arcade-baseball", cover: "espnarcadebaseball.png" },
  { name: "The Speedy Golf", slug: "speedy-golf", cover: "speedy-golf_16x9/20261208051022/speedy-golf_16x9-cover.png" },
  { name: "Cube Stories: Escape", slug: "cube-stories-escape", cover: "cube-stories-escape_16x9/20260217034338/cube-stories-escape_16x9-cover" },
  { name: "Match Arena", slug: "match-arena", cover: "match-arena_16x9/20250117084233/match-arena_16x9-cover" },
  { name: "Scary Horror Escape Room", slug: "scary-horror-escape-room-games", cover: "scary-horror-escape-room-games/20221005094534/scary-horror-escape-room-games-cover" },
  { name: "Basket Slam Dunk 2", slug: "basket-slam-dunk-2", cover: "games/basket-slam-dunk-2/thumb-1581588989893.png" },
  { name: "Backgammon Online", slug: "classic-backgammon", cover: "games/classic-backgammon/cover_16x9-1707829263148.png" },
  { name: "Arkadium's Bubble Shooter", slug: "arkadium-s-bubble-shooter", cover: "games/arkadium-s-bubble-shooter/cover_16x9-1722870856323.png" },
  { name: "Country Life Meadows", slug: "country-life-meadows", cover: "country-life-meadows_16x9/20261116051110/country-life-meadows_16x9-cover.png" },
  { name: "Basketball Clash", slug: "basketball-clash", cover: "basketball-clash/20230705135545/basketball-clash-cover" },
  { name: "Mancala Classic", slug: "mancala-classic", cover: "mancala-classic_16x9/20240419092652/mancala-classic_16x9-cover" },
  { name: "Noob Basketball Clicker", slug: "noob-basketball-clicker", cover: "noob-basketball-clicker_16x9/20240529065332/noob-basketball-clicker_16x9-cover" },
  { name: "Basket Champs", slug: "basket-champs", cover: "basketchamps.png" },
  { name: "Hill Climb on Moto Bike", slug: "hill-climb-on-moto-bike", cover: "hill-climb-on-moto-bike_16x9/20230912054149/hill-climb-on-moto-bike_16x9-cover" },
  { name: "Flipped Chain Dunk", slug: "flipped-chain-dunk", cover: "flipped-chain-dunk_16x9/20240624062820/flipped-chain-dunk_16x9-cover" },
  { name: "Blocky Trials", slug: "blocky-trials", cover: "blockytrials.png" },
  { name: "Jump Up 3D: Mini Basketball", slug: "jump-up-3d-mini-basketball", cover: "jump-up-3d-mini-basketball_16x9/20240429062741/jump-up-3d-mini-basketball_16x9-cover" },
  { name: "Pirates of the Caribbean: ToW", slug: "pirates-of-the-caribbean-tow", cover: "pirates-of-the-caribbean-tow_16x9/20260710061706/pirates-of-the-caribbean-tow_16x9-cover" },
  { name: "Marble Race Creator", slug: "marble-race-creator", cover: "marble-race-creator_16x9/20241106070736/marble-race-creator_16x9-cover" },
  { name: "Basket Swooshes Plus", slug: "basket-swooshes-plus", cover: "basket-swooshes-plus_16x9/20261009095327/basket-swooshes-plus_16x9-cover.png" },
  { name: "The Box of Secrets", slug: "the-box-of-secrets", cover: "the-box-of-secrets_16x9/20260220035805/the-box-of-secrets_16x9-cover" },
  { name: "Mahjong Online", slug: "mahjong-classic-webgl", cover: "mahjongclassicwebgl.png" },
  { name: "Dirt Rally Driver HD", slug: "dirt-rally-driver", cover: "games/dirt-rally-driver/thumb-1557732540104.png" },
  { name: "Mahjong Titans", slug: "mahjong-titans", cover: "games/mahjong-titans/cover-1601459208873.png" },
  { name: "Mahjong Connect (Legacy)", slug: "mahjong-connect-1", cover: "games/mahjong-connect-1/cover-1653404969294.png" },
  { name: "Basketball League", slug: "basketball-league", cover: "basketball-league_16x9/20250630074606/basketball-league_16x9-cover" },
  { name: "Domino Duel", slug: "domino-duel-uit", cover: "domino-duel-uit_16x9/20261201094037/domino-duel-uit_16x9-cover.jpg" },
  { name: "Smarty Bubbles", slug: "smarty-bubbles", cover: "games/smarty-bubbles/cover_16x9-1707829740631.png" },
  { name: "Magic World", slug: "magic-world", cover: "magic-world_16x9/20260327092215/magic-world_16x9-cover" },
  { name: "Street Ball Jam", slug: "street-ball-jam", cover: "games/street-ball-jam/thumb-1568117124451.png" },
  { name: "Project Restoration", slug: "project-restoration-axt", cover: "project-restoration-axt_16x9/20250710031139/project-restoration-axt_16x9-cover" },
  { name: "Daily Kitchen Escape", slug: "daily-kitchen-escape", cover: "daily-kitchen-escape_16x9/20250417102318/daily-kitchen-escape_16x9-cover" },
  { name: "Basket-Ball", slug: "basket-ball", cover: "basket-ball/20230303113513/basket-ball-cover" },
  { name: "Bubble Shooter", slug: "bubble-shooter-classic", cover: "games/bubble-shooter-classic/cover-1643212218101.png" },
  { name: "Bike Trial Xtreme Forest", slug: "bike-trial-xtreme-forest", cover: "games/bike-trial-xtreme-forest/thumb-1552928376676.png" },
  { name: "Warlord: Fantasy RPG", slug: "warlord-fantasy-rpg", cover: "warlord-fantasy-rpg_16x9/20240409102439/warlord-fantasy-rpg_16x9-cover" },
  { name: "Mojo Match 3D", slug: "mojo-match-3d", cover: "mojo-match-3d_16x9/20261109103031/mojo-match-3d_16x9-cover.png" },
];

export const cocoxGames: ReadonlyArray<CocoXGame> = [...firstCocoxGames, ...moreCocoxGames];

const GAME_COVER_BASE = "https://imgs.crazygames.com";

export function gameCoverUrl(cover: string): string {
  return `${GAME_COVER_BASE}/${cover}?metadata=none&quality=70&width=400`;
}

function GameCover({ game }: { game: CocoXGame }) {
  const [failed, setFailed] = useState(false);
  // If a picture cannot load, the tile falls back to the game's first letter.
  if (failed || !game.cover) return <span className="game-tile-mark" aria-hidden="true">{game.name.charAt(0)}</span>;
  return <img className="game-tile-cover" src={gameCoverUrl(game.cover)} alt="" loading="lazy" decoding="async" width={400} height={225} onError={() => setFailed(true)} />;
}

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
  const [playing, setPlaying] = useState<CocoXGame | null>(null);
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
          <h1>Games <small className="games-count">{cocoxGames.length}</small></h1>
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
              <GameCover game={game} />
              <span className="game-tile-name">{game.name}</span>
            </button>
          ))}
          {shown.length === 0 ? <p className="games-empty">No games match that search.</p> : null}
        </div>
      </div>
    </section>
  );
}
