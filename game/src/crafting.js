// Emberfall Vale — crafting: the recipes, what they cost, and where the thing
// you built lands. Gathering leads here; here answers the night.
import { TUNING, RECIPES } from './config.js';
import { hasResources, spendResources } from './inventory.js';
import { nearestCampfire } from './world.js';

export function canAfford(inventory, recipeKey) {
  const recipe = RECIPES[recipeKey];
  if (!recipe) return false;
  const cost = recipeCost(recipeKey);
  return hasResources(inventory, cost);
}

export function recipeCost(recipeKey) {
  const recipe = RECIPES[recipeKey];
  const cost = {};
  for (const key of ['wood', 'stone', 'berry']) {
    if (recipe[key]) cost[key] = recipe[key];
  }
  return cost;
}

export function craftTorch(inventory) {
  if (!spendResources(inventory, recipeCost('torch'))) return false;
  inventory.torch += 1;
  return true;
}

export function cookMeal(inventory, world, player) {
  const fire = nearestCampfire(world, player.x, player.y, 130);
  if (!fire) return 'no-fire';
  if (!spendResources(inventory, recipeCost('meal'))) return 'no-berries';
  inventory.meal += 1;
  return 'cooked';
}

export function placeCampfire(inventory, world, x, y) {
  if (!spendResources(inventory, recipeCost('campfire'))) return null;
  const fire = { kind: 'campfire', x, y, fuel: TUNING.campfireFuelSeconds, flicker: 0 };
  world.structures.push(fire);
  return fire;
}

export function placeWall(inventory, world, x, y) {
  if (!spendResources(inventory, recipeCost('wall'))) return null;
  // Walls snap to a loose ring so a palisade looks built, not scattered.
  const wall = { kind: 'wall', x, y };
  world.structures.push(wall);
  return wall;
}

export function feedCampfire(inventory, world, player) {
  const fire = nearestCampfire(world, player.x, player.y, 130);
  if (!fire) return 'no-fire';
  if (inventory.wood <= 0) return 'no-wood';
  inventory.wood -= 1;
  fire.fuel = Math.min(TUNING.campfireFuelSeconds, fire.fuel + TUNING.campfireFeedSeconds);
  return 'fed';
}

export function campfireFuelPercent(fire) {
  return Math.max(0, Math.min(1, fire.fuel / TUNING.campfireFuelSeconds));
}
