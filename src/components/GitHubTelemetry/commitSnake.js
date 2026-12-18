/* ==========================================================================
   3D ISOMETRIC COMMIT SNAKE ENGINE
   Pure state + High-DPI isometric Canvas 2D renderer for GitHub Telemetry.
   Zero external dependencies, 60/120fps sub-cell interpolation, painter's
   algorithm occlusion against real 3D contribution pillars.
   ========================================================================== */

export const SNAKE_STORAGE_KEY = 'gh-commit-snake-best-v1';

export const SNAKE_DIRS = {
  UP: { dx: 0, dy: -1 },
  DOWN: { dx: 0, dy: 1 },
  LEFT: { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
};

const BASE_STEP_MS = 132;
const MIN_STEP_MS = 82;
const COLLAPSE_DURATION_MS = 190;
const POPUP_DURATION_MS = 650;

export function readBestScore() {
  try {
    const raw = window.localStorage.getItem(SNAKE_STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function writeBestScore(score) {
  try {
    window.localStorage.setItem(SNAKE_STORAGE_KEY, String(score));
  } catch {
    // Ignore private mode / quota errors
  }
}

export function cellKey(x, y) {
  return `${x},${y}`;
}

function isOpposite(a, b) {
  return a.dx + b.dx === 0 && a.dy + b.dy === 0;
}

function pickSpawn(cols, activeKeys) {
  const rows = 7;
  // Find the week column with the most active commits so the snake starts heading right into action
  let bestCol = Math.floor(cols * 0.25);
  let bestScore = -1;

  for (let c = 0; c < cols; c++) {
    let windowActive = 0;
    for (let offset = 2; offset <= 10; offset++) {
      const colCheck = (c + offset) % cols;
      for (let r = 0; r < rows; r++) {
        if (activeKeys.has(cellKey(colCheck, r))) windowActive += 1;
      }
    }
    if (windowActive > bestScore) {
      bestScore = windowActive;
      bestCol = c;
    }
  }

  // Pick a row that has commits ahead in that window (default row 3)
  let spawnRow = 3;
  let bestRowHits = -1;
  for (let r = 0; r < rows; r++) {
    let hits = 0;
    for (let offset = 2; offset <= 10; offset++) {
      if (activeKeys.has(cellKey((bestCol + offset) % cols, r))) hits += 1;
    }
    if (hits > bestRowHits) {
      bestRowHits = hits;
      spawnRow = r;
    }
  }

  const startX = (bestCol - 1 + cols) % cols;
  return [
    { x: startX, y: spawnRow },
    { x: (startX - 1 + cols) % cols, y: spawnRow },
    { x: (startX - 2 + cols) % cols, y: spawnRow },
    { x: (startX - 3 + cols) % cols, y: spawnRow },
  ];
}

function pickBonusTarget(state) {
  const occupied = new Set(state.snake.map((s) => cellKey(s.x, s.y)));
  const head = state.snake[0];

  // Prefer uneaten active commit pillars at a fun distance from the snake head
  const ideal = [];
  const fallback = [];

  for (const key of state.activeKeys) {
    if (state.eatenKeys.has(key) || occupied.has(key)) continue;
    const bar = state.barMap.get(key);
    if (!bar) continue;
    const dist = Math.abs(bar.week - head.x) + Math.abs(bar.dayOfWeek - head.y);
    if (dist >= 5 && dist <= 20) {
      ideal.push({ x: bar.week, y: bar.dayOfWeek });
    } else {
      fallback.push({ x: bar.week, y: bar.dayOfWeek });
    }
  }

  if (ideal.length > 0) {
    return ideal[Math.floor(Math.random() * ideal.length)];
  }
  if (fallback.length > 0) {
    return fallback[Math.floor(Math.random() * fallback.length)];
  }

  // If year has zero commits at all (e.g., brand new year), spawn a golden target on any open floor cell
  if (state.totalPillars === 0) {
    for (let tries = 0; tries < 80; tries++) {
      const rx = Math.floor(Math.random() * state.cols);
      const ry = Math.floor(Math.random() * state.rows);
      if (!occupied.has(cellKey(rx, ry))) {
        return { x: rx, y: ry };
      }
    }
  }

  return null;
}

export function createSnakeState(bars) {
  let maxWeek = 52;
  const barMap = new Map();
  const activeKeys = new Set();

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (b.week > maxWeek) maxWeek = b.week;
    const k = cellKey(b.week, b.dayOfWeek);
    barMap.set(k, b);
    if (!b.isZero) {
      activeKeys.add(k);
    }
  }

  const cols = maxWeek + 1;
  const rows = 7;
  const snake = pickSpawn(cols, activeKeys);
  const prevSnake = snake.map((s) => ({ ...s }));

  const state = {
    cols,
    rows,
    barMap,
    activeKeys,
    totalPillars: activeKeys.size,
    eatenKeys: new Set(),
    collapsing: new Map(), // key -> { startMs, bar }
    particles: [],
    popups: [],
    snake,
    prevSnake,
    dir: SNAKE_DIRS.RIGHT,
    dirQueue: [],
    pendingGrowth: 0,
    commitsEaten: 0,
    score: 0,
    best: readBestScore(),
    status: 'playing', // 'playing' | 'paused' | 'gameover' | 'cleared'
    accumulatorMs: 0,
    stepMs: BASE_STEP_MS,
    elapsedMs: 0,
    bonus: null,
    crashFlashMs: 0,
  };

  // Mark any pillar directly under initial spawn as cleared cleanly without points
  for (let i = 0; i < snake.length; i++) {
    const k = cellKey(snake[i].x, snake[i].y);
    if (state.activeKeys.has(k)) {
      state.eatenKeys.add(k);
    }
  }

  state.bonus = pickBonusTarget(state);
  return state;
}

export function queueSnakeDirection(state, nextDir) {
  if (!state || state.status !== 'playing') return;
  const referenceDir =
    state.dirQueue.length > 0 ? state.dirQueue[state.dirQueue.length - 1] : state.dir;

  if (nextDir.dx === referenceDir.dx && nextDir.dy === referenceDir.dy) return;
  if (isOpposite(referenceDir, nextDir)) return;

  if (state.dirQueue.length < 2) {
    state.dirQueue.push(nextDir);
  } else {
    state.dirQueue[1] = nextDir;
  }
}

export function getSnakeHudSnapshot(state) {
  const remaining = Math.max(0, state.totalPillars - state.eatenKeys.size);
  return {
    score: state.score,
    best: state.best,
    eaten: state.commitsEaten,
    remaining,
    totalPillars: state.totalPillars,
    length: state.snake.length,
    status: state.status,
  };
}

function spawnEatParticles(state, bar, isBonus, metrics) {
  const { OFFSET_X, OFFSET_Y, STEP_X, STEP_Y, SKEW_X, W_CELL, D_DEPTH, H_DEPTH } = metrics;
  const cx = bar
    ? bar.x + (W_CELL + D_DEPTH) * 0.5
    : OFFSET_X + state.snake[0].x * STEP_X - state.snake[0].y * SKEW_X + (W_CELL + D_DEPTH) * 0.5;
  const baseY = bar
    ? bar.y - Math.min(bar.h, 30) * 0.6 - H_DEPTH * 0.5
    : OFFSET_Y + state.snake[0].y * STEP_Y - 12;

  const color = isBonus ? '#fbbf24' : bar ? bar.shades.top : '#39d353';
  const count = isBonus ? 8 : 5;

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = (isBonus ? 58 : 40) + Math.random() * 28;
    state.particles.push({
      x: cx,
      y: baseY,
      vx: Math.cos(angle) * speed,
      vy: -36 - Math.random() * 34,
      size: isBonus ? 3.8 : 3.0,
      color,
      life: 0,
      maxLife: isBonus ? 460 : 340,
    });
  }
}

function spawnPopup(state, x, y, text, isBonus) {
  state.popups.push({
    x,
    y,
    text,
    isBonus,
    life: 0,
    maxLife: POPUP_DURATION_MS,
  });
}

function stepSnakeOnce(state, nowMs, metrics) {
  let hudChanged = false;

  if (state.dirQueue.length > 0) {
    const candidate = state.dirQueue.shift();
    if (!isOpposite(state.dir, candidate)) {
      state.dir = candidate;
    }
  }

  const head = state.snake[0];
  const nextX = (head.x + state.dir.dx + state.cols) % state.cols;
  const nextY = (head.y + state.dir.dy + state.rows) % state.rows;
  const nextKey = cellKey(nextX, nextY);

  // Check self-collision (tail cell is safe if snake is not growing on this tick)
  const checkLimit = state.pendingGrowth > 0 ? state.snake.length : state.snake.length - 1;
  for (let i = 0; i < checkLimit; i++) {
    if (state.snake[i].x === nextX && state.snake[i].y === nextY) {
      state.status = 'gameover';
      state.crashFlashMs = 360;
      if (state.score > state.best) {
        state.best = state.score;
        writeBestScore(state.best);
      }
      return true;
    }
  }

  // Snapshot previous positions for smooth 60/120fps interpolation
  state.prevSnake = state.snake.map((s) => ({ x: s.x, y: s.y }));

  // Advance snake
  state.snake.unshift({ x: nextX, y: nextY });
  if (state.pendingGrowth > 0) {
    state.pendingGrowth -= 1;
    // Duplicate tail in prevSnake so newly grown segment eases out smoothly
    state.prevSnake.push({ ...state.prevSnake[state.prevSnake.length - 1] });
  } else {
    state.snake.pop();
  }

  // Check pillar or bonus eat
  const isBonusHit = state.bonus && state.bonus.x === nextX && state.bonus.y === nextY;
  const bar = state.barMap.get(nextKey);
  const isPillarHit = Boolean(bar && !bar.isZero && !state.eatenKeys.has(nextKey));

  if (isPillarHit || isBonusHit) {
    hudChanged = true;
    let gained = 0;

    if (isPillarHit) {
      state.eatenKeys.add(nextKey);
      state.commitsEaten += 1;
      state.collapsing.set(nextKey, { startMs: nowMs, bar });
      gained += Math.max(1, bar.cal.level || 1) * 10;

      // Grow every pillar early on (<12), then every 2nd pillar so the 7-row board stays tactical
      if (state.snake.length < 12 || state.commitsEaten % 2 === 0) {
        state.pendingGrowth += 1;
      }
    }

    if (isBonusHit) {
      gained += 50;
      state.pendingGrowth += 1;
      state.bonus = null;
    }

    state.score += gained;
    if (state.score > state.best) {
      state.best = state.score;
      writeBestScore(state.best);
    }

    // Subtle speed ramp as score rises
    state.stepMs = Math.max(MIN_STEP_MS, BASE_STEP_MS - Math.floor(state.score / 75) * 3);

    spawnEatParticles(state, bar, isBonusHit, metrics);

    const { OFFSET_X, OFFSET_Y, STEP_X, STEP_Y, SKEW_X, W_CELL } = metrics;
    const px = bar
      ? bar.x + W_CELL * 0.5
      : OFFSET_X + nextX * STEP_X - nextY * SKEW_X + W_CELL * 0.5;
    const py = bar ? bar.y - Math.min(bar.h, 36) - 10 : OFFSET_Y + nextY * STEP_Y - 16;
    spawnPopup(state, px, py, `+${gained}`, isBonusHit);

    // Victory check: cleared all real commit pillars of the year
    if (state.totalPillars > 0 && state.eatenKeys.size >= state.totalPillars) {
      state.score += 250;
      if (state.score > state.best) {
        state.best = state.score;
        writeBestScore(state.best);
      }
      state.status = 'cleared';
      state.bonus = null;
      return true;
    }

    // Respawn bonus target if eaten (or if the bonus pillar was cleared)
    if (!state.bonus || state.eatenKeys.has(cellKey(state.bonus.x, state.bonus.y))) {
      state.bonus = pickBonusTarget(state);
    }
  }

  return hudChanged;
}

export function advanceSnakeSimulation(state, dtMs, nowMs, metrics) {
  const clampedDt = Math.min(dtMs, 50);
  state.elapsedMs += clampedDt;

  if (state.crashFlashMs > 0) {
    state.crashFlashMs = Math.max(0, state.crashFlashMs - clampedDt);
  }

  // Update collapsing pillars
  for (const [k, entry] of state.collapsing.entries()) {
    if (nowMs - entry.startMs >= COLLAPSE_DURATION_MS) {
      state.collapsing.delete(k);
    }
  }

  // Update burst particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += clampedDt;
    if (p.life >= p.maxLife) {
      state.particles.splice(i, 1);
      continue;
    }
    const sec = clampedDt / 1000;
    p.x += p.vx * sec;
    p.y += p.vy * sec;
    p.vy += 185 * sec;
  }

  // Update floating score popups
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.life += clampedDt;
    if (pop.life >= pop.maxLife) {
      state.popups.splice(i, 1);
      continue;
    }
    pop.y -= (24 * clampedDt) / 1000;
  }

  if (state.status !== 'playing') {
    return false;
  }

  state.accumulatorMs += clampedDt;
  let hudChanged = false;
  let safety = 0;

  while (state.accumulatorMs >= state.stepMs && state.status === 'playing' && safety < 2) {
    state.accumulatorMs -= state.stepMs;
    if (stepSnakeOnce(state, nowMs, metrics)) {
      hudChanged = true;
    }
    safety += 1;
  }

  return hudChanged;
}

