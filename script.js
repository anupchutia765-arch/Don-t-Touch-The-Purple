
const TILE_COUNT = 16;
const TOTAL_TIME = 45;
const BASE_INTERVAL = 700;
const MIN_INTERVAL = 280;

let score = 0;
let timeLeft = TOTAL_TIME;
let combo = 1;
let maxCombo = 1;
let greenClicks = 0;
let purpleClicks = 0;
let misses = 0;
let gameRunning = false;
let tileStates = Array(TILE_COUNT).fill('neutral');
let countdownTimer = null;
let currentInterval = BASE_INTERVAL;
let activeTileTimer = null;

const board = document.getElementById('board');
const overlay = document.getElementById('overlay');

for (let i = 0; i < TILE_COUNT; i++) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.dataset.index = i;
  tile.addEventListener('click', () => handleClick(i, tile));
  board.appendChild(tile);
}

function getTiles() { return board.querySelectorAll('.tile'); }

function startGame() {
  score = 0; timeLeft = TOTAL_TIME; combo = 1; maxCombo = 1;
  greenClicks = 0; purpleClicks = 0; misses = 0;
  tileStates = Array(TILE_COUNT).fill('neutral');
  currentInterval = BASE_INTERVAL;
  gameRunning = true;

  overlay.style.display = 'none';
  updateHUD();
  updateTimerBar();
  getTiles().forEach(t => { t.className = 'tile'; });

  countdownTimer = setInterval(tickCountdown, 1000);
  scheduleNextActivation();
}

function scheduleNextActivation() {
  if (!gameRunning) return;
  clearTimeout(activeTileTimer);
  activeTileTimer = setTimeout(() => {
    activateTile();
    scheduleNextActivation();
  }, currentInterval);
}

function activateTile() {
  if (!gameRunning) return;
  const tiles = getTiles();

  tiles.forEach((t, i) => {
    if (tileStates[i] === 'active' || tileStates[i] === 'penalty') {
      if (tileStates[i] === 'active') {
        misses++;
        if (combo > 1) { combo = 1; updateHUD(); }
      }
      t.className = 'tile';
      tileStates[i] = 'neutral';
    }
  });

  const neutralIndices = tileStates.map((s,i) => s==='neutral' ? i : -1).filter(i => i>=0);
  if (neutralIndices.length === 0) return;

  const idx = neutralIndices[Math.floor(Math.random() * neutralIndices.length)];
  const isPenalty = Math.random() < 0.22;
  const tile = tiles[idx];

  tileStates[idx] = isPenalty ? 'penalty' : 'active';
  tile.className = 'tile ' + (isPenalty ? 'penalty' : 'active');
}

function handleClick(idx, tile) {
  if (!gameRunning) return;
  const state = tileStates[idx];

  if (state === 'active') {
    const gained = 10 * combo;
    score += gained;
    greenClicks++;
    combo = Math.min(combo + 1, 8);
    maxCombo = Math.max(maxCombo, combo);
    showPopup(tile, `+${gained}`, 'good');
    tile.className = 'tile hit-good';
    tileStates[idx] = 'neutral';
    setTimeout(() => { if (tileStates[idx] === 'neutral') tile.className = 'tile'; }, 250);

  } else if (state === 'penalty') {
    score = Math.max(0, score - 20);
    purpleClicks++;
    combo = 1;
    showPopup(tile, '-20', 'bad');
    tile.className = 'tile hit-bad';
    tileStates[idx] = 'neutral';
    board.classList.add('shake');
    setTimeout(() => board.classList.remove('shake'), 400);
    setTimeout(() => { if (tileStates[idx] === 'neutral') tile.className = 'tile'; }, 300);

  } else {
    showPopup(tile, 'miss', 'miss');
  }

  updateHUD();
}

function tickCountdown() {
  timeLeft--;
  updateTimerBar();

  if (timeLeft <= 10) {
    document.getElementById('timer-val').classList.add('urgent');
  }

  const progress = 1 - (timeLeft / TOTAL_TIME);
  currentInterval = Math.max(MIN_INTERVAL, BASE_INTERVAL - progress * (BASE_INTERVAL - MIN_INTERVAL));

  const badge = document.getElementById('speed-badge');
  if (currentInterval < 350) {
    badge.textContent = 'INSANE';
    badge.className = 'speed-badge insane';
  } else if (currentInterval < 500) {
    badge.textContent = 'FAST';
    badge.className = 'speed-badge fast';
  } else {
    badge.textContent = 'Normal';
    badge.className = 'speed-badge';
  }

  updateHUD();
  if (timeLeft <= 0) endGame();
}

function endGame() {
  gameRunning = false;
  clearInterval(countdownTimer);
  clearTimeout(activeTileTimer);

  getTiles().forEach((t, i) => {
    t.className = 'tile';
    tileStates[i] = 'neutral';
  });

  const accuracy = greenClicks + purpleClicks + misses > 0
    ? Math.round((greenClicks / (greenClicks + purpleClicks + misses)) * 100)
    : 0;

  const grade = score >= 600 ? 'S' : score >= 400 ? 'A' : score >= 250 ? 'B' : score >= 100 ? 'C' : 'D';
  const gradeColor = grade === 'S' ? '#fbbf24' : grade === 'A' ? '#00ff88' : grade === 'B' ? '#60a5fa' : grade === 'C' ? '#f59e0b' : '#ef4444';

  overlay.innerHTML = `
    <div style="text-align:center">
      <div style="font-family:'Orbitron',monospace; font-size:0.65rem; letter-spacing:0.2em; color:var(--muted); text-transform:uppercase; margin-bottom:6px">Final Score</div>
      <div class="big-score">${score}</div>
      <div style="font-family:'Orbitron',monospace; font-size:2.5rem; font-weight:900; color:${gradeColor}; text-shadow: 0 0 20px ${gradeColor}66; margin-top:4px">${grade}</div>
    </div>
    <div class="stat-row">
      <div>Green hits <span>${greenClicks}</span></div>
      <div>Purple hits <span style="color:#ef4444">${purpleClicks}</span></div>
      <div>Accuracy <span>${accuracy}%</span></div>
    </div>
    <div class="stat-row">
      <div>Max combo <span style="color:var(--gold)">x${maxCombo}</span></div>
      <div>Misses <span>${misses}</span></div>
    </div>
    <div style="display:flex; gap:10px; margin-top:4px">
      <button class="btn btn-primary" onclick="startGame()">Play Again</button>
    </div>
  `;
  overlay.style.display = 'flex';
}

function updateHUD() {
  document.getElementById('score-val').textContent = score;
  document.getElementById('timer-val').textContent = timeLeft;
  document.getElementById('combo-val').textContent = `x${combo}`;
}

function updateTimerBar() {
  const bar = document.getElementById('timer-bar');
  const pct = (timeLeft / TOTAL_TIME) * 100;
  bar.style.width = pct + '%';
  if (pct > 50) {
    bar.style.background = 'var(--green)';
    bar.style.boxShadow = '0 0 8px var(--green-glow)';
  } else if (pct > 25) {
    bar.style.background = '#f59e0b';
    bar.style.boxShadow = '0 0 8px rgba(245,158,11,0.5)';
  } else {
    bar.style.background = 'var(--danger)';
    bar.style.boxShadow = '0 0 8px rgba(255,68,68,0.5)';
  }
}

function showPopup(tile, text, type) {
  const rect = tile.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `popup ${type}`;
  el.textContent = text;
  el.style.left = (rect.left + rect.width / 2 - 20) + 'px';
  el.style.top = (rect.top - 10) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 800);
}
