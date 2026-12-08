export const POINTS_PER_TASK = 10;

type Part = { name: string; emoji: string };
const WORLDS: { name: string; emoji: string; goal: string; verb: string; items: Part[] }[] = [
  { name: "Earth", emoji: "🌍", goal: "Build your rocket", verb: "Rocket part", items: [
    { name: "Bolts", emoji: "🔩" }, { name: "Landing legs", emoji: "🦿" }, { name: "Porthole", emoji: "🪟" },
    { name: "Nose cone", emoji: "🔺" }, { name: "Fins", emoji: "🪽" }, { name: "Fuel tank", emoji: "⛽" }, { name: "Engine", emoji: "🔥" } ] },
  { name: "The Moon", emoji: "🌙", goal: "Build a moon settlement", verb: "Moon build", items: [
    { name: "Dome tent", emoji: "⛺" }, { name: "Flag", emoji: "🚩" }, { name: "Antenna", emoji: "📡" }, { name: "Moon garden", emoji: "🌱" },
    { name: "Moon bunny", emoji: "🐰" }, { name: "Rover", emoji: "🚙" }, { name: "Moon house", emoji: "🏠" }, { name: "Telescope", emoji: "🔭" } ] },
  { name: "Mars", emoji: "🔴", goal: "Set up a Mars outpost", verb: "Outpost build", items: [
    { name: "Habitat", emoji: "🏕️" }, { name: "Greenhouse", emoji: "🪴" }, { name: "Ice drill", emoji: "💧" }, { name: "Blip the alien", emoji: "👾" },
    { name: "Robot helper", emoji: "🤖" }, { name: "Space cactus", emoji: "🌵" }, { name: "Solar panels", emoji: "⚡" }, { name: "Hover bike", emoji: "🛵" }, { name: "Alien market", emoji: "🎪" } ] },
  { name: "Saturn", emoji: "🪐", goal: "Build a ring city", verb: "Ring city build", items: [
    { name: "Ring dock", emoji: "⚓" }, { name: "Ferris ring", emoji: "🎡" }, { name: "Squidgy", emoji: "🐙" }, { name: "Floating castle", emoji: "🏰" },
    { name: "Rainbow bridge", emoji: "🌈" }, { name: "Donut café", emoji: "🍩" }, { name: "Star band", emoji: "🎶" }, { name: "Crystal mine", emoji: "💎" },
    { name: "Cloud dragon", emoji: "🐉" }, { name: "Skyline", emoji: "🏙️" } ] },
  { name: "Neptune", emoji: "🔵", goal: "Grow an ocean world", verb: "Ocean build", items: [
    { name: "Space whale", emoji: "🐳" }, { name: "Bubble homes", emoji: "🫧" }, { name: "Shell school", emoji: "🐚" }, { name: "Merfolk friends", emoji: "🧜" },
    { name: "Wave park", emoji: "🌊" }, { name: "Star fish", emoji: "🐠" }, { name: "Ice island", emoji: "🏝️" }, { name: "Coral lab", emoji: "🪸" },
    { name: "Inky", emoji: "🦑" }, { name: "Comet sails", emoji: "⛵" }, { name: "Lighthouse", emoji: "🗼" } ] },
  { name: "Starlight Galaxy", emoji: "🌌", goal: "Found the cosmic capital", verb: "Capital build", items: [
    { name: "Star gate", emoji: "🌀" }, { name: "UFO garage", emoji: "🛸" }, { name: "Zorp the alien", emoji: "👽" }, { name: "Comet zoo", emoji: "☄️" },
    { name: "Moon cats", emoji: "🐱" }, { name: "Nebula park", emoji: "🌸" }, { name: "Planet library", emoji: "📚" }, { name: "Galaxy bakery", emoji: "🧁" },
    { name: "Star tower", emoji: "🗼" }, { name: "Space unicorn", emoji: "🦄" }, { name: "Crown of stars", emoji: "👑" }, { name: "Captain's palace", emoji: "🏯" } ] },
];

let acc = 0;
export const LEVELS = WORLDS.map((w) => {
  const min = acc * POINTS_PER_TASK;
  acc += w.items.length;
  return { ...w, min, max: acc * POINTS_PER_TASK };
});
export type Level = (typeof LEVELS)[number];

