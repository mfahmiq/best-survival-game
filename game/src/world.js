// Emberfall Vale — the world: terrain, resource nodes, the day-night clock and
// the weather. Everything the player gathers, builds on and hides from lives here.
import { TUNING } from './config.js';
import { mulberry32, rangeRandom, randomInt } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    day: 1,
    timeOfDay: 0.08, // 0 = dawn, 1 = next dawn
    elapsed: 0,
    raining: false,
    rainTimer: 0,
    rainDrops: [],
    nodes: [],
    structures: [],
    floaters: [],
    particles: [],
    fireflies: [],
  };
  generateVale(world);
  return world;
}

function scatterPosition(world, margin = 90) {
  const { rng } = world;
  return {
    x: rangeRandom(rng, margin, TUNING.worldWidth - margin),
    y: rangeRandom(rng, margin, TUNING.worldHeight - margin),
  };
}

function generateVale(world) {
  const { rng } = world;
  // A ring of old pines marks the vale's edge; the middle stays open for the camp.
  for (let i = 0; i < 46; i++) {
    const p = scatterPosition(world, 60);
    world.nodes.push({ kind: 'tree', x: p.x, y: p.y, hp: TUNING.treeChops, maxHp: TUNING.treeChops, radius: 24, sway: rng() * Math.PI * 2, regrow: 0 });
  }
  for (let i = 0; i < 22; i++) {
    const p = scatterPosition(world, 80);
    world.nodes.push({ kind: 'rock', x: p.x, y: p.y, hp: TUNING.rockChops, maxHp: TUNING.rockChops, radius: 22, sway: rng() * Math.PI * 2, regrow: 0 });
  }
  for (let i = 0; i < 18; i++) {
    const p = scatterPosition(world, 80);
    world.nodes.push({ kind: 'bush', x: p.x, y: p.y, hp: TUNING.bushPicks, maxHp: TUNING.bushPicks, radius: 20, sway: rng() * Math.PI * 2, regrow: 0 });
  }
  for (let i = 0; i < 60; i++) {
    const p = scatterPosition(world, 50);
    world.nodes.push({ kind: 'flower', x: p.x, y: p.y, hp: 0, maxHp: 0, radius: 8, sway: rng() * Math.PI * 2, regrow: 0, petal: randomInt(rng, 0, 2) });
  }
  for (let i = 0; i < 90; i++) {
    const p = scatterPosition(world, 40);
    world.nodes.push({ kind: 'tuft', x: p.x, y: p.y, hp: 0, maxHp: 0, radius: 6, sway: rng() * Math.PI * 2, regrow: 0 });
  }
  for (let i = 0; i < 26; i++) {
    world.fireflies.push({ x: rangeRandom(rng, 100, TUNING.worldWidth - 100), y: rangeRandom(rng, 100, TUNING.worldHeight - 100), phase: rng() * Math.PI * 2, speed: rangeRandom(rng, 0.3, 0.9) });
  }
}

export function phaseOf(world) {
  const t = world.timeOfDay;
  if (t < TUNING.dayFraction) return 'day';
  if (t < TUNING.duskFraction) return 'dusk';
  if (t < TUNING.nightFraction) return 'night';
  return 'dawn';
}

export function isNight(world) {
  const phase = phaseOf(world);
  return phase === 'night' || phase === 'dusk';
}

export function darknessOf(world) {
  const t = world.timeOfDay;
  if (t < TUNING.dayFraction - 0.06) return 0;
  if (t < TUNING.dayFraction) return (t - (TUNING.dayFraction - 0.06)) / 0.06 * 0.25;
  if (t < TUNING.duskFraction) return 0.25 + ((t - TUNING.dayFraction) / (TUNING.duskFraction - TUNING.dayFraction)) * 0.33;
  if (t < TUNING.nightFraction) return 0.58;
  return 0.58 - ((t - TUNING.nightFraction) / (1 - TUNING.nightFraction)) * 0.58;
}

