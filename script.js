const screens = {
  start: document.getElementById('startScreen'),
  game: document.getElementById('gameScreen'),
  clear: document.getElementById('clearScreen'),
  result: document.getElementById('resultScreen')
};

const boardEl = document.getElementById('board');
const levelLabel = document.getElementById('levelLabel');
const remainingCount = document.getElementById('remainingCount');
const progressFill = document.getElementById('progressFill');
const coinCount = document.getElementById('coinCount');
const comboBadge = document.getElementById('comboBadge');
const toast = document.getElementById('toast');
const rewardCoins = document.getElementById('rewardCoins');
const finalCoins = document.getElementById('finalCoins');
const finalTime = document.getElementById('finalTime');
const canvas = document.getElementById('confetti');
const ctx = canvas.getContext('2d');
const bestLevelEl = document.getElementById('bestLevel');
const rewardDetail = document.getElementById('rewardDetail');
const undoBtn = document.getElementById('undoBtn');
const hintBtn = document.getElementById('hintBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const pauseOverlay = document.getElementById('pauseOverlay');
const shopOverlay = document.getElementById('shopOverlay');
const shopCoinCount = document.getElementById('shopCoinCount');

const size = 5;
const colors = ['purple', 'cyan', 'gold', 'green', 'pink'];
const arrows = { up: '↑', down: '↓', left: '←', right: '→' };
const deltas = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const directionKeys = Object.keys(deltas);

const tutorialLevels = [
  [
    { x: 1, y: 1, d: 'up', c: 'purple' },
    { x: 3, y: 1, d: 'right', c: 'cyan' },
    { x: 2, y: 2, d: 'down', c: 'gold' },
    { x: 1, y: 3, d: 'left', c: 'green' }
  ],
  [
    { x: 1, y: 1, d: 'up', c: 'purple' },
    { x: 1, y: 2, d: 'up', c: 'green' },
    { x: 3, y: 1, d: 'right', c: 'cyan' },
    { x: 2, y: 1, d: 'right', c: 'pink' },
    { x: 2, y: 3, d: 'down', c: 'gold' },
    { x: 2, y: 2, d: 'down', c: 'purple' },
    { x: 0, y: 3, d: 'left', c: 'cyan' },
    { x: 4, y: 3, d: 'right', c: 'green' }
  ],
  [
    { x: 2, y: 0, d: 'up', c: 'cyan' },
    { x: 2, y: 1, d: 'up', c: 'purple' },
    { x: 0, y: 1, d: 'left', c: 'gold' },
    { x: 1, y: 1, d: 'left', c: 'pink' },
    { x: 4, y: 1, d: 'right', c: 'green' },
    { x: 3, y: 1, d: 'right', c: 'cyan' },
    { x: 0, y: 3, d: 'left', c: 'green' },
    { x: 1, y: 3, d: 'left', c: 'purple' },
    { x: 4, y: 3, d: 'right', c: 'pink' },
    { x: 3, y: 3, d: 'right', c: 'gold' },
    { x: 2, y: 4, d: 'down', c: 'cyan' },
    { x: 2, y: 3, d: 'down', c: 'purple' }
  ]
];

let currentLevel = 0;
let activeTiles = [];
let escaped = 0;
let coins = 0;
let combo = 0;
let startTime = Date.now();
let locked = false;
let moveHistory = [];
let shuffleSalt = 0;
let currentLevelData = [];
let currentLevelMeta = { mode: 'tutorial', difficulty: 'Tutorial', score: 0 };
let undoFreeAvailable = true;
let levelMistakes = 0;
let levelAidUses = 0;
let paidToolsUsed = 0;
let levelBestCombo = 0;

function show(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

function isTutorialLevel() {
  return currentLevel < tutorialLevels.length;
}

function getToolCost(tool) {
  if (isTutorialLevel()) return 0;
  if (tool === 'undo') return undoFreeAvailable ? 0 : 10;
  if (tool === 'hint') return 25;
  if (tool === 'shuffle') return 50;
  return 0;
}

function formatCost(cost) {
  return cost === 0 ? 'FREE' : `${cost} coins`;
}

function updateToolHud() {
  const costs = {
    undo: getToolCost('undo'),
    hint: getToolCost('hint'),
    shuffle: getToolCost('shuffle')
  };
  undoBtn.innerHTML = `<span>↶</span><b>UNDO</b><small>${formatCost(costs.undo)}</small>`;
  hintBtn.innerHTML = `<span>💡</span><b>HINT</b><small>${formatCost(costs.hint)}</small>`;
  shuffleBtn.innerHTML = `<span>⇄</span><b>SHUFFLE</b><small>${formatCost(costs.shuffle)}</small>`;
  [
    [undoBtn, costs.undo],
    [hintBtn, costs.hint],
    [shuffleBtn, costs.shuffle]
  ].forEach(([btn, cost]) => {
    btn.classList.toggle('free', cost === 0);
    btn.classList.toggle('paid', cost > 0);
    btn.classList.toggle('disabled', cost > coins);
  });
}

function spendCoins(cost, label) {
  if (cost <= 0) return true;
  if (coins < cost) {
    showToast(`Need ${cost} coins`);
    updateToolHud();
    return false;
  }
  coins -= cost;
  paidToolsUsed++;
  updateHud();
  showToast(`${label} -${cost}`);
  return true;
}

function openPause() {
  if (!screens.game.classList.contains('active')) return;
  pauseOverlay.classList.add('active');
  pauseOverlay.setAttribute('aria-hidden', 'false');
  document.getElementById('app').classList.add('paused');
}

function closePause() {
  pauseOverlay.classList.remove('active');
  pauseOverlay.setAttribute('aria-hidden', 'true');
  document.getElementById('app').classList.remove('paused');
}

function openShop() {
  if (shopCoinCount) shopCoinCount.textContent = coins;
  shopOverlay.classList.add('active');
  shopOverlay.setAttribute('aria-hidden', 'false');
}

function closeShop() {
  shopOverlay.classList.remove('active');
  shopOverlay.setAttribute('aria-hidden', 'true');
}

function cloneTiles(tiles) {
  return tiles.map(t => ({ ...t }));
}

function hashString(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function mulberry32(seed) {
  return function rng() {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRng(seedText) {
  return mulberry32(hashString(seedText)());
}

function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function chooseWeighted(candidates, rng) {
  const total = candidates.reduce((sum, c) => sum + c.weight, 0);
  let pick = rng() * total;
  for (const candidate of candidates) {
    pick -= candidate.weight;
    if (pick <= 0) return candidate;
  }
  return candidates[candidates.length - 1];
}

function getDifficulty(levelNumber) {
  const tier = Math.min(5, Math.floor((levelNumber - 4) / 5) + 1);
  const config = [
    null,
    { label: 'Easy', minBlocks: 6, maxBlocks: 8, minScore: 7, maxScore: 17, blockBias: 1.8, retry: 90 },
    { label: 'Normal', minBlocks: 8, maxBlocks: 10, minScore: 14, maxScore: 27, blockBias: 2.4, retry: 120 },
    { label: 'Hard', minBlocks: 10, maxBlocks: 12, minScore: 22, maxScore: 40, blockBias: 3.1, retry: 150 },
    { label: 'Expert', minBlocks: 12, maxBlocks: 14, minScore: 30, maxScore: 54, blockBias: 3.8, retry: 180 },
    { label: 'Master', minBlocks: 14, maxBlocks: 16, minScore: 38, maxScore: 72, blockBias: 4.6, retry: 220 }
  ];
  return config[tier];
}

function rayIsClear(tile, tiles) {
  const [dx, dy] = deltas[tile.d];
  let x = tile.x + dx;
  let y = tile.y + dy;
  while (x >= 0 && x < size && y >= 0 && y < size) {
    if (tiles.some(o => !o.escaped && o.x === x && o.y === y)) return false;
    x += dx;
    y += dy;
  }
  return true;
}

function blocksExistingCount(candidate, placed) {
  let blocks = 0;
  for (const existing of placed) {
    const [dx, dy] = deltas[existing.d];
    let x = existing.x + dx;
    let y = existing.y + dy;
    while (x >= 0 && x < size && y >= 0 && y < size) {
      if (x === candidate.x && y === candidate.y) {
        blocks++;
        break;
      }
      x += dx;
      y += dy;
    }
  }
  return blocks;
}

function distanceToEdge(tile) {
  if (tile.d === 'up') return tile.y;
  if (tile.d === 'down') return size - 1 - tile.y;
  if (tile.d === 'left') return tile.x;
  return size - 1 - tile.x;
}

function scoreLevel(tiles) {
  const withFlags = tiles.map((t, id) => ({ ...t, id, escaped: false }));
  const initialOpen = withFlags.filter(t => rayIsClear(t, withFlags.filter(o => !o.escaped && o.id !== t.id))).length;
  let blockedRelations = 0;
  for (const t of withFlags) {
    const [dx, dy] = deltas[t.d];
    let x = t.x + dx;
    let y = t.y + dy;
    while (x >= 0 && x < size && y >= 0 && y < size) {
      if (withFlags.some(o => o.id !== t.id && o.x === x && o.y === y)) blockedRelations++;
      x += dx;
      y += dy;
    }
  }
  const interior = withFlags.reduce((sum, t) => sum + (t.x > 0 && t.x < size - 1 && t.y > 0 && t.y < size - 1 ? 1 : 0), 0);
  return Math.round(tiles.length + blockedRelations * 2.3 + interior * 0.7 - initialOpen * 1.2);
}

function canSolve(tiles) {
  const state = tiles.map((t, id) => ({ ...t, id, escaped: false }));
  let removed = 0;
  let guard = 0;
  while (removed < state.length && guard++ < 100) {
    const open = state.find(t => !t.escaped && rayIsClear(t, state.filter(o => !o.escaped && o.id !== t.id)));
    if (!open) return false;
    open.escaped = true;
    removed++;
  }
  return removed === state.length;
}

function buildCandidateList(placed, difficulty, rng) {
  const occupied = new Set(placed.map(t => `${t.x},${t.y}`));
  const list = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (occupied.has(`${x},${y}`)) continue;
      for (const d of directionKeys) {
        const candidate = { x, y, d };
        if (!rayIsClear(candidate, placed)) continue;
        const blocking = blocksExistingCount(candidate, placed);
        const interior = x > 0 && x < size - 1 && y > 0 && y < size - 1 ? 1 : 0;
        const edgeFacingOut = distanceToEdge(candidate) === 0 ? 1 : 0;
        const travel = distanceToEdge(candidate);
        const weight = Math.max(0.15, 1 + blocking * difficulty.blockBias + interior * 0.45 + travel * 0.18 - edgeFacingOut * 0.45 + rng() * 0.55);
        list.push({ ...candidate, blocking, weight });
      }
    }
  }
  return list;
}

function generateSolvableLevel(levelNumber, salt = 0) {
  const difficulty = getDifficulty(levelNumber);
  let best = null;
  let bestDistance = Infinity;
  for (let attempt = 0; attempt < difficulty.retry; attempt++) {
    const rng = makeRng(`crystal-arrow-escape:v1.1:${levelNumber}:${salt}:${attempt}`);
    const targetBlocks = randInt(rng, difficulty.minBlocks, difficulty.maxBlocks);
    const placed = [];
    for (let i = 0; i < targetBlocks; i++) {
      const candidates = buildCandidateList(placed, difficulty, rng);
      if (!candidates.length) break;
      const picked = chooseWeighted(candidates, rng);
      placed.push({
        x: picked.x,
        y: picked.y,
        d: picked.d,
        c: colors[Math.floor(rng() * colors.length)]
      });
    }
    if (placed.length < targetBlocks || !canSolve(placed)) continue;
    const score = scoreLevel(placed);
    const inRange = score >= difficulty.minScore && score <= difficulty.maxScore;
    const distance = inRange ? 0 : Math.min(Math.abs(score - difficulty.minScore), Math.abs(score - difficulty.maxScore));
    if (distance < bestDistance) {
      best = { tiles: placed, meta: { mode: 'generated', difficulty: difficulty.label, score, targetBlocks } };
      bestDistance = distance;
      if (inRange) break;
    }
  }
  if (best) return best;
  return {
    tiles: tutorialLevels[2].map(t => ({ ...t })),
    meta: { mode: 'fallback', difficulty: difficulty.label, score: scoreLevel(tutorialLevels[2]), targetBlocks: tutorialLevels[2].length }
  };
}

function getLevel(levelIndex) {
  const levelNumber = levelIndex + 1;
  if (levelNumber <= tutorialLevels.length) {
    return {
      tiles: tutorialLevels[levelIndex].map(t => ({ ...t })),
      meta: { mode: 'tutorial', difficulty: 'Tutorial', score: scoreLevel(tutorialLevels[levelIndex]), targetBlocks: tutorialLevels[levelIndex].length }
    };
  }
  return generateSolvableLevel(levelNumber, shuffleSalt);
}

function initBoard(keepHistory = false, keepStats = false) {
  boardEl.innerHTML = '';
  for (let i = 0; i < size * size; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    boardEl.appendChild(cell);
  }

  const level = getLevel(currentLevel);
  currentLevelData = level.tiles;
  currentLevelMeta = level.meta;
  activeTiles = currentLevelData.map((t, i) => ({ ...t, id: i, escaped: false }));
  escaped = 0;
  combo = 0;
  locked = false;
  if (!keepHistory) moveHistory = [];
  if (!keepStats) {
    undoFreeAvailable = true;
    levelMistakes = 0;
    levelAidUses = 0;
    paidToolsUsed = 0;
    levelBestCombo = 0;
  }
  levelLabel.textContent = `LEVEL ${currentLevel + 1}`;
  renderTiles();
  updateHud();
}

function tilePos(t) {
  const b = boardEl.getBoundingClientRect();
  const pad = 10;
  const gap = 5;
  const cell = (b.width - pad * 2 - gap * 4) / 5;
  return { left: pad + t.x * (cell + gap), top: pad + t.y * (cell + gap), cell };
}

function renderTiles() {
  boardEl.querySelectorAll('.tile').forEach(e => e.remove());
  activeTiles.filter(t => !t.escaped).forEach(t => {
    const el = document.createElement('button');
    el.className = `tile ${t.c}`;
    el.textContent = arrows[t.d];
    el.dataset.id = String(t.id);
    el.setAttribute('aria-label', `Arrow ${t.d}`);
    const p = tilePos(t);
    el.style.left = `${p.left}px`;
    el.style.top = `${p.top}px`;
    el.style.setProperty('--x', '0px');
    el.style.setProperty('--y', '0px');
    el.addEventListener('click', () => tapTile(t.id, el));
    boardEl.appendChild(el);
  });
}

function updateHud() {
  const total = activeTiles.length || currentLevelData.length;
  const remain = total - escaped;
  remainingCount.textContent = remain;
  progressFill.style.width = `${Math.round((escaped / total) * 100)}%`;
  coinCount.textContent = coins;
  if (shopCoinCount) shopCoinCount.textContent = coins;
  updateBestLevel(false);
  updateToolHud();
}

function storageGet(key, fallback = '') {
  try { return localStorage.getItem(key) || fallback; }
  catch (e) { return fallback; }
}

function storageSet(key, value) {
  try { localStorage.setItem(key, value); }
  catch (e) { /* local file / sandbox preview may block storage; game remains playable. */ }
}

function updateBestLevel(write = true) {
  const reached = currentLevel + 1;
  const currentBest = Number(storageGet('cae_best_level', '1'));
  const best = write ? Math.max(currentBest, reached) : currentBest;
  if (write && best !== currentBest) storageSet('cae_best_level', String(best));
  if (bestLevelEl) bestLevelEl.textContent = `BEST LV ${best}`;
}

function isBlocked(t) {
  return !rayIsClear(t, activeTiles.filter(o => !o.escaped && o.id !== t.id));
}

function saveMoveSnapshot() {
  moveHistory.push({
    activeTiles: cloneTiles(activeTiles),
    escaped,
    coins,
    combo
  });
  if (moveHistory.length > 20) moveHistory.shift();
}

function tapTile(id, el) {
  if (locked) return;
  const t = activeTiles.find(a => a.id === id);
  if (!t || t.escaped) return;

  if (isBlocked(t)) {
    combo = 0;
    levelMistakes++;
    el.classList.add('blocked');
    showToast('Blocked!');
    setTimeout(() => el.classList.remove('blocked'), 300);
    return;
  }

  saveMoveSnapshot();
  locked = true;
  combo++;
  levelBestCombo = Math.max(levelBestCombo, combo);

  const b = boardEl.getBoundingClientRect();
  const p = tilePos(t);
  const [dx, dy] = deltas[t.d];
  let tx = 0;
  let ty = 0;
  if (dx > 0) tx = b.width - p.left + 40;
  if (dx < 0) tx = -(p.left + 80);
  if (dy > 0) ty = b.height - p.top + 40;
  if (dy < 0) ty = -(p.top + 80);

  el.style.setProperty('--x', `${tx}px`);
  el.style.setProperty('--y', `${ty}px`);
  spawnSparks(p.left + p.cell / 2, p.top + p.cell / 2, dx, dy);
  el.classList.add('escape');
  el.style.transform = `translate(${tx}px,${ty}px) scale(1.15)`;

  if (combo >= 2) showCombo(combo);

  setTimeout(() => {
    t.escaped = true;
    escaped++;
    updateHud();
    locked = false;
    renderTiles();
    if (escaped === activeTiles.length) levelClear();
  }, 360);
}

function spawnSparks(x, y, dx, dy) {
  for (let i = 0; i < 12; i++) {
    const s = document.createElement('i');
    s.className = 'spark';
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    const angle = Math.random() * Math.PI * 2;
    const dist = 24 + Math.random() * 45;
    s.style.setProperty('--dx', `${Math.cos(angle) * dist + dx * 28}px`);
    s.style.setProperty('--dy', `${Math.sin(angle) * dist + dy * 28}px`);
    boardEl.appendChild(s);
    setTimeout(() => s.remove(), 600);
  }
}

function showCombo(n) {
  comboBadge.innerHTML = `COMBO<br><b>x${n}</b>`;
  comboBadge.classList.remove('show');
  void comboBadge.offsetWidth;
  comboBadge.classList.add('show');
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('show');
  void toast.offsetWidth;
  toast.classList.add('show');
}

function levelClear() {
  const comboBonus = Math.min(15, Math.max(0, levelBestCombo - 1) * 5);
  const perfectBonus = levelMistakes === 0 && levelAidUses === 0 ? 20 : 0;
  const reward = 30 + comboBonus + perfectBonus;
  coins += reward;
  rewardCoins.textContent = reward;
  if (rewardDetail) {
    const detail = [`Clear +30`];
    if (perfectBonus) detail.push('Perfect +20');
    if (comboBonus) detail.push(`Combo +${comboBonus}`);
    rewardDetail.textContent = detail.join(' / ');
  }
  coinCount.textContent = coins;
  updateToolHud();
  updateBestLevel(true);
  launchConfetti();
  setTimeout(() => show('clear'), 420);
}

function resizeCanvas() {
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function launchConfetti() {
  resizeCanvas();
  const pieces = [];
  for (let i = 0; i < 90; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: -20 * Math.random(),
      vx: (Math.random() - .5) * 6 * devicePixelRatio,
      vy: (2 + Math.random() * 5) * devicePixelRatio,
      r: (3 + Math.random() * 5) * devicePixelRatio,
      a: Math.random() * Math.PI,
      c: colors[Math.floor(Math.random() * colors.length)]
    });
  }
  let frame = 0;
  const palette = { purple: '#9a5cff', cyan: '#28d9ff', gold: '#ffc93d', green: '#71ef5e', pink: '#ff5adf' };
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.a += .12;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = palette[p.c];
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    });
    if (frame++ < 110) requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  draw();
}

