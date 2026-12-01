// Emberfall Vale — the boot and the game loop. It wires input, world, player,
// wolves, crafting and rendering together, and owns the title / playing /
// won / lost state machine and the day-night survival rules.
import { TUNING } from './config.js';
import { createInput, endFrameInput } from './input.js';
import { createAudio, unlockAudio, playChop, playPickup, playCraft, playEat, playHurt, playWolfGrowl, playWolfDie, playDeny, playDawn, playWin, playLose, updateFireSound } from './audio.js';
import { createWorld, updateWorld, phaseOf, nearestNode, nearestCampfire, addFloater, burstParticles, structuresBlock } from './world.js';
import { createPlayer, movePlayer, updatePlayerNeeds, eatBerry, eatMeal, hurtPlayer, isDead, screenToWorld } from './player.js';
import { createWolfPack, spawnWolfPack, updateWolves, hurtWolf } from './creatures.js';
import { addToInventory } from './inventory.js';
import { craftTorch, cookMeal, placeCampfire, placeWall, feedCampfire } from './crafting.js';
import { createCamera, updateCamera, renderGame } from './render.js';
import { stageShot, readShotParam, readSeedParam } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const game = {
  state: 'title', // title | playing | won | lost
  world: createWorld(readSeedParam()),
  player: null,
  pack: createWolfPack(),
  camera: createCamera(window.innerWidth, window.innerHeight),
  input: createInput(canvas),
  audio: createAudio(),
  buildMode: null, // 'campfire' | 'wall' | null
  nightSpawnedForDay: 0,
  shotMode: false,
  time: 0,
};
game.player = createPlayer(TUNING.worldWidth / 2, TUNING.worldHeight / 2);

function resizeCanvas() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
  // Draw in zoomed logical units: the canvas stays full-window sharp while the
  // game world renders 1.35x larger, so the wanderer and the fire read clearly.
  ctx.setTransform(ratio * TUNING.viewZoom, 0, 0, ratio * TUNING.viewZoom, 0, 0);
  game.camera.viewWidth = window.innerWidth / TUNING.viewZoom;
  game.camera.viewHeight = window.innerHeight / TUNING.viewZoom;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function setStatus(text) {
  statusLine.textContent = text;
}

function startGame() {
  game.world = createWorld(readSeedParam());
  game.player = createPlayer(TUNING.worldWidth / 2, TUNING.worldHeight / 2);
  game.pack = createWolfPack();
  game.buildMode = null;
  game.nightSpawnedForDay = 0;
  game.input.clicked = false; // the click that started the game must not swing the axe
  game.state = 'playing';
  setStatus('Day 1. Gather wood, stone and berries before dark.');
}

function swingAxe() {
  const { player, world, input, audio } = game;
  if (player.swingTimer > 0) return;
  player.swingTimer = TUNING.swingCooldownSeconds;
  player.swingAngle = player.facing;
  const aimX = player.x + Math.cos(player.facing) * TUNING.swingRange;
  const aimY = player.y + Math.sin(player.facing) * TUNING.swingRange;
  // A wolf in range takes the hit instead of a tree.
  const wolf = game.pack.wolves.find((w) => Math.hypot(w.x - aimX, w.y - aimY) < 52);
  if (wolf) {
    hurtWolf(wolf, TUNING.axeDamage);
    burstParticles(world, wolf.x, wolf.y, '#e8e8e8', 10);
    playChop(audio);
    if (wolf.hp <= 0) {
      playWolfDie(audio);
      addFloater(world, wolf.x, wolf.y - 20, 'Wolf repelled!', '#7dff8a');
      player.wolvesRepelled += 1;
    }
    return;
  }
  const node = nearestNode(world, aimX, aimY, TUNING.swingRange);
  if (!node) {
    playChop(audio);
    return;
  }
  node.hp -= 1;
  player.gathered += 1;
  playChop(audio);
  if (node.kind === 'tree') {
    addToInventory(player.inventory, 'wood', 1);
    addFloater(world, node.x, node.y - 30, '+1 Wood', '#d8a05a');
    burstParticles(world, node.x, node.y, '#8a6f45', 8);
  } else if (node.kind === 'rock') {
    addToInventory(player.inventory, 'stone', 1);
    addFloater(world, node.x, node.y - 30, '+1 Stone', '#c9c9d1');
    burstParticles(world, node.x, node.y, '#8d8d94', 8);
  } else if (node.kind === 'bush') {
    addToInventory(player.inventory, 'berry', 1);
    addFloater(world, node.x, node.y - 30, '+1 Berry', '#ff8a7a');
    burstParticles(world, node.x, node.y, '#c0392b', 8);
  }
  if (node.hp <= 0) {
    node.regrow = 0;
    addFloater(world, node.x, node.y - 48, node.kind === 'tree' ? 'Tree felled' : node.kind === 'rock' ? 'Rock mined out' : 'Bush picked clean', '#f2e3c0');
  }
  playPickup(audio);
}