/* ==========================================================================
   3D ISOMETRIC DRAWING HELPERS
   ========================================================================== */
function drawIsoPrism(ctx, x, y, w, h, dDepth, hDepth, colors, inset = 0) {
  const xi = x + inset;
  const yi = y - inset * 0.4;
  const wi = w - inset * 2;
  const di = dDepth * (wi / w);
  const hi = hDepth * (wi / w);

  const xRight = xi + wi;
  const xBackLeft = xi + di;
  const xBackRight = xRight + di;
  const yBack = yi - hi;
  const yTop = yi - h;
  const yBackTop = yTop - hi;

  // Ground contact shadow
  ctx.beginPath();
  ctx.moveTo(xi, yi);
  ctx.lineTo(xRight, yi);
  ctx.lineTo(xBackRight, yBack);
  ctx.lineTo(xBackLeft, yBack);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  ctx.fill();

  // Front face
  ctx.beginPath();
  ctx.moveTo(xi, yTop);
  ctx.lineTo(xRight, yTop);
  ctx.lineTo(xRight, yi);
  ctx.lineTo(xi, yi);
  ctx.closePath();
  ctx.fillStyle = colors.front;
  ctx.fill();
  ctx.strokeStyle = colors.stroke;
  ctx.stroke();

  // Right face
  ctx.beginPath();
  ctx.moveTo(xRight, yTop);
  ctx.lineTo(xBackRight, yBackTop);
  ctx.lineTo(xBackRight, yBack);
  ctx.lineTo(xRight, yi);
  ctx.closePath();
  ctx.fillStyle = colors.right;
  ctx.fill();
  ctx.strokeStyle = colors.stroke;
  ctx.stroke();

  // Top face
  ctx.beginPath();
  ctx.moveTo(xi, yTop);
  ctx.lineTo(xRight, yTop);
  ctx.lineTo(xBackRight, yBackTop);
  ctx.lineTo(xBackLeft, yBackTop);
  ctx.closePath();
  ctx.fillStyle = colors.top;
  ctx.fill();
  ctx.strokeStyle = colors.stroke;
  ctx.stroke();

  return { xi, yi, wi, di, hi, yTop, yBackTop };
}

