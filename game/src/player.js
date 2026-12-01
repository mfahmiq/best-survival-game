// Emberfall Vale — the player: a hooded wanderer with an axe, a belly that
// empties and a body that breaks. Movement, hunger, health and eating live here.
import { TUNING, COSTS } from './config.js';
import { createInventory } from './inventory.js';
import { isNight, nearestCampfire } from './world.js';

export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: TUNING.playerRadius,
    facing: 0, // radians, toward the mouse
    moving: false,
    walkPhase: 0,
    health: TUNING.maxHealth,
    hunger: TUNING.maxHunger,
    inventory: createInventory(),
    swingTimer: 0,
    swingAngle: 0,
    hurtTimer: 0,
    torchLit: false,
    wolvesRepelled: 0,
    gathered: 0,
    built: 0,
  };
}

export function movePlayer(player, input, world, dt, camera) {
  let dx = 0;
  let dy = 0;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) dy -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) dy += 1;
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) dx -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) dx += 1;
  if (dx !== 0 || dy !== 0) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
    player.moving = true;
    player.walkPhase += dt * 10;
  } else {
    player.moving = false;
  }
  const speed = TUNING.playerSpeed;
  const nextX = player.x + dx * speed * dt;
  const nextY = player.y + dy * speed * dt;
  player.x = clampToVale(nextX, TUNING.playerRadius, TUNING.worldWidth - TUNING.playerRadius);
  player.y = clampToVale(nextY, TUNING.playerRadius, TUNING.worldHeight - TUNING.playerRadius);
  // Wall collision is resolved in main.js via collideWithWalls, so movement
  // here stays pure and testable on its own.
  void camera;
  // Face the mouse, so the axe always swings where the player looks.
  const worldMouse = screenToWorld(input, camera);
  player.facing = Math.atan2(worldMouse.y - player.y, worldMouse.x - player.x);
  if (player.swingTimer > 0) player.swingTimer -= dt;
  if (player.hurtTimer > 0) player.hurtTimer -= dt;
}

function clampToVale(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function screenToWorld(input, camera) {
  return { x: input.mouseX + camera.x, y: input.mouseY + camera.y };
}

export function updatePlayerNeeds(player, world, dt) {
  const night = isNight(world);
  const drain = TUNING.hungerDrainPerSecond * (night ? TUNING.hungerDrainNightMultiplier : 1) * dt;
  player.hunger = Math.max(0, player.hunger - drain);
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - TUNING.starvingDamagePerSecond * dt);
  }
  const fire = nearestCampfire(world, player.x, player.y, TUNING.campfireLightRadius);
  if (fire && player.health < TUNING.maxHealth && player.hunger > 0) {
    player.health = Math.min(TUNING.maxHealth, player.health + TUNING.healthRegenNearFirePerSecond * dt);
  }
}

export function eatBerry(player) {
  if (player.inventory.berry <= 0) return false;
  player.inventory.berry -= 1;
  player.hunger = Math.min(TUNING.maxHunger, player.hunger + COSTS.eatBerryHunger);
  return true;
}

export function eatMeal(player) {
  if (player.inventory.meal <= 0) return false;
  player.inventory.meal -= 1;
  player.hunger = Math.min(TUNING.maxHunger, player.hunger + COSTS.eatMealHunger);
  player.health = Math.min(TUNING.maxHealth, player.health + COSTS.eatMealHealth);
  return true;
}

export function hurtPlayer(player, damage) {
  if (player.hurtTimer > 0) return false;
  player.health = Math.max(0, player.health - damage);
  player.hurtTimer = 0.6;
  return true;
}

export function isDead(player) {
  return player.health <= 0;
}