/** Each completed task (10 pts) builds one item; finishing a world's items travels you to the next world. */
export function levelFor(points: number) {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (points >= l.min) index = i;
  });
  const current = LEVELS[index] ?? LEVELS[0]!;
  const next = LEVELS[index + 1];
  const built = Math.min(current.items.length, Math.floor((points - current.min) / POINTS_PER_TASK));
  const progress = built / current.items.length;
  const complete = !next && built >= current.items.length;
  return { level: index + 1, current, next, built, progress: Math.max(0, Math.min(1, progress)), complete };
}

export const STICKERS = [
  { id: "launch", need: 1, name: "First Launch", emoji: "🚀", tint: "bg-sky" },
  { id: "star", need: 5, name: "Star Collector", emoji: "⭐", tint: "bg-sun" },
  { id: "moon", need: 10, name: "Moon Walker", emoji: "🌙", tint: "bg-lilac" },
  { id: "comet", need: 25, name: "Comet Chaser", emoji: "☄️", tint: "bg-peach" },
  { id: "saturn", need: 50, name: "Ringmaster", emoji: "🪐", tint: "bg-mint" },
  { id: "alien", need: 75, name: "Alien Pal", emoji: "👽", tint: "bg-mint" },
  { id: "galaxy", need: 100, name: "Galaxy Hero", emoji: "🌌", tint: "bg-lilac" },
  { id: "ufo", need: 200, name: "Legend of Orbit", emoji: "🛸", tint: "bg-sky" },
] as const;

export function unlockedStickers(tasksCompleted: number) {
  return STICKERS.filter((s) => tasksCompleted >= s.need);
}

export const CATEGORIES = {
  work: { label: "Work", emoji: "💼", subs: ["Client work", "Side of desk", "Events", "General"] },
  daily: { label: "Daily life", emoji: "🌱", subs: ["Life admin", "Home", "Health", "Errands", "Self care"] },
  travel: { label: "Travel", emoji: "✈️", subs: ["Day trips", "Holidays", "Multi city", "Weekend away"] },
} as const;
export type CategoryKey = keyof typeof CATEGORIES;
export function isCategory(v: string): v is CategoryKey {
  return v in CATEGORIES;
}

export const PRIORITIES = [
  { id: "high", label: "High", emoji: "🔥", tint: "bg-peach" },
  { id: "medium", label: "Medium", emoji: "🌗", tint: "bg-sun" },
  { id: "low", label: "Low", emoji: "🌱", tint: "bg-mint" },
] as const;
export const SIZES = [
  { id: "small", label: "Small", emoji: "🪨", tint: "bg-sky" },
  { id: "medium", label: "Medium", emoji: "🌕", tint: "bg-lilac" },
  { id: "large", label: "Large", emoji: "🪐", tint: "bg-secondary" },
] as const;
export function priorityFor(id: string) {
  return PRIORITIES.find((t) => t.id === id);
}
export function sizeFor(id: string) {
  return SIZES.find((t) => t.id === id);
}

/** Coins are awarded by the database (award_coins trigger); keep these in sync with it. */
export const COINS_PER_STICKER = 5;
export const COINS_PER_LEVEL = 15;
export const STORE_KINDS = [
  { id: "avatar", label: "Avatar looks", emoji: "🎨" },
  { id: "clothes", label: "Clothes", emoji: "👕" },
  { id: "accessory", label: "Accessories", emoji: "🕶️" },
  { id: "pet", label: "Pets", emoji: "🐾" },
] as const;
export const PET_COLORS = ["bg-mint", "bg-sky", "bg-lilac", "bg-sun", "bg-peach"] as const;