export function sunlightColor(world) {
  const phase = phaseOf(world);
  if (phase === 'dusk') return { r: 255, g: 140, b: 60 };
  if (phase === 'dawn') return { r: 255, g: 180, b: 110 };
  if (phase === 'night') return { r: 40, g: 60, b: 140 };
  return { r: 255, g: 244, b: 200 };
}

export function updateWorld(world, dt) {
  world.elapsed += dt;
  const before = world.timeOfDay;
  world.timeOfDay += dt / TUNING.dayLengthSeconds;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
  }
  const crossedDawn = before > 0.9 && world.timeOfDay < 0.1;
  // Rain comes and goes on its own schedule.
  if (!world.raining) {
    if (world.rng() < TUNING.rainChancePerSecond * dt * 60) {
      world.raining = true;
      world.rainTimer = TUNING.rainDurationSeconds;
      for (let i = 0; i < 130; i++) world.rainDrops.push({ x: world.rng() * 1400, y: world.rng() * 800, speed: rangeRandom(world.rng, 500, 800) });
    }
  } else {
    world.rainTimer -= dt;
    if (world.rainTimer <= 0) world.raining = false;
  }
  if (world.raining) {
    for (const drop of world.rainDrops) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.25 * dt;
      if (drop.y > 820) {
        drop.y = -20;
        drop.x = world.rng() * 1500;
      }
    }
  }
  // Campfires burn down; rain eats their fuel twice as fast.
  for (const structure of world.structures) {
    if (structure.kind === 'campfire') {
      structure.fuel -= dt * (world.raining ? TUNING.rainFireDrainMultiplier : 1);
      if (structure.fuel < 0) structure.fuel = 0;
      structure.flicker = world.rng();
    }
  }
  // Harvested nodes grow back where they stood.
  for (const node of world.nodes) {
    if (node.hp <= 0 && node.maxHp > 0) {
      node.regrow += dt;
      if (node.regrow >= TUNING.nodeRegrowSeconds) {
        node.hp = node.maxHp;
        node.regrow = 0;
      }
    }
  }
  // Floating pickup text drifts up and fades.
  for (const floater of world.floaters) {
    floater.y -= 28 * dt;
    floater.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const fly of world.fireflies) {
    fly.phase += dt * fly.speed;
    fly.x += Math.sin(fly.phase * 0.7) * 12 * dt;
    fly.y += Math.cos(fly.phase * 0.5) * 10 * dt;
  }
  return { crossedDawn };
}

export function addFloater(world, x, y, text, color = '#f2e3c0') {
  world.floaters.push({ x, y, text, color, life: 1.1 });
}

export function burstParticles(world, x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = rangeRandom(world.rng, 30, 120);
    world.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30, life: rangeRandom(world.rng, 0.3, 0.7), color, size: rangeRandom(world.rng, 2, 5) });
  }
}

export function nearestNode(world, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const node of world.nodes) {
    if (node.hp <= 0 || node.maxHp === 0) continue;
    const dx = node.x - x;
    const dy = node.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = node;
    }
  }
  return best;
}

export function nearestCampfire(world, x, y, maxDistance = Infinity) {
  let best = null;
  let bestDistance = maxDistance;
  for (const structure of world.structures) {
    if (structure.kind !== 'campfire' || structure.fuel <= 0) continue;
    const distance = Math.hypot(structure.x - x, structure.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = structure;
    }
  }
  return best;
}

export function litRadiusAt(world, x, y) {
  // How much firelight reaches a point: campfires and torches both count.
  let light = 0;
  for (const structure of world.structures) {
    if (structure.kind !== 'campfire' || structure.fuel <= 0) continue;
    const distance = Math.hypot(structure.x - x, structure.y - y);
    if (distance < TUNING.campfireLightRadius) light = Math.max(light, 1 - distance / TUNING.campfireLightRadius);
  }
  return light;
}

export function structuresBlock(world, x, y, radius) {
  for (const structure of world.structures) {
    if (structure.kind !== 'wall') continue;
    if (Math.hypot(structure.x - x, structure.y - y) < TUNING.wallBlockRadius + radius) return structure;
  }
  return null;
}