function tryBuildAt(mouseWorld) {
  const { player, world, audio } = game;
  if (!game.buildMode) return;
  const distance = Math.hypot(mouseWorld.x - player.x, mouseWorld.y - player.y);
  if (distance > 170) {
    addFloater(world, player.x, player.y - 40, 'Too far — build closer to camp', '#ff8a7a');
    playDeny(audio);
    return;
  }
  if (game.buildMode === 'campfire') {
    const fire = placeCampfire(player.inventory, world, mouseWorld.x, mouseWorld.y);
    if (fire) {
      player.built += 1;
      playCraft(audio);
      addFloater(world, fire.x, fire.y - 40, 'Campfire lit!', '#ffd23e');
      burstParticles(world, fire.x, fire.y, '#ff8c1a', 14);
    } else {
      playDeny(audio);
    }
  } else {
    const wall = placeWall(player.inventory, world, mouseWorld.x, mouseWorld.y);
    if (wall) {
      player.built += 1;
      playCraft(audio);
      addFloater(world, wall.x, wall.y - 30, 'Palisade raised!', '#7dff8a');
    } else {
      playDeny(audio);
    }
  }
  game.buildMode = null;
}

function collideWithWalls(player) {
  // Walls push the player out along the shortest exit, so movement slides.
  for (const structure of game.world.structures) {
    if (structure.kind !== 'wall') continue;
    const dx = player.x - structure.x;
    const dy = player.y - structure.y;
    const distance = Math.hypot(dx, dy);
    const minDistance = TUNING.wallBlockRadius + player.radius;
    if (distance < minDistance && distance > 0) {
      player.x = structure.x + (dx / distance) * minDistance;
      player.y = structure.y + (dy / distance) * minDistance;
    }
  }
}

function handleKeys() {
  const { input, player, world, audio } = game;
  for (const key of input.pressedKeys) {
    if (key === '1') {
      if (eatBerry(player)) {
        playEat(audio);
        addFloater(world, player.x, player.y - 40, '+18 Hunger', '#e67e22');
      } else playDeny(audio);
    } else if (key === '2') {
      const result = cookMeal(player.inventory, world, player);
      if (result === 'cooked') {
        playCraft(audio);
        addFloater(world, player.x, player.y - 40, 'Meal cooked!', '#ffd23e');
      } else if (result === 'no-fire') {
        playDeny(audio);
        addFloater(world, player.x, player.y - 40, 'Cook at a lit campfire', '#ff8a7a');
      } else {
        playDeny(audio);
        addFloater(world, player.x, player.y - 40, 'Need 3 berries', '#ff8a7a');
      }
    } else if (key === 'q') {
      if (eatMeal(player)) {
        playEat(audio);
        addFloater(world, player.x, player.y - 40, '+40 Hunger, +25 Health', '#7dff8a');
      } else playDeny(audio);
    } else if (key === '3') {
      game.buildMode = game.buildMode === 'campfire' ? null : 'campfire';
    } else if (key === '4') {
      game.buildMode = game.buildMode === 'wall' ? null : 'wall';
    } else if (key === '5') {
      if (craftTorch(player.inventory)) {
        player.torchLit = true;
        playCraft(audio);
        addFloater(world, player.x, player.y - 40, 'Torch lit!', '#ffd23e');
      } else playDeny(audio);
    } else if (key === 'f' || key === 'F') {
      const result = feedCampfire(player.inventory, world, player);
      if (result === 'fed') {
        playCraft(audio);
        addFloater(world, player.x, player.y - 40, 'Fire fed — burns longer', '#ffd23e');
      } else {
        playDeny(audio);
      }
    } else if (key === 'Escape') {
      game.buildMode = null;
    } else if ((key === 'r' || key === 'R') && (game.state === 'won' || game.state === 'lost')) {
      startGame();
    }
  }
  if (game.state === 'playing' && input.clicked) {
    const mouseWorld = screenToWorld(input, game.camera);
    if (game.buildMode) tryBuildAt(mouseWorld);
    else swingAxe();
  }
}

