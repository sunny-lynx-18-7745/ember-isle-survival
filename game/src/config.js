// EMBER ISLE — all tuning numbers in one place. Change balance here only.
export const CONFIG = {
  VIEW_W: 1280,
  VIEW_H: 800,
  WORLD_W: 2400,
  WORLD_H: 1600,
  ISLAND_CX: 1200,
  ISLAND_CY: 800,
  ISLAND_RX: 1080,
  ISLAND_RY: 660,
  GRASS_RX: 920,
  GRASS_RY: 540,

  // One full day: 180 s (day 100 s -> dusk 20 s -> night 60 s).
  DAY_LEN: 180,
  DAY_PHASE: 100,
  DUSK_PHASE: 120,
  WIN_DAY: 4, // dawn of day 4 with the beacon lit = rescued

  PLAYER_R: 14,
  WALK_SPEED: 175,
  RUN_SPEED: 265,
  STAMINA_MAX: 100,
  STAMINA_DRAIN: 22,
  STAMINA_REGEN: 14,

  HP_MAX: 100,
  HUNGER_MAX: 100,
  HUNGER_DRAIN: 0.16, // per second, base
  HUNGER_RUN_MULT: 2.2,
  HUNGER_NIGHT_MULT: 1.4,
  STARVE_DPS: 2.5,
  HP_REGEN_FED: 2.0, // per second while hunger > 70
  HP_REGEN_FIRE: 3.0, // per second near a campfire
  BERRY_FOOD: 25,

  SWING_RANGE: 100,
  SWING_ARC: 1.9, // radians of facing cone
  SWING_CD: 0.45,
  INTERACT_RANGE: 85,

  TREE_HITS: 3,
  TREE_WOOD: 3,
  ROCK_HITS: 3,
  ROCK_STONE: 2,
  BUSH_BERRIES: 3,

  COST: {
    torch: { wood: 1, stone: 0 },
    campfire: { wood: 5, stone: 3 },
    wall: { wood: 4, stone: 0 },
  },
  BEACON_WOOD: 10,
  CAMPFIRE_LIGHT_R: 155,
  TORCH_LIGHT_R: 100,
  LANTERN_LIGHT_R: 78,
  CAMPFIRE_HEAL_R: 165,

  WOLF_BITE: 12,
  WOLF_ALPHA_BITE: 16,
  WOLF_BITE_RANGE: 32,
  WOLF_BITE_CD: 1.0,
  WOLF_HP: 3,
  WOLF_ALPHA_HP: 6,
  WOLF_SPEED: 122,
  WOLF_ALPHA_SPEED: 168,
  WOLF_SCORE: 150,

  // wolves per night: night 1 -> 2, night 2 -> 3, night 3 -> 4 + 1 alpha
  WOLVES_PER_NIGHT: [2, 3, 4],
  ALPHA_FROM_NIGHT: 3,

  TREES: 26,
  ROCKS: 12,
  BUSHES: 8,

  SCORE_NIGHT: 1000,
  SCORE_RESOURCE: 10,
};