function startGame() {
  currentLevel = 0;
  shuffleSalt = 0;
  coins = 0;
  startTime = Date.now();
  show('game');
  initBoard();
}

function nextLevel() {
  currentLevel++;
  shuffleSalt = 0;
  show('game');
  initBoard();
}

function showResult() {
  finalCoins.textContent = coins;
  const sec = Math.max(1, Math.round((Date.now() - startTime) / 1000));
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  finalTime.textContent = `${mm}:${ss}`;
  launchConfetti();
  show('result');
}

function undoMove() {
  if (locked || !moveHistory.length) {
    showToast('No undo yet');
    return;
  }
  const cost = getToolCost('undo');
  if (!spendCoins(cost, 'Undo')) return;
  if (!isTutorialLevel() && undoFreeAvailable) undoFreeAvailable = false;
  levelAidUses++;
  const prev = moveHistory.pop();
  activeTiles = cloneTiles(prev.activeTiles);
  escaped = prev.escaped;
  combo = Math.max(0, prev.combo - 1);
  renderTiles();
  updateHud();
  showToast(cost === 0 ? 'Free undo!' : 'Undo!');
}

function hintMove() {
  if (locked) return;
  const cost = getToolCost('hint');
  if (!spendCoins(cost, 'Hint')) return;
  levelAidUses++;
  boardEl.querySelectorAll('.tile.hinted').forEach(el => el.classList.remove('hinted'));
  const candidates = activeTiles.filter(x => !x.escaped && !isBlocked(x));
  if (!candidates.length) {
    showToast('No move? Shuffle!');
    return;
  }
  candidates.sort((a, b) => distanceToEdge(b) - distanceToEdge(a));
  const t = candidates[0];
  const el = boardEl.querySelector(`.tile[data-id="${t.id}"]`);
  if (el) {
    el.classList.add('hinted');
    setTimeout(() => el.classList.remove('hinted'), 1300);
  }
  showToast('Try glowing block!');
}

