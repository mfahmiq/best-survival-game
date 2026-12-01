// Emberfall Vale — the threat: grey wolves that hunt after dark, fear firelight
// and cannot cross a palisade. One file holds their whole brain.
import { TUNING } from './config.js';
import { litRadiusAt, structuresBlock } from './world.js';
import { rangeRandom } from './random.js';

export function createWolfPack() {
  return { wolves: [], spawnTimer: 0, growled: false };
}

export function spawnWolfPack(pack, world, count) {
  const { rng } = world;
  const cx = TUNING.worldWidth / 2;
  const cy = TUNING.worldHeight / 2;
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const distance = rangeRandom(rng, 520, 760);
    pack.wolves.push({
      x: cx + Math.cos(angle) * distance,
      y: cy + Math.sin(angle) * distance,
      hp: TUNING.wolfHealth,
      state: 'stalk',
      stateTimer: rangeRandom(rng, 1, 3),
      biteTimer: 0,
      phase: rng() * Math.PI * 2,
      flashTimer: 0,
    });
  }
}

export function wolvesAlive(pack) {
  return pack.wolves.length;
}

export function updateWolves(pack, world, player, dt, onBite, onRepelled) {
  for (const wolf of pack.wolves) {
    wolf.phase += dt * 6;
    if (wolf.flashTimer > 0) wolf.flashTimer -= dt;
    if (wolf.biteTimer > 0) wolf.biteTimer -= dt;
    wolf.stateTimer -= dt;

    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const distance = Math.hypot(dx, dy) || 1;
    const firelight = litRadiusAt(world, wolf.x, wolf.y);
    const nearFire = firelight > 0.35;

    // A wolf in firelight backs away from the glow; a hurt wolf flees outright.
    if (wolf.state === 'flee') {
      moveWolf(wolf, -dx / distance, -dy / distance, TUNING.wolfChargeSpeed * 0.8, dt, world);
      if (wolf.stateTimer <= 0) wolf.state = 'stalk';
      continue;
    }
    if (nearFire && wolf.state !== 'flee') {
      wolf.state = 'stalk';
      // Circle the fire's edge instead of charging through the light.
      const tangentX = -dy / distance;
      const tangentY = dx / distance;
      moveWolf(wolf, tangentX * 0.7 - dx / distance * 0.3, tangentY * 0.7 - dy / distance * 0.3, TUNING.wolfSpeed, dt, world);
      continue;
    }
    if (wolf.state === 'stalk' && distance < 260) {
      wolf.state = 'charge';
      wolf.stateTimer = 2.5;
    }
    if (wolf.state === 'charge') {
      moveWolf(wolf, dx / distance, dy / distance, TUNING.wolfChargeSpeed, dt, world);
      if (distance < player.radius + 20 && wolf.biteTimer <= 0) {
        wolf.biteTimer = TUNING.wolfBiteCooldownSeconds;
        onBite(wolf);
      }
      if (wolf.stateTimer <= 0 || distance > 420) wolf.state = 'stalk';
    } else {
      // Stalk: close in slowly, pausing to sniff the air.
      const creep = wolf.stateTimer > 0 ? 0.35 : 1;
      moveWolf(wolf, dx / distance, dy / distance, TUNING.wolfSpeed * 0.55 * creep, dt, world);
      if (wolf.stateTimer <= -1.5) wolf.stateTimer = rangeRandom(world.rng, 1, 2.5);
    }
  }
  // Wolves that fled past the vale's edge, or died, leave the pack.
  const before = pack.wolves.length;
  pack.wolves = pack.wolves.filter((wolf) => wolf.hp > 0);
  const slain = before - pack.wolves.length;
  if (slain > 0) onRepelled(slain);
}

function moveWolf(wolf, dirX, dirY, speed, dt, world) {
  const nextX = wolf.x + dirX * speed * dt;
  const nextY = wolf.y + dirY * speed * dt;
  // A palisade stops a wolf: slide along it, never through it.
  const blocker = structuresBlock(world, nextX, nextY, 18);
  if (blocker) {
    const pushX = nextX - blocker.x;
    const pushY = nextY - blocker.y;
    const length = Math.hypot(pushX, pushY) || 1;
    wolf.x = blocker.x + (pushX / length) * (TUNING.wallBlockRadius + 18);
    wolf.y = blocker.y + (pushY / length) * (TUNING.wallBlockRadius + 18);
    return;
  }
  wolf.x = Math.max(20, Math.min(TUNING.worldWidth - 20, nextX));
  wolf.y = Math.max(20, Math.min(TUNING.worldHeight - 20, nextY));
}

export function hurtWolf(wolf, damage) {
  wolf.hp -= damage;
  wolf.flashTimer = 0.15;
  if (wolf.hp > 0) {
    wolf.state = 'flee';
    wolf.stateTimer = 1.2;
  }
}

export function wolvesNearPlayer(pack, player, radius) {
  return pack.wolves.filter((wolf) => Math.hypot(wolf.x - player.x, wolf.y - player.y) < radius);
}