function drawHeadEyes(ctx, geom, dir, isDark) {
  const { xi, wi, di, hi, yTop } = geom;
  const eyeColor = isDark ? '#0f172a' : '#f8fafc';

  // Project two crisp eyes onto the top isometric face facing `dir`
  const cx = xi + wi * 0.5 + di * 0.5;
  const cy = yTop - hi * 0.5;

  const fwdX = dir.dx * 3.1 - dir.dy * 1.1;
  const fwdY = dir.dy * 2.1;

  // Perpendicular vector on the top diamond plane
  const sideX = dir.dy !== 0 ? 3.2 : 1.0;
  const sideY = dir.dx !== 0 ? 1.8 : 0.2;

  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(cx + fwdX - sideX, cy + fwdY - sideY, 1.45, 0, Math.PI * 2);
  ctx.arc(cx + fwdX + sideX, cy + fwdY + sideY, 1.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawBonusBeacon(ctx, x, y, pillarH, elapsedMs, metrics) {
  const { W_CELL, D_DEPTH, H_DEPTH } = metrics;
  const bob = Math.sin(elapsedMs * 0.006) * 2.6;
  const pulse = 0.5 + 0.5 * Math.sin(elapsedMs * 0.008);
  const cx = x + (W_CELL + D_DEPTH) * 0.5;
  const cy = y - pillarH - H_DEPTH - 8 + bob;

  // Crisp 3D isometric amber octahedron/diamond beacon (zero muddy blur)
  const rX = 4.6 + pulse * 0.6;
  const rY = 5.4 + pulse * 0.6;

  // Left lit facet
  ctx.beginPath();
  ctx.moveTo(cx, cy - rY);
  ctx.lineTo(cx - rX, cy);
  ctx.lineTo(cx, cy + rY);
  ctx.closePath();
  ctx.fillStyle = '#fbbf24';
  ctx.fill();

  // Right shaded facet
  ctx.beginPath();
  ctx.moveTo(cx, cy - rY);
  ctx.lineTo(cx + rX, cy);
  ctx.lineTo(cx, cy + rY);
  ctx.closePath();
  ctx.fillStyle = '#d97706';
  ctx.fill();

  // Crisp rim
  ctx.beginPath();
  ctx.moveTo(cx, cy - rY);
  ctx.lineTo(cx + rX, cy);
  ctx.lineTo(cx, cy + rY);
  ctx.lineTo(cx - rX, cy);
  ctx.closePath();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Specular top dot
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(cx - 1.2, cy - 1.6, 1.1, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSnakeGameFrame(ctx, state, bars, monthLabels, palette, isDark, nowMs, metrics) {
  const {
    SVG_WIDTH,
    SVG_HEIGHT,
    STEP_X,
    STEP_Y,
    SKEW_X,
    W_CELL,
    D_DEPTH,
    H_DEPTH,
    OFFSET_X,
    OFFSET_Y,
    WEEKDAYS_META,
  } = metrics;

  ctx.clearRect(0, 0, SVG_WIDTH, SVG_HEIGHT);

  // Month labels
  ctx.font = "600 12px 'JetBrains Mono', monospace";
  ctx.fillStyle = palette.weakColor;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < monthLabels.length; i++) {
    const m = monthLabels[i];
    ctx.fillText(m.label, OFFSET_X + m.colIndex * STEP_X, 20);
  }

  // Weekday labels
  ctx.font = "500 11px 'JetBrains Mono', monospace";
  ctx.textAlign = 'right';
  for (let i = 0; i < WEEKDAYS_META.length; i++) {
    const w = WEEKDAYS_META[i];
    ctx.fillText(w.label, OFFSET_X - w.day * SKEW_X - 10, OFFSET_Y + w.day * STEP_Y + 4);
  }

  // Compute interpolated snake segments and bucket them by painter's cell (row, col)
  const interp = state.status === 'playing' ? Math.min(1, state.accumulatorMs / state.stepMs) : 1;
  const snakeBuckets = new Map();
  const len = state.snake.length;

  for (let idx = len - 1; idx >= 0; idx--) {
    const cur = state.snake[idx];
    const prev = state.prevSnake[idx] || cur;

    const wrappedX = Math.abs(cur.x - prev.x) > 1;
    const wrappedY = Math.abs(cur.y - prev.y) > 1;

    const gx = wrappedX ? cur.x : prev.x + (cur.x - prev.x) * interp;
    const gy = wrappedY ? cur.y : prev.y + (cur.y - prev.y) * interp;

    const bucketCol = Math.max(0, Math.min(state.cols - 1, Math.round(gx)));
    const bucketRow = Math.max(0, Math.min(state.rows - 1, Math.round(gy)));
    const bKey = cellKey(bucketCol, bucketRow);

    if (!snakeBuckets.has(bKey)) snakeBuckets.set(bKey, []);
    snakeBuckets.get(bKey).push({ idx, gx, gy });
  }

  const level0Top = palette.contribColors[0];
  const level0Stroke = palette.level0Stroke;

  const isFlashingCrash = state.crashFlashMs > 0 && Math.floor(state.crashFlashMs / 75) % 2 === 0;

  // Painter's algorithm pass: row 0..6, col 0..cols-1
  ctx.lineWidth = 0.8;
  ctx.lineJoin = 'round';

  for (let row = 0; row < state.rows; row++) {
    for (let col = 0; col < state.cols; col++) {
      const k = cellKey(col, row);
      const bar = state.barMap.get(k);
      const x = bar ? bar.x : OFFSET_X + col * STEP_X - row * SKEW_X;
      const y = bar ? bar.y : OFFSET_Y + row * STEP_Y;

      const xRight = x + W_CELL;
      const xBackLeft = x + D_DEPTH;
      const xBackRight = xRight + D_DEPTH;
      const yBack = y - H_DEPTH;

      const isBonusCell = Boolean(state.bonus && state.bonus.x === col && state.bonus.y === row);

      // 1. Draw floor tile OR standing/collapsing commit pillar
      if (bar) {
        const eaten = state.eatenKeys.has(k);
        const collapseEntry = state.collapsing.get(k);
        let curH = 0;

        if (!bar.isZero) {
          if (!eaten) {
            curH = bar.h;
          } else if (collapseEntry) {
            const ct = Math.min(1, (nowMs - collapseEntry.startMs) / COLLAPSE_DURATION_MS);
            curH = bar.h * (1 - ct * ct);
          }
        }

        if (curH <= 0.35) {
          // Flat tile (either zero-commit or cleanly eaten)
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(xRight, y);
          ctx.lineTo(xBackRight, yBack);
          ctx.lineTo(xBackLeft, yBack);
          ctx.closePath();
          ctx.fillStyle = isBonusCell
            ? isDark
              ? 'rgba(251, 191, 36, 0.22)'
              : 'rgba(245, 158, 11, 0.2)'
            : level0Top;
          ctx.fill();
          ctx.strokeStyle = isBonusCell ? '#f59e0b' : level0Stroke;
          ctx.stroke();
        } else {
          const shades = isBonusCell
            ? {
                top: '#fbbf24',
                front: '#d97706',
                right: '#b45309',
                stroke: '#92400e',
              }
            : bar.shades;

          drawIsoPrism(ctx, x, y, W_CELL, curH, D_DEPTH, H_DEPTH, shades, 0);
        }

        if (isBonusCell) {
          drawBonusBeacon(ctx, x, y, curH, state.elapsedMs, metrics);
        }
      } else if (isBonusCell) {
        // Bonus beacon on a padded edge cell
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(xRight, y);
        ctx.lineTo(xBackRight, yBack);
        ctx.lineTo(xBackLeft, yBack);
        ctx.closePath();
        ctx.fillStyle = isDark ? 'rgba(251, 191, 36, 0.2)' : 'rgba(245, 158, 11, 0.2)';
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.stroke();
        drawBonusBeacon(ctx, x, y, 0, state.elapsedMs, metrics);
      }

      // 2. Draw any snake segments bucketed to this (row, col)
      const segs = snakeBuckets.get(k);
      if (segs && segs.length > 0) {
        for (let s = 0; s < segs.length; s++) {
          const { idx, gx, gy } = segs[s];
          const sx = OFFSET_X + gx * STEP_X - gy * SKEW_X;
          const sy = OFFSET_Y + gy * STEP_Y;
          const isHead = idx === 0;
          const tTail = len > 1 ? idx / (len - 1) : 0;

          // Subtle taper from proud head (14.5px) down to sleek tail (7.5px)
          const segH = isHead ? 15 : 12.5 - tTail * 5;
          const segInset = isHead ? 0.6 : 1.3 + tTail * 1.3;

          let colors;
          if (isHead && isFlashingCrash) {
            colors = {
              top: '#f87171',
              front: '#ef4444',
              right: '#dc2626',
              stroke: '#991b1b',
            };
          } else if (isDark) {
            if (isHead) {
              colors = {
                top: '#f8fafc',
                front: '#cbd5e1',
                right: '#94a3b8',
                stroke: '#475569',
              };
            } else {
              // Cool titanium slate body tapering subtly darker toward tail
              const shadeMix = tTail < 0.5;
              colors = shadeMix
                ? {
                    top: '#cbd5e1',
                    front: '#94a3b8',
                    right: '#64748b',
                    stroke: '#334155',
                  }
                : {
                    top: '#94a3b8',
                    front: '#64748b',
                    right: '#475569',
                    stroke: '#1e293b',
                  };
            }
          } else if (isHead) {
            colors = {
              top: '#0f172a',
              front: '#1e293b',
              right: '#334155',
              stroke: '#020617',
            };
          } else {
            const shadeMix = tTail < 0.5;
            colors = shadeMix
              ? {
                  top: '#334155',
                  front: '#1e293b',
                  right: '#0f172a',
                  stroke: '#020617',
                }
              : {
                  top: '#475569',
                  front: '#334155',
                  right: '#1e293b',
                  stroke: '#0f172a',
                };
          }

          ctx.lineWidth = 0.85;
          const geom = drawIsoPrism(ctx, sx, sy, W_CELL, segH, D_DEPTH, H_DEPTH, colors, segInset);
          if (isHead) {
            drawHeadEyes(ctx, geom, state.dir, isDark);
          }
        }
      }
    }
  }

  // 3. Draw crisp 3D eat-burst fragments on top
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // 4. Draw floating +points popups
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < state.popups.length; i++) {
    const pop = state.popups[i];
    const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
    ctx.globalAlpha = alpha;
    ctx.font = pop.isBonus
      ? "800 12px 'JetBrains Mono', monospace"
      : "700 10.5px 'JetBrains Mono', monospace";
    ctx.fillStyle = pop.isBonus
      ? isDark
        ? '#fcd34d'
        : '#b45309'
      : isDark
        ? '#34d399'
        : '#15803d';
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
}

export function getSnakeHeadCanvasX(state, metrics) {
  if (!state || !state.snake || state.snake.length === 0) return 0;
  const head = state.snake[0];
  return metrics.OFFSET_X + head.x * metrics.STEP_X - head.y * metrics.SKEW_X;
}