function shuffleCurrentLevel() {
  if (locked) return;
  const cost = getToolCost('shuffle');
  if (!spendCoins(cost, 'Shuffle')) return;
  levelAidUses++;
  shuffleSalt++;
  combo = 0;
  moveHistory = [];
  initBoard(true, true);
  showToast('New pattern!');
}

function setupDebugStateFromHash() {
  const hash = window.CAE_HASH || location.hash;
  if (hash === '#play') {
    show('game');
    initBoard();
    return true;
  }
  if (hash === '#play4') {
    currentLevel = 3;
    show('game');
    initBoard();
    return true;
  }
  if (hash === '#mid') {
    show('game');
    initBoard();
    setTimeout(() => {
      const first = activeTiles.find(t => !t.escaped && !isBlocked(t));
      const second = activeTiles.find(t => !t.escaped && t.id !== first?.id && !isBlocked(t));
      const firstEl = first ? boardEl.querySelector(`.tile[data-id="${first.id}"]`) : null;
      if (first && firstEl) tapTile(first.id, firstEl);
      setTimeout(() => {
        const s = activeTiles.find(t => !t.escaped && t.id !== second?.id && !isBlocked(t)) || activeTiles.find(t => !t.escaped && !isBlocked(t));
        const sEl = s ? boardEl.querySelector(`.tile[data-id="${s.id}"]`) : null;
        if (s && sEl) tapTile(s.id, sEl);
      }, 460);
    }, 250);
    return true;
  }
  if (hash === '#clear') {
    rewardCoins.textContent = '86';
    show('clear');
    return true;
  }
  if (hash === '#result') {
    finalCoins.textContent = coins || 680;
    finalTime.textContent = '03:18';
    show('result');
    return true;
  }
  if (hash === '#pause') {
    show('game');
    initBoard();
    setTimeout(openPause, 80);
    return true;
  }
  if (hash === '#shop') {
    show('result');
    finalCoins.textContent = coins || 180;
    finalTime.textContent = '02:11';
    setTimeout(openShop, 80);
    return true;
  }
  return false;
}

document.getElementById('playBtn').onclick = startGame;
document.getElementById('nextBtn').onclick = nextLevel;
document.getElementById('replayBtn').onclick = () => { show('game'); initBoard(); };
document.getElementById('againBtn').onclick = startGame;
undoBtn.onclick = undoMove;
hintBtn.onclick = hintMove;
shuffleBtn.onclick = shuffleCurrentLevel;
document.getElementById('pauseBtn').onclick = openPause;
document.getElementById('resumeBtn').onclick = closePause;
document.getElementById('pauseCloseBtn').onclick = closePause;
document.getElementById('restartBtn').onclick = () => { closePause(); initBoard(); showToast('Restart!'); };
document.getElementById('quitBtn').onclick = () => { closePause(); show('start'); };
document.getElementById('shopBtn').onclick = openShop;
document.getElementById('coinPill').onclick = openShop;
document.getElementById('shopCloseBtn').onclick = closeShop;
pauseOverlay.addEventListener('click', (e) => { if (e.target === pauseOverlay) closePause(); });
shopOverlay.addEventListener('click', (e) => { if (e.target === shopOverlay) closeShop(); });

updateBestLevel(false);
if (!setupDebugStateFromHash()) {
  show('start');
}
