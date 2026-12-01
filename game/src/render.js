// Emberfall Vale — everything the eye sees: the camera, the vale, the player,
// the wolves, the firelight that keeps the night back, the rain, and the HUD
// drawn in the same wood-and-ember art as the world.
import { TUNING, COLORS, RECIPES } from './config.js';
import { darknessOf, phaseOf, sunlightColor, nearestCampfire } from './world.js';
import { INVENTORY_SLOTS } from './inventory.js';
import { campfireFuelPercent } from './crafting.js';

export function createCamera(viewWidth, viewHeight) {
  return { x: 0, y: 0, viewWidth, viewHeight };
}

export function updateCamera(camera, targetX, targetY, viewWidth, viewHeight) {
  camera.viewWidth = viewWidth;
  camera.viewHeight = viewHeight;
  camera.x = Math.max(0, Math.min(TUNING.worldWidth - viewWidth, targetX - viewWidth / 2));
  camera.y = Math.max(0, Math.min(TUNING.worldHeight - viewHeight, targetY - viewHeight / 2));
}

function drawGround(ctx, world, camera) {
  const sun = sunlightColor(world);
  ctx.fillStyle = `rgb(${Math.round(74 * (sun.r / 255) + 20)}, ${Math.round(112 * (sun.g / 255) + 18)}, ${Math.round(48 * (sun.b / 255) + 12)})`;
  ctx.fillRect(0, 0, camera.viewWidth, camera.viewHeight);
  // Soft meadow patches, fixed to the world so they never swim with the camera.
  const patchSeed = world.seed;
  for (let i = 0; i < 40; i++) {
    const px = ((i * 373 + patchSeed * 97) % TUNING.worldWidth) - camera.x;
    const py = ((i * 211 + patchSeed * 53) % TUNING.worldHeight) - camera.y;
    if (px < -160 || px > camera.viewWidth + 160 || py < -160 || py > camera.viewHeight + 160) continue;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,200,0.05)';
    ctx.beginPath();
    ctx.ellipse(px, py, 120 + (i % 5) * 22, 80 + (i % 3) * 18, (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // The old camp clearing at the vale's heart: worn earth where fires are built.
  const clearingX = TUNING.worldWidth / 2 - camera.x;
  const clearingY = TUNING.worldHeight / 2 - camera.y;
  ctx.fillStyle = 'rgba(138,111,69,0.35)';
  ctx.beginPath();
  ctx.ellipse(clearingX, clearingY, 220, 160, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawNode(ctx, node, camera, time) {
  const x = node.x - camera.x;
  const y = node.y - camera.y;
  if (x < -60 || x > camera.viewWidth + 60 || y < -80 || y > camera.viewHeight + 60) return;
  const sway = Math.sin(time * 0.8 + node.sway) * 2;
  if (node.kind === 'tree') {
    ctx.fillStyle = COLORS.trunk;
    ctx.fillRect(x - 5, y - 6, 10, 26);
    const canopy = node.hp > 0 ? COLORS.canopy : '#3a4a2a';
    ctx.fillStyle = canopy;
    ctx.beginPath();
    ctx.arc(x + sway, y - 26, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.canopyLight;
    ctx.beginPath();
    ctx.arc(x - 8 + sway, y - 34, 15, 0, Math.PI * 2);
    ctx.fill();
    if (node.hp < node.maxHp) {
      ctx.fillStyle = '#f2e3c0';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`${node.hp}/${node.maxHp}`, x - 12, y - 56);
    }
  } else if (node.kind === 'rock') {
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.moveTo(x - 22, y + 8);
    ctx.lineTo(x - 12, y - 16);
    ctx.lineTo(x + 8, y - 20);
    ctx.lineTo(x + 22, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(x - 16, y + 4);
    ctx.lineTo(x - 10, y - 12);
    ctx.lineTo(x + 6, y - 14);
    ctx.lineTo(x + 16, y + 2);
    ctx.closePath();
    ctx.fill();
    if (node.hp < node.maxHp) {
      ctx.fillStyle = '#f2e3c0';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`${node.hp}/${node.maxHp}`, x - 12, y - 28);
    }
  } else if (node.kind === 'bush') {
    ctx.fillStyle = node.hp > 0 ? COLORS.bush : '#4a5d3a';
    ctx.beginPath();
    ctx.arc(x - 10, y, 14, 0, Math.PI * 2);
    ctx.arc(x + 10, y - 2, 14, 0, Math.PI * 2);
    ctx.arc(x, y - 10, 14, 0, Math.PI * 2);
    ctx.fill();
    if (node.hp > 0) {
      ctx.fillStyle = COLORS.berry;
      for (let i = 0; i < node.hp * 2; i++) {
        const bx = x - 14 + ((i * 11) % 28);
        const by = y - 12 + ((i * 7) % 14);
        ctx.beginPath();
        ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (node.kind === 'flower') {
    const petalColors = ['#e86aa8', '#f2e3c0', '#c9a0ff'];
    ctx.strokeStyle = '#2f6b2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + sway, y - 12);
    ctx.stroke();
    ctx.fillStyle = petalColors[node.petal] ?? '#e86aa8';
    ctx.beginPath();
    ctx.arc(x + sway, y - 14, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (node.kind === 'tuft') {
    ctx.strokeStyle = 'rgba(20,60,20,0.7)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 4, y);
      ctx.lineTo(x + i * 4 + sway, y - 10 - Math.abs(i) * 2);
      ctx.stroke();
    }
  }
}

function drawStructure(ctx, structure, camera, time) {
  const x = structure.x - camera.x;
  const y = structure.y - camera.y;
  if (x < -220 || x > camera.viewWidth + 220 || y < -220 || y > camera.viewHeight + 220) return;
  if (structure.kind === 'campfire') {
    // Stone ring.
    ctx.fillStyle = COLORS.rockDark;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 24, y + Math.sin(a) * 18, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (structure.fuel > 0) {
      const flicker = 1 + structure.flicker * 0.25 + Math.sin(time * 11) * 0.08;
      // Flame: three stacked teardrops, core brightest.
      ctx.fillStyle = COLORS.fireEdge;
      ctx.beginPath();
      ctx.ellipse(x, y - 10 * flicker, 13 * flicker, 20 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.fireMid;
      ctx.beginPath();
      ctx.ellipse(x, y - 8 * flicker, 9 * flicker, 14 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.fireCore;
      ctx.beginPath();
      ctx.ellipse(x, y - 5 * flicker, 5 * flicker, 9 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      // Fuel gauge: a small ember bar under the fire.
      const fuel = campfireFuelPercent(structure);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 22, y + 26, 44, 6);
      ctx.fillStyle = fuel > 0.3 ? COLORS.fireMid : '#e2481f';
      ctx.fillRect(x - 21, y + 27, 42 * fuel, 4);
    } else {
      // Cold fire: grey ash and crossed logs, waiting for wood.
      ctx.strokeStyle = '#3a2a1a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x - 12, y - 4);
      ctx.lineTo(x + 12, y + 4);
      ctx.moveTo(x + 12, y - 4);
      ctx.lineTo(x - 12, y + 4);
      ctx.stroke();
      ctx.fillStyle = '#f2e3c0';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('cold — press F to feed wood', x - 62, y + 40);
    }
  } else if (structure.kind === 'wall') {
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(x - 24, y - 14, 48, 28);
    ctx.fillStyle = '#8a6f45';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(x + i * 10 - 3, y - 18, 6, 36);
    }
    ctx.fillStyle = '#5d4023';
    ctx.fillRect(x - 24, y - 4, 48, 4);
  }
}

function drawPlayer(ctx, player, camera, time) {
  const x = player.x - camera.x;
  const y = player.y - camera.y;
  const bob = player.moving ? Math.sin(player.walkPhase) * 2 : Math.sin(time * 2) * 0.8;
  ctx.save();
  ctx.translate(x, y + bob * 0.4);
  if (player.hurtTimer > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = COLORS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(12, 12);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  // Hood and face shadow.
  ctx.fillStyle = COLORS.playerHood;
  ctx.beginPath();
  ctx.arc(0, -12, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d8a0';
  ctx.beginPath();
  ctx.arc(0, -11, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Axe, swung toward the mouse.
  const swing = player.swingTimer > 0 ? Math.sin((1 - player.swingTimer / TUNING.swingCooldownSeconds) * Math.PI) * 0.9 : 0;
  const axeAngle = player.facing + swing;
  ctx.save();
  ctx.rotate(axeAngle);
  ctx.strokeStyle = '#8a6f45';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(24, 0);
  ctx.stroke();
  ctx.fillStyle = '#c9c9d1';
  ctx.beginPath();
  ctx.moveTo(24, -7);
  ctx.lineTo(32, 0);
  ctx.lineTo(24, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawWolf(ctx, wolf, camera, time, night) {
  const x = wolf.x - camera.x;
  const y = wolf.y - camera.y;
  if (x < -60 || x > camera.viewWidth + 60 || y < -60 || y > camera.viewHeight + 60) return;
  const run = wolf.state === 'charge' ? Math.sin(time * 14) * 3 : Math.sin(time * 4 + wolf.phase) * 1.5;
  ctx.save();
  ctx.translate(x, y + run * 0.3);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = wolf.flashTimer > 0 ? '#e8e8e8' : COLORS.wolfFur;
  // Body, head, ears, tail — a wolf reads as a wolf from any angle.
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  const faceX = wolf.state === 'charge' ? 20 : 16;
  ctx.beginPath();
  ctx.arc(faceX, -4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(faceX - 6, -11);
  ctx.lineTo(faceX - 3, -18);
  ctx.lineTo(faceX, -11);
  ctx.moveTo(faceX + 2, -11);
  ctx.lineTo(faceX + 5, -18);
  ctx.lineTo(faceX + 8, -11);
  ctx.fill();
  ctx.strokeStyle = wolf.flashTimer > 0 ? '#e8e8e8' : COLORS.wolfDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.quadraticCurveTo(-30, -8 + run, -28, 4);
  ctx.stroke();
  // Eyes glow after dark: the player sees the danger before it arrives.
  ctx.fillStyle = night ? '#ffd23e' : '#1a1a1a';
  ctx.beginPath();
  ctx.arc(faceX + 4, -6, 2.2, 0, Math.PI * 2);
  ctx.arc(faceX + 8, -5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (wolf.hp < TUNING.wolfHealth) {
    ctx.fillStyle = '#f2e3c0';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`${wolf.hp}/${TUNING.wolfHealth}`, -12, -24);
  }
  ctx.restore();
}

let darknessCanvas = null;

function drawFirelight(ctx, world, player, camera, time) {
  // Night darkness, then warm holes of light punched through it. The darkness
  // lives on its own offscreen canvas: punching holes with destination-out
  // must erase only the dark, never the fire and the wanderer beneath it.
  const darkness = darknessOf(world);
  if (darkness <= 0.01) return;
  if (!darknessCanvas) darknessCanvas = document.createElement('canvas');
  const viewWidth = camera.viewWidth;
  const viewHeight = camera.viewHeight;
  if (darknessCanvas.width !== Math.ceil(viewWidth) || darknessCanvas.height !== Math.ceil(viewHeight)) {
    darknessCanvas.width = Math.ceil(viewWidth);
    darknessCanvas.height = Math.ceil(viewHeight);
  }
  const dark = darknessCanvas.getContext('2d');
  dark.clearRect(0, 0, viewWidth, viewHeight);
  dark.fillStyle = `rgba(6,10,28,${darkness})`;
  dark.fillRect(0, 0, viewWidth, viewHeight);
  dark.globalCompositeOperation = 'destination-out';
  const lights = [];
  for (const structure of world.structures) {
    if (structure.kind === 'campfire' && structure.fuel > 0) {
      lights.push({ x: structure.x - camera.x, y: structure.y - camera.y, r: TUNING.campfireLightRadius * (1 + Math.sin(time * 9 + structure.flicker * 6) * 0.04) });
    }
  }
  if (player.torchLit) lights.push({ x: player.x - camera.x, y: player.y - camera.y, r: TUNING.torchLightRadius });
  for (const light of lights) {
    const gradient = dark.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
    gradient.addColorStop(0, 'rgba(0,0,0,0.95)');
    gradient.addColorStop(0.6, 'rgba(0,0,0,0.55)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    dark.fillStyle = gradient;
    dark.beginPath();
    dark.arc(light.x, light.y, light.r, 0, Math.PI * 2);
    dark.fill();
  }
  dark.globalCompositeOperation = 'source-over';
  ctx.drawImage(darknessCanvas, 0, 0, viewWidth, viewHeight);
  // Warm tint inside the light, drawn additively.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const structure of world.structures) {
    if (structure.kind === 'campfire' && structure.fuel > 0) {
      const x = structure.x - camera.x;
      const y = structure.y - camera.y;
      const gradient = ctx.createRadialGradient(x, y, 5, x, y, TUNING.campfireLightRadius * 0.8);
      gradient.addColorStop(0, 'rgba(255,170,60,0.20)');
      gradient.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, TUNING.campfireLightRadius * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawRain(ctx, world, camera) {
  if (!world.raining) return;
  ctx.strokeStyle = 'rgba(180,200,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const drop of world.rainDrops) {
    ctx.moveTo(drop.x, drop.y);
    ctx.lineTo(drop.x - 6, drop.y + 16);
  }
  ctx.stroke();
  void camera;
}

function drawFloaters(ctx, world, camera) {
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x - camera.x, floater.y - camera.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawParticles(ctx, world, camera) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life * 1.6);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - camera.x - particle.size / 2, particle.y - camera.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
}

function drawFireflies(ctx, world, camera, time) {
  if (phaseOf(world) === 'day') return;
  for (const fly of world.fireflies) {
    const x = fly.x - camera.x;
    const y = fly.y - camera.y;
    if (x < 0 || x > camera.viewWidth || y < 0 || y > camera.viewHeight) continue;
    const glow = 0.4 + 0.6 * Math.abs(Math.sin(time * 2 + fly.phase));
    ctx.fillStyle = `rgba(220,255,120,${glow * 0.8})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuildGhost(ctx, game, camera) {
  if (!game.buildMode) return;
  const mouse = { x: game.input.mouseX + camera.x, y: game.input.mouseY + camera.y };
  const affordable = game.buildMode === 'campfire'
    ? (game.player.inventory.wood >= RECIPES.campfire.wood && game.player.inventory.stone >= RECIPES.campfire.stone)
    : game.player.inventory.wood >= RECIPES.wall.wood;
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = affordable ? '#7dff8a' : '#ff6b5e';
  if (game.buildMode === 'campfire') {
    ctx.beginPath();
    ctx.arc(mouse.x - camera.x, mouse.y - camera.y, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(mouse.x - camera.x - 24, mouse.y - camera.y - 14, 48, 28);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f2e3c0';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Click to place ${game.buildMode === 'campfire' ? 'campfire' : 'palisade'} — right-click to cancel`, mouse.x - camera.x - 130, mouse.y - camera.y - 34);
}

function bar(ctx, x, y, width, height, fraction, fillColor, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 2, y - 2, width + 4, height + 4, 6);
  ctx.fill();
  ctx.fillStyle = '#2a1c0e';
  roundRect(ctx, x, y, width, height, 5);
  ctx.fill();
  ctx.fillStyle = fillColor;
  if (fraction > 0) {
    roundRect(ctx, x, y, Math.max(6, width * fraction), height, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(label, x + 8, y + height - 5);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawHud(ctx, game, camera) {
  const { player, world } = game;
  const width = camera.viewWidth;
  const height = camera.viewHeight;
  // Top-left: health and hunger, big enough to read at contact-sheet size.
  ctx.fillStyle = 'rgba(61,42,23,0.85)';
  roundRect(ctx, 14, 12, 300, 86, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudWoodEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 14, 12, 300, 86, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudParchment;
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('EMBERFALL VALE', 26, 32);
  bar(ctx, 26, 40, 276, 16, player.health / TUNING.maxHealth, '#c0392b', `❤ ${Math.ceil(player.health)}`);
  bar(ctx, 26, 62, 276, 16, player.hunger / TUNING.maxHunger, '#e67e22', `🍖 ${Math.ceil(player.hunger)}`);

  // Top-right: day, time of day, and the night's warning.
  const phase = phaseOf(world);
  const phaseLabel = phase === 'day' ? '☀ Day' : phase === 'dusk' ? '🌇 Dusk' : phase === 'night' ? '🌙 Night' : '🌅 Dawn';
  ctx.fillStyle = 'rgba(61,42,23,0.85)';
  roundRect(ctx, width - 264, 12, 250, 86, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudWoodEdge;
  roundRect(ctx, width - 264, 12, 250, 86, 10);
  ctx.stroke();
  ctx.fillStyle = COLORS.hudParchment;
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Day ${world.day} of ${TUNING.nightsToWin + 1} — ${phaseLabel}`, width - 252, 34);
  ctx.font = '13px sans-serif';
  const dayProgress = Math.round(world.timeOfDay * 100);
  ctx.fillText(phase === 'night' ? 'Wolves hunt tonight.' : phase === 'dusk' ? 'Night is coming!' : `Daylight ${dayProgress}% — gather!`, width - 252, 56);
  // Sun/moon arc across the panel: dawn at the left horizon, dusk at the right.
  ctx.strokeStyle = 'rgba(242,227,192,0.4)';
  ctx.beginPath();
  ctx.arc(width - 140, 84, 22, Math.PI, 0);
  ctx.stroke();
  const arcAngle = Math.PI - world.timeOfDay * Math.PI;
  const orbX = width - 140 + Math.cos(arcAngle) * 22;
  const orbY = 84 - Math.sin(arcAngle) * 22;
  ctx.fillStyle = phase === 'night' || phase === 'dusk' ? '#f2e3c0' : '#ffd23e';
  ctx.beginPath();
  ctx.arc(orbX, orbY, 6, 0, Math.PI * 2);
  ctx.fill();

  // Top-center: the objective, always visible.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const objective = world.day > TUNING.nightsToWin
    ? 'You survived the Vale!'
    : `Survive ${TUNING.nightsToWin} nights — ${TUNING.nightsToWin - world.day + 1} night${TUNING.nightsToWin - world.day + 1 === 1 ? '' : 's'} to go`;
  const objectiveWidth = ctx.measureText(objective).width + 28;
  roundRect(ctx, width / 2 - objectiveWidth / 2, 12, objectiveWidth, 30, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.hudParchment;
  ctx.fillText(objective, width / 2, 32);
  ctx.textAlign = 'left';

  // Bottom: inventory slots with counts, and the craft keys.
  const slotSize = 64;
  const gap = 10;
  const totalWidth = INVENTORY_SLOTS.length * slotSize + (INVENTORY_SLOTS.length - 1) * gap;
  const startX = (width - totalWidth) / 2;
  const slotY = height - slotSize - 16;
  INVENTORY_SLOTS.forEach((slot, i) => {
    const x = startX + i * (slotSize + gap);
    ctx.fillStyle = 'rgba(61,42,23,0.88)';
    roundRect(ctx, x, slotY, slotSize, slotSize, 8);
    ctx.fill();
    ctx.strokeStyle = COLORS.hudWoodEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, slotY, slotSize, slotSize, 8);
    ctx.stroke();
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(slot.icon, x + slotSize / 2, slotY + 32);
    ctx.font = 'bold 15px sans-serif';
    ctx.fillStyle = COLORS.hudParchment;
    ctx.fillText(String(player.inventory[slot.key] ?? 0), x + slotSize / 2, slotY + 54);
    ctx.textAlign = 'left';
  });
  // Craft bar: what each key builds, with its cost.
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const craftText = '[1] Eat berry  [Q] Eat meal  [2] Cook meal at fire  [3] Campfire (5🪵 3🪨)  [4] Palisade (4🪵)  [5] Torch (2🪵)  [F] Feed fire  —  WASD move, click to chop & fight';
  const craftWidth = ctx.measureText(craftText).width + 24;
  roundRect(ctx, width / 2 - craftWidth / 2, slotY - 30, craftWidth, 22, 7);
  ctx.fill();
  ctx.fillStyle = COLORS.hudParchment;
  ctx.textAlign = 'center';
  ctx.fillText(craftText, width / 2, slotY - 15);
  ctx.textAlign = 'left';

  if (world.raining) {
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#bcd2ff';
    ctx.fillText('🌧 Rain — your fire burns twice as fast', 26, 116);
  }
  if (game.buildMode) {
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#7dff8a';
    ctx.fillText(`Placing ${game.buildMode === 'campfire' ? 'campfire' : 'palisade'} — click the ground, right-click to cancel`, 26, 138);
  }
}

function drawOverlay(ctx, game, camera) {
  const { width, height } = { width: camera.viewWidth, height: camera.viewHeight };
  ctx.fillStyle = 'rgba(6,12,8,0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  if (game.state === 'title') {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('EMBERFALL VALE', width / 2, height / 2 - 120);
    ctx.fillStyle = COLORS.hudParchment;
    ctx.font = '20px sans-serif';
    ctx.fillText('A forest vale. Three nights. One fire between you and the wolves.', width / 2, height / 2 - 78);
    ctx.font = '17px sans-serif';
    ctx.fillText('WASD move  •  Click to chop, mine, pick and fight', width / 2, height / 2 - 30);
    ctx.fillText('Gather wood, stone and berries — build a campfire and a palisade before dark.', width / 2, height / 2 - 2);
    ctx.fillText('Eat berries to hold hunger back. Cook meals at the fire to heal.', width / 2, height / 2 + 26);
    ctx.fillText('Wolves will not cross firelight. Feed the fire with wood — rain burns it faster.', width / 2, height / 2 + 54);
    ctx.fillStyle = '#7dff8a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Click to begin — survive three nights', width / 2, height / 2 + 108);
  } else if (game.state === 'won') {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('THE VALE ENDURES', width / 2, height / 2 - 60);
    ctx.fillStyle = COLORS.hudParchment;
    ctx.font = '20px sans-serif';
    ctx.fillText(`You survived ${TUNING.nightsToWin} nights. The wolves keep their distance now.`, width / 2, height / 2 - 16);
    ctx.fillText(`Gathered ${game.player.gathered} resources  •  Built ${game.player.built} things  •  Repelled ${game.player.wolvesRepelled} wolves`, width / 2, height / 2 + 18);
    ctx.fillStyle = '#7dff8a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R to play again', width / 2, height / 2 + 66);
  } else if (game.state === 'lost') {
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('THE VALE CLAIMS YOU', width / 2, height / 2 - 60);
    ctx.fillStyle = COLORS.hudParchment;
    ctx.font = '20px sans-serif';
    ctx.fillText(`You fell on day ${game.world.day}, ${phaseOf(game.world)} — the fire burns on without you.`, width / 2, height / 2 - 16);
    ctx.fillText(`Gathered ${game.player.gathered} resources  •  Built ${game.player.built} things  •  Repelled ${game.player.wolvesRepelled} wolves`, width / 2, height / 2 + 18);
    ctx.fillStyle = '#7dff8a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Press R to try again', width / 2, height / 2 + 66);
  }
  ctx.textAlign = 'left';
}

export function renderGame(ctx, game, time) {
  const { world, player, pack, camera } = game;
  const night = phaseOf(world) === 'night' || phaseOf(world) === 'dusk';
  ctx.clearRect(0, 0, camera.viewWidth, camera.viewHeight);
  drawGround(ctx, world, camera);
  // Draw order: ground details, structures, nodes, wolves, player, weather, light, HUD.
  for (const node of world.nodes) {
    if (node.kind === 'tuft' || node.kind === 'flower') drawNode(ctx, node, camera, time);
  }
  for (const structure of world.structures) drawStructure(ctx, structure, camera, time);
  const sorted = [...world.nodes].filter((n) => n.kind !== 'tuft' && n.kind !== 'flower').sort((a, b) => a.y - b.y);
  for (const node of sorted) drawNode(ctx, node, camera, time);
  for (const wolf of pack.wolves) drawWolf(ctx, wolf, camera, time, night);
  drawPlayer(ctx, player, camera, time);
  drawParticles(ctx, world, camera);
  drawFloaters(ctx, world, camera);
  drawFireflies(ctx, world, camera, time);
  drawRain(ctx, world, camera);
  drawBuildGhost(ctx, game, camera);
  drawFirelight(ctx, world, player, camera, time);
  drawHud(ctx, game, camera);
  if (game.state !== 'playing') drawOverlay(ctx, game, camera);
}