function updatePlaying(dt) {
  const { world, player, pack, input, audio } = game;
  const { crossedDawn } = updateWorld(world, dt);
  movePlayer(player, input, world, dt, game.camera);
  collideWithWalls(player);
  updatePlayerNeeds(player, world, dt);
  handleKeys();

  // Dusk brings the wolves: one pack per night, bigger each night.
  const phase = phaseOf(world);
  if (phase === 'dusk' && game.nightSpawnedForDay !== world.day) {
    game.nightSpawnedForDay = world.day;
    const count = TUNING.wolfSpawnPerNight + (world.day - 1);
    spawnWolfPack(pack, world, count);
    playWolfGrowl(audio);
    setStatus(`Night ${world.day} — ${count} wolves are hunting. Stay in the firelight!`);
    addFloater(world, player.x, player.y - 60, '🌙 The wolves are coming…', '#ff8a7a');
  }
  updateWolves(pack, world, player, dt, (wolf) => {
    if (hurtPlayer(player, TUNING.wolfBiteDamage)) {
      playHurt(audio);
      burstParticles(world, player.x, player.y, '#c0392b', 10);
      addFloater(world, player.x, player.y - 40, `-${TUNING.wolfBiteDamage} Health`, '#ff6b5e');
    }
    void wolf;
  }, (slain) => {
    player.wolvesRepelled += slain;
  });

  // Dawn after the third night is the win.
  if (crossedDawn && world.day > TUNING.nightsToWin) {
    game.state = 'won';
    playWin(audio);
    setStatus('You survived three nights. The vale endures.');
    return;
  }
  if (crossedDawn && world.day <= TUNING.nightsToWin) {
    playDawn(audio);
    setStatus(`Day ${world.day} — the wolves are gone. Gather and rebuild.`);
  }
  if (isDead(player)) {
    game.state = 'lost';
    playLose(audio);
    setStatus('You fell in the vale.');
    return;
  }
  const fire = nearestCampfire(world, player.x, player.y, 520);
  updateFireSound(audio, fire ? Math.hypot(fire.x - player.x, fire.y - player.y) : null);
  updateCamera(game.camera, player.x, player.y, game.camera.viewWidth, game.camera.viewHeight);
}

let lastTimestamp = 0;
function gameLoop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0);
  lastTimestamp = timestamp;
  game.time += dt;
  if (game.state === 'playing') updatePlaying(dt);
  else if (game.state === 'title') updateCamera(game.camera, TUNING.worldWidth / 2, TUNING.worldHeight / 2, game.camera.viewWidth, game.camera.viewHeight);
  renderGame(ctx, game, game.time / 1000);
  endFrameInput(game.input);
  requestAnimationFrame(gameLoop);
}

// First click unlocks audio and starts the game from the title screen.
canvas.addEventListener('mousedown', () => {
  unlockAudio(game.audio);
  if (game.state === 'title') startGame();
});

// A ?shot= URL skips the title and stages one exact moment for a screenshot.
const shot = readShotParam();
if (shot) {
  stageShot(game, shot);
  setStatus(`Emberfall Vale — ${shot} shot.`);
} else {
  setStatus('Emberfall Vale — click to begin.');
}
requestAnimationFrame(gameLoop);