/** Team planner garden: every 3 completed tasks grows the plant one stage; every 3 overdue tasks withers it one stage. */
export const PLANT_GROW_EVERY = 3;
export const PLANT_WITHER_EVERY = 3;
export const PLANT_STAGES = [
  { emoji: "🌰", label: "Moon seed" },
  { emoji: "🌱", label: "Sprout" },
  { emoji: "🌿", label: "Seedling" },
  { emoji: "🪴", label: "Little plant" },
  { emoji: "🌳", label: "Young tree" },
  { emoji: "🌸", label: "Blossoming tree" },
  { emoji: "🌕", label: "Ready for the Moon!" },
] as const;
export function plantState(completed: number, overdue: number) {
  const grown = Math.floor(completed / PLANT_GROW_EVERY);
  const withered = Math.floor(overdue / PLANT_WITHER_EVERY);
  const stage = Math.max(0, Math.min(PLANT_STAGES.length - 1, grown - withered));
  return { stage, ...PLANT_STAGES[stage]!, withering: withered > 0, toNext: PLANT_GROW_EVERY - (completed % PLANT_GROW_EVERY), maxed: stage === PLANT_STAGES.length - 1 };
}

/** Five team-garden plant types; each team planner gets one at random (planners.plant_type). */
export const PLANT_TYPES = [
  { name: "Moon Rose", emoji: "🌹" },
  { name: "Star Sunflower", emoji: "🌻" },
  { name: "Comet Cactus", emoji: "🌵" },
  { name: "Nebula Tulip", emoji: "🌷" },
  { name: "Galaxy Mushroom", emoji: "🍄" },
] as const;
export function plantType(i: number) {
  return PLANT_TYPES[((i % PLANT_TYPES.length) + PLANT_TYPES.length) % PLANT_TYPES.length]!;
}

/** Garden stickers, earned from plants saved to "Plants grown". */
export const PLANT_STICKERS = [
  { id: "first-harvest", name: "First Harvest", emoji: "🌱", tint: "bg-mint", test: (p: { stage: number; plant_type: number }[]) => p.length >= 1 },
  { id: "moon-ready", name: "Moon Gardener", emoji: "🌕", tint: "bg-sun", test: (p: { stage: number; plant_type: number }[]) => p.some((x) => x.stage >= PLANT_STAGES.length - 1) },
  { id: "green-crew", name: "Green Crew", emoji: "🧑‍🌾", tint: "bg-sky", test: (p: { stage: number; plant_type: number }[]) => p.length >= 3 },
  { id: "botanist", name: "Space Botanist", emoji: "🔭", tint: "bg-lilac", test: (p: { stage: number; plant_type: number }[]) => p.length >= 10 },
  { id: "all-types", name: "Cosmic Collector", emoji: "💐", tint: "bg-peach", test: (p: { stage: number; plant_type: number }[]) => new Set(p.map((x) => x.plant_type)).size >= PLANT_TYPES.length },
] as const;
export function unlockedPlantStickers(plants: { stage: number; plant_type: number }[]) {
  return PLANT_STICKERS.filter((s) => s.test(plants));
}

/**
 * Store rarity tiers. Rarer items must cost more: each tier owns a price band.
 * Mirrors the `store_items_rarity_price` CHECK constraint in the database
 * (drizzle/migrations/0001_privacy_leaderboard_rarity.sql) — keep them in sync.
 */
export const RARITIES = [
  { id: "common", label: "Common", min: 1, max: 9, badge: "bg-muted text-foreground" },
  { id: "rare", label: "Rare", min: 10, max: 19, badge: "bg-sky text-foreground" },
  { id: "epic", label: "Epic", min: 20, max: 34, badge: "bg-lilac text-foreground" },
  { id: "legendary", label: "Legendary", min: 35, max: Infinity, badge: "bg-sun text-foreground" },
] as const;
export type Rarity = (typeof RARITIES)[number]["id"];

/** Looks up a tier by id; unknown ids fall back to Common so the store never crashes. */
export function rarityInfo(id: string) {
  return RARITIES.find((r) => r.id === id) ?? RARITIES[0];
}

/** True when a price sits inside its rarity's band (used by tests and as a guard for new items). */
export function priceFitsRarity(rarity: string, price: number) {
  const r = rarityInfo(rarity);
  return price >= r.min && price <= r.max;
}

/** Weekly leaderboard bonus: the top N by points earned this week get extra points (see award_weekly_top3 in the DB). */
export const WEEKLY_TOP_COUNT = 3;
export const WEEKLY_TOP_BONUS = 5;
