import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  Pause,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import {
  SNAKE_DIRS,
  createSnakeState,
  queueSnakeDirection,
  advanceSnakeSimulation,
  drawSnakeGameFrame,
  getSnakeHudSnapshot,
  getSnakeHeadCanvasX,
  readBestScore,
} from './commitSnake';

const SVG_WIDTH = 1160;
const SVG_HEIGHT = 180;
const CANVAS_METRICS = {
  SVG_WIDTH,
  SVG_HEIGHT,
  STEP_X: 19.5,
  STEP_Y: 15,
  SKEW_X: 4,
  W_CELL: 15.5,
  D_DEPTH: 4.0,
  H_DEPTH: 7.5,
  OFFSET_X: 58,
  OFFSET_Y: 56,
  WEEKDAYS_META: [
    { label: 'Mon', day: 1 },
    { label: 'Wed', day: 3 },
    { label: 'Fri', day: 5 },
  ],
};

export function CommitSnakePage({
  bars,
  monthLabels,
  themePalette,
  isDark,
  username,
  selectedYear,
  onClose,
}) {
  const canvasRef = useRef(null);
  const scrollerRef = useRef(null);
  const snakeStateRef = useRef(null);
  const rafRef = useRef(null);
  const touchStartRef = useRef(null);
  const actionsRef = useRef({
    setDir: null,
    togglePause: null,
    restart: null,
  });

  const barsRef = useRef(bars);
  const monthLabelsRef = useRef(monthLabels);
  const paletteRef = useRef(themePalette);
  const isDarkRef = useRef(isDark);
  barsRef.current = bars;
  monthLabelsRef.current = monthLabels;
  paletteRef.current = themePalette;
  isDarkRef.current = isDark;

  const [hud, setHud] = useState(() => ({
    score: 0,
    best: typeof window !== 'undefined' ? readBestScore() : 0,
    eaten: 0,
    remaining: 0,
    totalPillars: 0,
    length: 4,
    status: 'playing',
  }));

  // Lock background page scroll + integrate cleanly with browser Back button
  const closedViaPopstateRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let pushedHistory = false;
    try {
      if (window.location.hash !== '#play-snake') {
        window.history.pushState({ commitSnake: true }, '', '#play-snake');
        pushedHistory = true;
      }
    } catch {
      // Ignore history API restrictions
    }

    const handlePopState = () => {
      closedViaPopstateRef.current = true;
      onCloseRef.current();
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('popstate', handlePopState);
      if (pushedHistory && !closedViaPopstateRef.current && window.location.hash === '#play-snake') {
        try {
          window.history.back();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const handleExit = useCallback(() => {
    onClose();
  }, [onClose]);

  const renderFrame = useCallback((nowMs) => {
    const canvas = canvasRef.current;
    const state = snakeStateRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(SVG_WIDTH * dpr);
    const targetH = Math.round(SVG_HEIGHT * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSnakeGameFrame(
      ctx,
      state,
      barsRef.current,
      monthLabelsRef.current,
      paletteRef.current,
      isDarkRef.current,
      nowMs,
      CANVAS_METRICS
    );
  }, []);

  const followSnakeScroll = useCallback((state, instant = false) => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth + 4) return;

    const headLogicalX = getSnakeHeadCanvasX(state, CANVAS_METRICS);
    const pixelX = (headLogicalX / SVG_WIDTH) * scroller.scrollWidth;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    const desired = Math.max(0, Math.min(maxScroll, pixelX - scroller.clientWidth * 0.5));

    if (instant || Math.abs(desired - scroller.scrollLeft) > scroller.clientWidth * 0.65) {
      scroller.scrollLeft = desired;
    } else {
      scroller.scrollLeft += (desired - scroller.scrollLeft) * 0.16;
    }
  }, []);

  // Main 60/120fps game loop (stops completely when paused/ended for 0% idle CPU)
  useEffect(() => {
    let lastTime = performance.now();

    const startLoop = () => {
      if (rafRef.current) return;
      lastTime = performance.now();

      const loop = (now) => {
        const state = snakeStateRef.current;
        if (!state) {
          rafRef.current = null;
          return;
        }

        const dt = now - lastTime;
        lastTime = now;

        const hudChanged = advanceSnakeSimulation(state, dt, now, CANVAS_METRICS);
        if (hudChanged) {
          setHud(getSnakeHudSnapshot(state));
        }

        renderFrame(now);

        if (state.status === 'playing') {
          followSnakeScroll(state, false);
        }

        const hasEffects =
          state.particles.length > 0 ||
          state.popups.length > 0 ||
          state.collapsing.size > 0 ||
          state.crashFlashMs > 0;

        if (state.status === 'playing' || hasEffects) {
          rafRef.current = requestAnimationFrame(loop);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(loop);
    };

    const initGame = () => {
      const fresh = createSnakeState(barsRef.current);
      snakeStateRef.current = fresh;
      setHud(getSnakeHudSnapshot(fresh));
      renderFrame(performance.now());
      followSnakeScroll(fresh, true);
      startLoop();
    };

    actionsRef.current.setDir = (dir) => {
      const st = snakeStateRef.current;
      if (!st) return;
      if (st.status === 'paused') {
        st.status = 'playing';
        setHud(getSnakeHudSnapshot(st));
        startLoop();
      }
      queueSnakeDirection(st, dir);
    };

    actionsRef.current.togglePause = () => {
      const st = snakeStateRef.current;
      if (!st || st.status === 'gameover' || st.status === 'cleared') return;
      st.status = st.status === 'paused' ? 'playing' : 'paused';
      setHud(getSnakeHudSnapshot(st));
      if (st.status === 'playing') {
        startLoop();
      } else {
        renderFrame(performance.now());
      }
    };

    actionsRef.current.restart = () => {
      initGame();
    };

    initGame();

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      snakeStateRef.current = null;
    };
  }, [bars, renderFrame, followSnakeScroll]);

  // Redraw immediately if theme changes while paused or ended
  useEffect(() => {
    if (snakeStateRef.current) {
      renderFrame(performance.now());
    }
  }, [themePalette, isDark, renderFrame]);

  // Keyboard controls (Arrows / WASD / Space / R / Esc)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const actions = actionsRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          actions.setDir?.(SNAKE_DIRS.UP);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          actions.setDir?.(SNAKE_DIRS.DOWN);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          actions.setDir?.(SNAKE_DIRS.LEFT);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          actions.setDir?.(SNAKE_DIRS.RIGHT);
          break;
        case ' ':
          e.preventDefault();
          if (hud.status === 'gameover' || hud.status === 'cleared') {
            actions.restart?.();
          } else {
            actions.togglePause?.();
          }
          break;
        case 'r':
        case 'R':
          e.preventDefault();
          actions.restart?.();
          break;
        case 'Escape':
          e.preventDefault();
          handleExit();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hud.status, handleExit]);

  const handleTouchStart = useCallback((e) => {
    if (!e.touches || e.touches.length === 0) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }, []);

  const handleTouchEnd = useCallback((e) => {
    if (!touchStartRef.current || !e.changedTouches || e.changedTouches.length === 0) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      actionsRef.current.setDir?.(dx > 0 ? SNAKE_DIRS.RIGHT : SNAKE_DIRS.LEFT);
    } else {
      actionsRef.current.setDir?.(dy > 0 ? SNAKE_DIRS.DOWN : SNAKE_DIRS.UP);
    }
  }, []);

  const clearPct =
    hud.totalPillars > 0
      ? Math.min(100, Math.round(((hud.totalPillars - hud.remaining) / hud.totalPillars) * 100))
      : 0;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="gh-snake-page"
      role="dialog"
      aria-modal="true"
      aria-label="3D Isometric Commit Snake"
    >
      <div className="gh-snake-page-glow" aria-hidden="true" />

      {/* Top Navigation Bar */}
      <header className="gh-snake-topbar">
        <div className="gh-snake-topbar-left">
          <button
            type="button"
            className="gh-snake-back-btn"
            onClick={handleExit}
            aria-label="Back to Portfolio"
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </button>

          <div className="gh-snake-title-group">
            <h1 className="gh-snake-title">Commit Snake</h1>
            <span className="gh-snake-meta">
              @{username} · {selectedYear}
            </span>
          </div>
        </div>

        <div className="gh-snake-topbar-right">
          <button
            type="button"
            className="gh-game-ctrl-btn"
            onClick={() => {
              if (hud.status === 'gameover' || hud.status === 'cleared') {
                actionsRef.current.restart?.();
              } else {
                actionsRef.current.togglePause?.();
              }
            }}
            aria-label={hud.status === 'paused' ? 'Resume game' : 'Pause game'}
            title={hud.status === 'paused' ? 'Resume (Space)' : 'Pause (Space)'}
          >
            {hud.status === 'paused' ? <Play size={14} /> : <Pause size={14} />}
            <span>{hud.status === 'paused' ? 'Resume' : 'Pause'}</span>
          </button>
          <button
            type="button"
            className="gh-game-ctrl-btn"
            onClick={() => actionsRef.current.restart?.()}
            aria-label="Restart game"
            title="Restart (R)"
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </button>
        </div>
      </header>

      {/* Main Centered Arena */}
      <main className="gh-snake-arena">
        {/* Clean Scoreboard & Year Progress Strip */}
        <div className="gh-snake-hud-strip" role="status" aria-live="polite">
          <div className="gh-game-metrics">
            <div className="gh-game-stat">
              <span className="gh-game-stat-label">SCORE</span>
              <span className="gh-game-stat-value">{hud.score}</span>
            </div>
            <span className="gh-game-divider" aria-hidden="true" />
            <div className="gh-game-stat">
              <span className="gh-game-stat-label">
                <Trophy size={12} className="gh-game-trophy" />
                BEST
              </span>
              <span className="gh-game-stat-value">{hud.best}</span>
            </div>
            <span className="gh-game-divider" aria-hidden="true" />
            <div className="gh-game-stat">
              <span className="gh-game-stat-label">PILLARS LEFT</span>
              <span className="gh-game-stat-value">{hud.remaining}</span>
            </div>
          </div>

          <div className="gh-snake-progress-wrap" aria-label={`${clearPct}% cleared`}>
            <div className="gh-snake-progress-track">
              <div
                className="gh-snake-progress-fill"
                style={{ width: `${clearPct}%` }}
              />
            </div>
            <span className="gh-snake-progress-pct">{clearPct}%</span>
          </div>
        </div>

        {/* Dedicated 3D Isometric Board Stage */}
        <div className="gh-snake-board-shell">
          <div
            className="gh-snake-board-scroller"
            ref={scrollerRef}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <canvas
              ref={canvasRef}
              width={SVG_WIDTH}
              height={SVG_HEIGHT}
              className="gh-snake-canvas"
              role="img"
              aria-label="3D Isometric Commit Snake Game Board"
            />
          </div>

          {/* Crisp Frosted State Overlay */}
          {hud.status !== 'playing' && (
            <div className="gh-game-overlay">
              <div className="gh-game-modal">
                <span className={`gh-game-badge ${hud.status}`}>
                  {hud.status === 'paused'
                    ? 'PAUSED'
                    : hud.status === 'cleared'
                      ? 'YEAR CLEARED'
                      : 'GAME OVER'}
                </span>

                <div className="gh-game-modal-scores">
                  <div className="gh-game-modal-metric">
                    <span>Score</span>
                    <strong>{hud.score}</strong>
                  </div>
                  <div className="gh-game-modal-metric">
                    <span>Best</span>
                    <strong>{hud.best}</strong>
                  </div>
                  <div className="gh-game-modal-metric">
                    <span>Commits</span>
                    <strong>{hud.eaten}</strong>
                  </div>
                </div>

                <div className="gh-game-modal-btns">
                  {hud.status === 'paused' ? (
                    <button
                      type="button"
                      className="gh-game-primary-btn"
                      onClick={() => actionsRef.current.togglePause?.()}
                    >
                      <Play size={14} />
                      <span>Resume</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="gh-game-primary-btn"
                      onClick={() => actionsRef.current.restart?.()}
                    >
                      <RotateCcw size={14} />
                      <span>Play Again</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="gh-game-secondary-btn"
                    onClick={handleExit}
                  >
                    <span>Back to Portfolio</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mobile / Touch Ergonomic D-Pad */}
        <div className="gh-snake-dpad-wrap" aria-label="Touch direction controls">
          <div className="gh-snake-dpad">
            <button
              type="button"
              className="gh-dpad-btn gh-dpad-up"
              aria-label="Move Up"
              onPointerDown={(e) => {
                e.preventDefault();
                actionsRef.current.setDir?.(SNAKE_DIRS.UP);
              }}
            >
              <ArrowUp size={20} />
            </button>
            <button
              type="button"
              className="gh-dpad-btn gh-dpad-left"
              aria-label="Move Left"
              onPointerDown={(e) => {
                e.preventDefault();
                actionsRef.current.setDir?.(SNAKE_DIRS.LEFT);
              }}
            >
              <ArrowLeft size={20} />
            </button>
            <button
              type="button"
              className="gh-dpad-btn gh-dpad-down"
              aria-label="Move Down"
              onPointerDown={(e) => {
                e.preventDefault();
                actionsRef.current.setDir?.(SNAKE_DIRS.DOWN);
              }}
            >
              <ArrowDown size={20} />
            </button>
            <button
              type="button"
              className="gh-dpad-btn gh-dpad-right"
              aria-label="Move Right"
              onPointerDown={(e) => {
                e.preventDefault();
                actionsRef.current.setDir?.(SNAKE_DIRS.RIGHT);
              }}
            >
              <ArrowRight size={20} />
            </button>
          </div>
          <span className="gh-touch-hint">Swipe board or tap arrows</span>
        </div>
      </main>

      {/* Minimal Desktop Key Legend Footer */}
      <footer className="gh-snake-footer">
        <div className="gh-snake-keys">
          <span className="gh-key-item">
            <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>
            <span className="gh-key-sep">/</span>
            <kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd>
            <span className="gh-key-desc">Move</span>
          </span>
          <span className="gh-key-item">
            <kbd>Space</kbd>
            <span className="gh-key-desc">Pause</span>
          </span>
          <span className="gh-key-item">
            <kbd>R</kbd>
            <span className="gh-key-desc">Reset</span>
          </span>
          <span className="gh-key-item">
            <kbd>Esc</kbd>
            <span className="gh-key-desc">Back</span>
          </span>
        </div>
      </footer>
    </div>,
    document.body
  );
}
