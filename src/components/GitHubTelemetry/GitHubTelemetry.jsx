import React, { useState, useEffect, useMemo, useRef, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import {
  ExternalLink,
  Layers,
  Box,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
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
import './GitHubTelemetry.css';

const DEFAULT_USERNAME = 'DmitzDev';
const GITHUB_PROFILE_URL = `https://github.com/${DEFAULT_USERNAME}`;
const START_YEAR = 2026; // User started using GitHub in 2026

// Reference colors for 3D Isometric Contributions
const PROFILE_3D_PALETTES = {
  light: {
    backgroundColor: '#ffffff',
    foregroundColor: '#0f172a',
    strongColor: '#0f172a',
    weakColor: '#64748b',
    // 0: pure white box, 1: lime, 2: medium green, 3: forest, 4: deep emerald
    contribColors: ['#ffffff', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
    level0Front: '#e2e8f0',
    level0Right: '#cbd5e1',
    level0Stroke: '#94a3b8'
  },
  dark: {
    backgroundColor: '#0c0f16',
    foregroundColor: '#f1f5f9',
    strongColor: '#ffffff',
    weakColor: '#94a3b8',
    contribColors: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
    level0Front: '#0f141c',
    level0Right: '#0a0e14',
    level0Stroke: '#30363d'
  }
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function GitHubTelemetry({ username = DEFAULT_USERNAME }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Dynamic Year computation starting from START_YEAR (2026) up to current year
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const availableYears = useMemo(() => {
    const years = [];
    const maxYear = Math.max(START_YEAR, currentYear);
    for (let y = maxYear; y >= START_YEAR; y--) {
      years.push(y.toString());
    }
    return years;
  }, [currentYear]);

  // Primary active/latest year (e.g. '2026', or '2027' when year flips)
  const latestYear = availableYears[0];
  // Past years for dropdown (e.g. ['2026'] when in 2027+)
  const pastYears = useMemo(() => availableYears.slice(1), [availableYears]);

  const [selectedYear, setSelectedYear] = useState(latestYear);
  const [activeView, setActiveView] = useState('3d'); // '3d' | '2d' | 'play'
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const isPlayMode = activeView === 'play';

  const [snakeHud, setSnakeHud] = useState(() => ({
    score: 0,
    best: typeof window !== 'undefined' ? readBestScore() : 0,
    eaten: 0,
    remaining: 0,
    totalPillars: 0,
    length: 4,
    status: 'playing',
  }));
  const gameActionsRef = useRef({
    setDir: null,
    togglePause: null,
    restart: null,
  });

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const scrollContainerRef = useRef(null);

  const isPastYearSelected = pastYears.includes(selectedYear);

  // Close year dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsYearDropdownOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsYearDropdownOpen(false);
      }
    };
    if (isYearDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isYearDropdownOpen]);

  // On mobile screens, auto-scroll to latest contributions on the right only on initial load
  const hasAutoScrolledRef = useRef(false);
  useEffect(() => {
    if (!isLoading && !hasAutoScrolledRef.current && scrollContainerRef.current && typeof window !== 'undefined' && window.innerWidth < 768) {
      let rafId;
      const timer = setTimeout(() => {
        rafId = requestAnimationFrame(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollLeft = scrollContainerRef.current.scrollWidth;
            hasAutoScrolledRef.current = true;
          }
        });
      }, 250);
      return () => {
        clearTimeout(timer);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }
  }, [isLoading]);

  // Instant, interruptible 3D <-> 2D <-> Play switcher
  const handleSwitchView = useCallback((targetView) => {
    setActiveView((prev) => {
      if (prev === targetView) return prev;
      return targetView;
    });
    setHoveredCell(null);
  }, []);

  // Keyboard controls while Commit Snake Play mode is active
  useEffect(() => {
    if (!isPlayMode) return undefined;

    const handleKeyDown = (e) => {
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) {
        return;
      }

      const actions = gameActionsRef.current;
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
          if (snakeHud.status === 'gameover' || snakeHud.status === 'cleared') {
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
          handleSwitchView('3d');
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlayMode, snakeHud.status, handleSwitchView]);

  // Stable hover callback so memoized layers never re-render on tooltip moves
  const handleHoverCell = useCallback((cell, targetEl, clientX, clientY) => {
    if (!cell) {
      setHoveredCell(null);
      return;
    }

    let targetX = 0;
    let targetY = 0;

    if (targetEl && typeof targetEl.getBoundingClientRect === 'function') {
      const rect = targetEl.getBoundingClientRect();
      targetX = rect.left + rect.width / 2;
      targetY = rect.top;
    } else if (typeof clientX === 'number' && typeof clientY === 'number') {
      targetX = clientX;
      targetY = clientY;
    }

    if (targetX && targetY) {
      setTooltipPos({ x: targetX, y: targetY });
      setHoveredCell(cell);
    }
  }, []);

  // Cache data across years
  const cacheRef = useRef({});

  const fetchData = useCallback(async (year) => {
    if (cacheRef.current[year]) {
      setData(cacheRef.current[year]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=${year}`);
      if (!res.ok) {
        throw new Error(`Failed to fetch activity (${res.status})`);
      }
      const json = await res.json();
      cacheRef.current[year] = json;
      setData(json);
    } catch (err) {
      console.error('GitHub telemetry fetch error:', err);
      setError(err.message || 'Unable to load telemetry data');
    } finally {
      setIsLoading(false);
    }
  }, [username]);

  useEffect(() => {
    fetchData(selectedYear);
  }, [selectedYear, fetchData]);

  // Compute 52/53-week matrix and stats
  const { stats, monthLabels, dateRangeStr } = useMemo(() => {
    if (!data || !data.contributions || data.contributions.length === 0) {
      return { weeks: [], stats: null, monthLabels: [], dateRangeStr: '' };
    }

    const list = data.contributions;
    const total = list.reduce((acc, cur) => acc + cur.count, 0);

    let maxStreak = 0;
    let curStreak = 0;
    let peakDay = { date: '', count: 0 };
    const dayTotals = [0, 0, 0, 0, 0, 0, 0];

    list.forEach((item) => {
      if (item.count > 0) {
        curStreak += 1;
        if (curStreak > maxStreak) maxStreak = curStreak;
      } else {
        curStreak = 0;
      }

      if (item.count > peakDay.count) {
        peakDay = { date: item.date, count: item.count };
      }

      const d = new Date(item.date);
      const dayIndex = d.getUTCDay();
      dayTotals[dayIndex] += item.count;
    });

    let busiestDayIdx = 0;
    let maxDayCount = -1;
    dayTotals.forEach((cnt, idx) => {
      if (cnt > maxDayCount) {
        maxDayCount = cnt;
        busiestDayIdx = idx;
      }
    });

    const weeksCols = [];
    let currentWeek = [];

    const firstDate = new Date(list[0].date);
    const startDayOfWeek = firstDate.getUTCDay();
    for (let i = 0; i < startDayOfWeek; i++) {
      currentWeek.push(null);
    }

    list.forEach((item) => {
      currentWeek.push(item);
      if (currentWeek.length === 7) {
        weeksCols.push(currentWeek);
        currentWeek = [];
      }
    });

    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null);
      }
      weeksCols.push(currentWeek);
    }

    const labels = [];
    let lastMonth = -1;
    weeksCols.forEach((week, colIdx) => {
      const firstValid = week.find((d) => d !== null);
      if (firstValid) {
        const d = new Date(firstValid.date);
        const m = d.getUTCMonth();
        if (m !== lastMonth) {
          labels.push({ colIndex: colIdx, label: MONTH_NAMES[m] });
          lastMonth = m;
        }
      }
    });

    const firstD = list[0].date;
    const lastD = list[list.length - 1].date;
    const dateRange = `${firstD} / ${lastD}`;

    return {
      weeks: weeksCols,
      monthLabels: labels,
      dateRangeStr: dateRange,
      stats: {
        total,
        currentStreak: curStreak,
        maxStreak,
        peakDay,
        busiestDayName: DAY_NAMES[busiestDayIdx],
        velocityAvg: (total / Math.max(1, weeksCols.length)).toFixed(1),
        stars: 135,
        forks: 14
      }
    };
  }, [data]);

  // Format date for tooltip
  const formatTooltipDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    const d = new Date(year, parseInt(month, 10) - 1, day);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const currentThemePalette = isDark ? PROFILE_3D_PALETTES.dark : PROFILE_3D_PALETTES.light;

  return (
    <section id="github-telemetry" className="gh-telemetry-section">
      {/* Ambient background glow */}
      <div className="gh-telemetry-ambient-glow" aria-hidden="true" />

      <div className="gh-telemetry-container">
        {/* Main Header (Clean, unscattered Year + View Toggle) */}
        <div className="gh-main-header">
          {/* Left: Dynamic Year Controls (2026+, No Last 12 Mos) */}
          <div className="gh-header-left">
            <div className="gh-period-controls" role="group" aria-label="Contribution Year">
              {/* Primary Year Button (e.g. 2026, or 2027 in 2027) */}
              <button
                type="button"
                className={`gh-year-btn ${selectedYear === latestYear ? 'active' : ''}`}
                onClick={() => {
                  setSelectedYear(latestYear);
                  setIsYearDropdownOpen(false);
                }}
              >
                {latestYear}
              </button>

              {/* Dynamic Past Years Dropdown (Appears when past years like 2026 exist in 2027+) */}
              {pastYears.length > 0 && (
                <div className="gh-year-dropdown-wrap" ref={dropdownRef}>
                  <button
                    type="button"
                    className={`gh-year-btn gh-dropdown-trigger ${isPastYearSelected ? 'active' : ''}`}
                    onClick={() => setIsYearDropdownOpen((prev) => !prev)}
                    aria-expanded={isYearDropdownOpen}
                    aria-haspopup="true"
                  >
                    <span>
                      {isPastYearSelected ? selectedYear : (pastYears.length === 1 ? pastYears[0] : 'Past Years')}
                    </span>
                    <ChevronDown size={13} className={`gh-chevron ${isYearDropdownOpen ? 'open' : ''}`} />
                  </button>

                  {isYearDropdownOpen && (
                    <div className="gh-year-dropdown-menu" role="menu">
                      {pastYears.map((y) => (
                        <button
                          key={y}
                          type="button"
                          role="menuitem"
                          className={`gh-year-dropdown-item ${selectedYear === y ? 'active' : ''}`}
                          onClick={() => {
                            setSelectedYear(y);
                            setIsYearDropdownOpen(false);
                          }}
                        >
                          {y} Contributions
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Segmented View Switcher (3D Isometric, 2D Grid, Play Snake) */}
          <div className="gh-header-controls">
            <div className="gh-segmented-control" role="tablist" aria-label="Telemetry View Mode">
              <button
                type="button"
                role="tab"
                aria-selected={activeView === '3d'}
                className={`gh-segment-btn ${activeView === '3d' ? 'active' : ''}`}
                onClick={() => handleSwitchView('3d')}
                title="3D Contribution Graph"
              >
                <Box size={14} />
                <span>3D</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === '2d'}
                className={`gh-segment-btn ${activeView === '2d' ? 'active' : ''}`}
                onClick={() => handleSwitchView('2d')}
                title="2D Contribution Graph"
              >
                <Layers size={14} />
                <span>2D</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === 'play'}
                className={`gh-segment-btn gh-segment-play ${activeView === 'play' ? 'active' : ''}`}
                onClick={() => handleSwitchView('play')}
                title="Play 3D Commit Snake"
              >
                <Gamepad2 size={14} />
                <span>Play</span>
              </button>
            </div>
          </div>
        </div>

        {/* Viewport Content */}
        <div className="gh-viewport-wrapper">
          {isLoading && <BentoSkeleton />}

          {error && !isLoading && (
            <div className="gh-error-state">
              <AlertCircle size={28} className="gh-error-icon" />
              <p className="gh-error-text">Failed to fetch telemetry data: {error}</p>
              <button
                type="button"
                onClick={() => fetchData(selectedYear)}
                className="gh-retry-btn"
              >
                <RefreshCw size={14} />
                <span>Retry Request</span>
              </button>
            </div>
          )}

          {!isLoading && !error && (
            <div className="gh-unified-telemetry-container">
              {/* Fixed Stats Summary Bar / Commit Snake Game HUD */}
              {!isPlayMode ? (
                <div className="gh-stats-bar">
                  <div className="gh-stats-left">
                    <div className="gh-stats-count-wrap">
                      <span className="gh-stats-count">{stats ? stats.total : 0}</span>
                      <span className="gh-stats-label">contributions</span>
                    </div>
                  </div>

                  <div className="gh-stats-daterange">
                    <span>{dateRangeStr || `${selectedYear}-01-01 / ${selectedYear}-12-31`}</span>
                  </div>
                </div>
              ) : (
                <div className="gh-stats-bar gh-game-hud" role="status" aria-live="polite">
                  <div className="gh-game-metrics">
                    <div className="gh-game-stat">
                      <span className="gh-game-stat-label">SCORE</span>
                      <span className="gh-game-stat-value">{snakeHud.score}</span>
                    </div>
                    <span className="gh-game-divider" aria-hidden="true" />
                    <div className="gh-game-stat">
                      <span className="gh-game-stat-label">
                        <Trophy size={11} className="gh-game-trophy" />
                        BEST
                      </span>
                      <span className="gh-game-stat-value">{snakeHud.best}</span>
                    </div>
                    <span className="gh-game-divider" aria-hidden="true" />
                    <div className="gh-game-stat">
                      <span className="gh-game-stat-label">LEFT</span>
                      <span className="gh-game-stat-value">{snakeHud.remaining}</span>
                    </div>
                  </div>

                  <div className="gh-game-actions">
                    <span className="gh-game-keys-hint">WASD / Arrows · Space · Esc</span>
                    <button
                      type="button"
                      className="gh-game-ctrl-btn"
                      onClick={() => {
                        if (snakeHud.status === 'gameover' || snakeHud.status === 'cleared') {
                          gameActionsRef.current.restart?.();
                        } else {
                          gameActionsRef.current.togglePause?.();
                        }
                      }}
                      aria-label={snakeHud.status === 'paused' ? 'Resume game' : 'Pause game'}
                      title={snakeHud.status === 'paused' ? 'Resume (Space)' : 'Pause (Space)'}
                    >
                      {snakeHud.status === 'paused' ? <Play size={13} /> : <Pause size={13} />}
                      <span>{snakeHud.status === 'paused' ? 'Resume' : 'Pause'}</span>
                    </button>
                    <button
                      type="button"
                      className="gh-game-ctrl-btn"
                      onClick={() => gameActionsRef.current.restart?.()}
                      aria-label="Restart game"
                      title="Restart (R)"
                    >
                      <RotateCcw size={13} />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Stage Shell: Keeps Game Overlays centered even when mobile grid scrolls */}
              <div className="gh-stage-shell">
                {/* Horizontally Scrollable Grid Container */}
                <div
                  className={`gh-3d-profile-container ${isPlayMode ? 'is-playing' : ''}`}
                  ref={scrollContainerRef}
                >
                  <ProfileTelemetrySvg
                    contributions={data?.contributions || []}
                    monthLabels={monthLabels}
                    themePalette={currentThemePalette}
                    isDark={isDark}
                    activeView={activeView}
                    onHoverCell={handleHoverCell}
                    onGameHudChange={setSnakeHud}
                    gameActionsRef={gameActionsRef}
                    scrollContainerRef={scrollContainerRef}
                  />
                </div>

                {/* Crisp Frosted State Overlay (Paused / Game Over / Year Cleared) */}
                {isPlayMode && snakeHud.status !== 'playing' && (
                  <div className="gh-game-overlay" role="dialog" aria-modal="false">
                    <div className="gh-game-modal">
                      <span className={`gh-game-badge ${snakeHud.status}`}>
                        {snakeHud.status === 'paused'
                          ? 'PAUSED'
                          : snakeHud.status === 'cleared'
                            ? 'YEAR CLEARED'
                            : 'GAME OVER'}
                      </span>

                      <div className="gh-game-modal-scores">
                        <div className="gh-game-modal-metric">
                          <span>Score</span>
                          <strong>{snakeHud.score}</strong>
                        </div>
                        <div className="gh-game-modal-metric">
                          <span>Best</span>
                          <strong>{snakeHud.best}</strong>
                        </div>
                        <div className="gh-game-modal-metric">
                          <span>Commits</span>
                          <strong>{snakeHud.eaten}</strong>
                        </div>
                      </div>

                      <div className="gh-game-modal-btns">
                        {snakeHud.status === 'paused' ? (
                          <button
                            type="button"
                            className="gh-game-primary-btn"
                            onClick={() => gameActionsRef.current.togglePause?.()}
                          >
                            <Play size={14} />
                            <span>Resume</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="gh-game-primary-btn"
                            onClick={() => gameActionsRef.current.restart?.()}
                          >
                            <RotateCcw size={14} />
                            <span>Play Again</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="gh-game-secondary-btn"
                          onClick={() => handleSwitchView('3d')}
                        >
                          <span>3D View</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Mobile/Touch D-Pad (Only in Play mode on touch/mobile viewports) */}
              {isPlayMode && (
                <div className="gh-touch-dpad-wrap" aria-label="Snake touch controls">
                  <span className="gh-touch-hint">Swipe board or tap arrows</span>
                  <div className="gh-touch-dpad">
                    <button
                      type="button"
                      className="gh-dpad-btn gh-dpad-up"
                      aria-label="Move Up"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        gameActionsRef.current.setDir?.(SNAKE_DIRS.UP);
                      }}
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      type="button"
                      className="gh-dpad-btn gh-dpad-left"
                      aria-label="Move Left"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        gameActionsRef.current.setDir?.(SNAKE_DIRS.LEFT);
                      }}
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="gh-dpad-btn gh-dpad-down"
                      aria-label="Move Down"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        gameActionsRef.current.setDir?.(SNAKE_DIRS.DOWN);
                      }}
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      type="button"
                      className="gh-dpad-btn gh-dpad-right"
                      aria-label="Move Right"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        gameActionsRef.current.setDir?.(SNAKE_DIRS.RIGHT);
                      }}
                    >
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Footer: @DmitzDev link on the Left, Legend on the Right */}
              <div className="gh-heatmap-footer">
                <a
                  href={GITHUB_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gh-username-link"
                  title="Open GitHub Profile"
                >
                  <span>@{username}</span>
                  <ExternalLink size={12} className="gh-external-icon" />
                </a>

                <div className="gh-legend-group">
                  <span className="gh-legend-label">Less</span>
                  <div className="gh-legend-cells">
                    {currentThemePalette.contribColors.map((color, idx) => (
                      <span
                        key={`legend-${idx}`}
                        className={`gh-legend-cell level-${idx}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <span className="gh-legend-label">More</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Interactive Tooltip via Portal directly in document.body (Free from parent transform bounds!) */}
      {!isPlayMode && hoveredCell && typeof document !== 'undefined' && createPortal(
        <div
          className="gh-floating-tooltip"
          style={{
            left: `${tooltipPos.x}px`,
            top: `${tooltipPos.y - 10}px`
          }}
        >
          <div className="gh-tooltip-header">
            <span className="gh-tooltip-count">
              {hoveredCell.count === 0 ? 'No contributions' : `${hoveredCell.count} contribution${hoveredCell.count > 1 ? 's' : ''}`}
            </span>
          </div>
          <span className="gh-tooltip-date">{formatTooltipDate(hoveredCell.date)}</span>
        </div>,
        document.body
      )}
    </section>
  );
}

/* ==========================================================================
   UNIFIED TELEMETRY SHOWCASE (REALISTIC 3D ISOMETRIC PRISMS + 2D GRID)
   High-DPI HTML5 Canvas for 60/120fps rising/sinking 3D prisms + memoized
   2D SVG grid with seamless choreographed handoff on mobile and desktop.
   ========================================================================== */
const SVG_WIDTH = 1160;
const SVG_HEIGHT = 180;
const STEP_X = 19.5;
const STEP_Y = 15;
const SKEW_X = 4;
const W_CELL = 15.5;
const D_DEPTH = 4.0;
const H_DEPTH = 7.5;
const OFFSET_X = 58;
const OFFSET_Y = 56;

const WEEKDAYS_META = [
  { label: 'Mon', day: 1 },
  { label: 'Wed', day: 3 },
  { label: 'Fri', day: 5 }
];

const CANVAS_METRICS = {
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
};

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const TelemetryCanvas3D = memo(function TelemetryCanvas3D({
  bars,
  monthLabels,
  themePalette,
  isDark,
  isActive,
  isPlayMode,
  onHoverCell,
  onSinkComplete,
  onGameHudChange,
  gameActionsRef,
  scrollContainerRef,
}) {
  const canvasRef = useRef(null);
  const progressRef = useRef(0); // 0 = flat on floor, 1 = full 3D height
  const rafRef = useRef(null);
  const gameRafRef = useRef(null);
  const snakeStateRef = useRef(null);
  const touchStartRef = useRef(null);
  const hoveredIdxRef = useRef(-1);
  const barsRef = useRef(bars);
  const monthLabelsRef = useRef(monthLabels);
  const paletteRef = useRef(themePalette);
  const isDarkRef = useRef(isDark);

  barsRef.current = bars;
  monthLabelsRef.current = monthLabels;
  paletteRef.current = themePalette;
  isDarkRef.current = isDark;

  const drawFrame = useCallback((rawProgress, isRising) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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
    ctx.clearRect(0, 0, SVG_WIDTH, SVG_HEIGHT);

    const palette = paletteRef.current;
    const months = monthLabelsRef.current;
    const list = barsRef.current;
    const hoveredIdx = hoveredIdxRef.current;

    // Month labels
    ctx.font = "600 12px 'JetBrains Mono', monospace";
    ctx.fillStyle = palette.weakColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < months.length; i++) {
      const m = months[i];
      ctx.fillText(m.label, OFFSET_X + m.colIndex * STEP_X, 20);
    }

    // 3D Weekday labels
    ctx.font = "500 11px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    for (let i = 0; i < WEEKDAYS_META.length; i++) {
      const w = WEEKDAYS_META[i];
      ctx.fillText(w.label, OFFSET_X - w.day * SKEW_X - 10, OFFSET_Y + w.day * STEP_Y + 4);
    }

    // Draw isometric floor tiles & rising/sinking 3D prisms (back-to-front)
    ctx.lineWidth = 0.8;
    ctx.lineJoin = 'round';
    const waveSpread = 0.24;

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const { x, y, h, shades, isZero, week } = b;
      const isHovered = i === hoveredIdx;

      const xRight = x + W_CELL;
      const xBackLeft = x + D_DEPTH;
      const xBackRight = xRight + D_DEPTH;
      const yBack = y - H_DEPTH;

      if (isZero) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(xRight, y);
        ctx.lineTo(xBackRight, yBack);
        ctx.lineTo(xBackLeft, yBack);
        ctx.closePath();
        ctx.fillStyle = shades.top;
        ctx.fill();
        if (isHovered) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fill();
        }
        ctx.strokeStyle = shades.stroke;
        ctx.stroke();
        continue;
      }

      // Per-week wave stagger for smooth rising & sinking
      const delayFrac = (week / 52) * waveSpread;
      const localT = Math.max(0, Math.min(1, (rawProgress - delayFrac) / (1 - waveSpread)));
      const eased = isRising ? easeOutCubic(localT) : easeInOutCubic(localT);
      const curH = h * eased;

      if (curH <= 0.25) {
        // Sunk flat on the floor
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(xRight, y);
        ctx.lineTo(xBackRight, yBack);
        ctx.lineTo(xBackLeft, yBack);
        ctx.closePath();
        ctx.fillStyle = shades.top;
        ctx.fill();
        ctx.strokeStyle = shades.stroke;
        ctx.stroke();
        continue;
      }

      const yTop = y - curH;
      const yBackTop = yTop - H_DEPTH;

      // Ground shadow
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(xRight, y);
      ctx.lineTo(xBackRight, yBack);
      ctx.lineTo(xBackLeft, yBack);
      ctx.closePath();
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.22 * eased).toFixed(3)})`;
      ctx.fill();

      // Front face (85% tone)
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(xRight, yTop);
      ctx.lineTo(xRight, y);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fillStyle = shades.front;
      ctx.fill();
      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.fill();
      }
      ctx.strokeStyle = shades.stroke;
      ctx.stroke();

      // Right face (68% shadow tone)
      ctx.beginPath();
      ctx.moveTo(xRight, yTop);
      ctx.lineTo(xBackRight, yBackTop);
      ctx.lineTo(xBackRight, yBack);
      ctx.lineTo(xRight, y);
      ctx.closePath();
      ctx.fillStyle = shades.right;
      ctx.fill();
      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();
      }
      ctx.strokeStyle = shades.stroke;
      ctx.stroke();

      // Top face (100% illuminated tone)
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(xRight, yTop);
      ctx.lineTo(xBackRight, yBackTop);
      ctx.lineTo(xBackLeft, yBackTop);
      ctx.closePath();
      ctx.fillStyle = shades.top;
      ctx.fill();
      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
        ctx.fill();
      }
      ctx.strokeStyle = isHovered ? '#34d399' : shades.stroke;
      ctx.stroke();
    }
  }, []);

  // Animate pillars smoothly rising (0 -> 1) when 3D is active, sinking (1 -> 0) when switching to 2D
  useEffect(() => {
    if (isPlayMode) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      progressRef.current = 1;
      return undefined;
    }

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const target = isActive ? 1 : 0;

    if (prefersReduced) {
      progressRef.current = target;
      drawFrame(target, isActive);
      if (!isActive) onSinkComplete(true);
      return;
    }

    const startVal = progressRef.current;
    const distance = Math.abs(target - startVal);
    if (distance < 0.001) {
      drawFrame(target, isActive);
      if (!isActive) onSinkComplete(true);
      return;
    }

    // Rising is slightly lusher (420ms), sinking is snappy (300ms)
    const duration = (isActive ? 420 : 300) * distance;
    let startTime = null;
    let handoffTriggered = false;

    const tick = (now) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const current = startVal + (target - startVal) * t;
      progressRef.current = current;

      drawFrame(current, isActive);

      // Hand off to 2D layer right as pillars finish flattening
      if (!isActive && !handoffTriggered && current <= 0.12) {
        handoffTriggered = true;
        onSinkComplete(true);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        progressRef.current = target;
        rafRef.current = null;
        if (!isActive && !handoffTriggered) {
          onSinkComplete(true);
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isActive, isPlayMode, drawFrame, onSinkComplete]);

  // Redraw static 3D frame immediately when data or theme changes (non-play mode)
  useEffect(() => {
    if (!isPlayMode) {
      drawFrame(progressRef.current, isActive);
    }
  }, [bars, monthLabels, themePalette, isActive, isPlayMode, drawFrame]);

  // Render a single high-DPI Commit Snake frame
  const renderGameFrame = useCallback((nowMs) => {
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

  // Keep mobile horizontal scroll container smoothly centered around the snake head
  const followSnakeScroll = useCallback((state, instant = false) => {
    const scroller = scrollContainerRef?.current;
    if (!scroller || scroller.scrollWidth <= scroller.clientWidth + 4) return;

    const headLogicalX = getSnakeHeadCanvasX(state, CANVAS_METRICS);
    const pixelX = (headLogicalX / SVG_WIDTH) * scroller.scrollWidth;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    const desired = Math.max(0, Math.min(maxScroll, pixelX - scroller.clientWidth * 0.5));

    if (instant || Math.abs(desired - scroller.scrollLeft) > scroller.clientWidth * 0.65) {
      scroller.scrollLeft = desired;
    } else {
      scroller.scrollLeft += (desired - scroller.scrollLeft) * 0.14;
    }
  }, [scrollContainerRef]);

  // Commit Snake 60/120fps game loop (0% CPU when paused/ended/exited)
  useEffect(() => {
    if (!isPlayMode) {
      if (gameRafRef.current) {
        cancelAnimationFrame(gameRafRef.current);
        gameRafRef.current = null;
      }
      snakeStateRef.current = null;
      if (gameActionsRef?.current) {
        gameActionsRef.current.setDir = null;
        gameActionsRef.current.togglePause = null;
        gameActionsRef.current.restart = null;
      }
      return undefined;
    }

    hoveredIdxRef.current = -1;
    onHoverCell(null);

    let lastTime = performance.now();

    const startLoop = () => {
      if (gameRafRef.current) return;
      lastTime = performance.now();

      const loop = (now) => {
        const state = snakeStateRef.current;
        if (!state) {
          gameRafRef.current = null;
          return;
        }

        const dt = now - lastTime;
        lastTime = now;

        const hudChanged = advanceSnakeSimulation(state, dt, now, CANVAS_METRICS);
        if (hudChanged) {
          onGameHudChange(getSnakeHudSnapshot(state));
        }

        renderGameFrame(now);

        if (state.status === 'playing') {
          followSnakeScroll(state, false);
        }

        const hasEffects =
          state.particles.length > 0 ||
          state.popups.length > 0 ||
          state.collapsing.size > 0 ||
          state.crashFlashMs > 0;

        if (state.status === 'playing' || hasEffects) {
          gameRafRef.current = requestAnimationFrame(loop);
        } else {
          gameRafRef.current = null;
        }
      };

      gameRafRef.current = requestAnimationFrame(loop);
    };

    const initGame = () => {
      const fresh = createSnakeState(barsRef.current);
      snakeStateRef.current = fresh;
      onGameHudChange(getSnakeHudSnapshot(fresh));
      renderGameFrame(performance.now());
      followSnakeScroll(fresh, true);
      startLoop();
    };

    if (gameActionsRef?.current) {
      gameActionsRef.current.setDir = (dir) => {
        const st = snakeStateRef.current;
        if (!st) return;
        if (st.status === 'paused') {
          st.status = 'playing';
          onGameHudChange(getSnakeHudSnapshot(st));
          startLoop();
        }
        queueSnakeDirection(st, dir);
      };
      gameActionsRef.current.togglePause = () => {
        const st = snakeStateRef.current;
        if (!st || st.status === 'gameover' || st.status === 'cleared') return;
        st.status = st.status === 'paused' ? 'playing' : 'paused';
        onGameHudChange(getSnakeHudSnapshot(st));
        if (st.status === 'playing') {
          startLoop();
        } else {
          renderGameFrame(performance.now());
        }
      };
      gameActionsRef.current.restart = () => {
        initGame();
      };
    }

    initGame();

    return () => {
      if (gameRafRef.current) {
        cancelAnimationFrame(gameRafRef.current);
        gameRafRef.current = null;
      }
    };
  }, [isPlayMode, bars, renderGameFrame, followSnakeScroll, onGameHudChange, onHoverCell, gameActionsRef]);

  // Redraw immediately on theme switch while paused or game over
  useEffect(() => {
    if (isPlayMode && snakeStateRef.current) {
      renderGameFrame(performance.now());
    }
  }, [themePalette, isDark, isPlayMode, renderGameFrame]);

  // Hit-test pointer against 3D bars (front-to-back)
  const hitTestPointer = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const scaleX = SVG_WIDTH / rect.width;
    const scaleY = SVG_HEIGHT / rect.height;
    const lx = (clientX - rect.left) * scaleX;
    const ly = (clientY - rect.top) * scaleY;

    const list = barsRef.current;
    const progress = progressRef.current;

    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      const curH = b.isZero ? 0 : b.h * progress;
      const minX = b.x;
      const maxX = b.x + W_CELL + D_DEPTH;
      const minY = b.y - curH - H_DEPTH;
      const maxY = b.y;

      if (lx >= minX && lx <= maxX && ly >= minY && ly <= maxY) {
        const anchorX = rect.left + ((b.x + (W_CELL + D_DEPTH) * 0.5) / scaleX);
        const anchorY = rect.top + ((b.y - curH - H_DEPTH) / scaleY);
        return { idx: i, bar: b, anchorX, anchorY };
      }
    }
    return null;
  }, []);

  const handlePointerMove = useCallback((e) => {
    if (!isActive || isPlayMode) return;
    const hit = hitTestPointer(e.clientX, e.clientY);
    const nextIdx = hit ? hit.idx : -1;

    if (nextIdx !== hoveredIdxRef.current) {
      hoveredIdxRef.current = nextIdx;
      drawFrame(progressRef.current, true);
    }

    if (hit) {
      onHoverCell(hit.bar.cal, null, hit.anchorX, hit.anchorY);
    } else {
      onHoverCell(null);
    }
  }, [isActive, isPlayMode, hitTestPointer, drawFrame, onHoverCell]);

  const handlePointerLeave = useCallback(() => {
    if (isPlayMode) return;
    if (hoveredIdxRef.current !== -1) {
      hoveredIdxRef.current = -1;
      drawFrame(progressRef.current, isActive);
    }
    onHoverCell(null);
  }, [drawFrame, isActive, isPlayMode, onHoverCell]);

  const handleTouchStart = useCallback((e) => {
    if (!isPlayMode || !e.touches || e.touches.length === 0) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }, [isPlayMode]);

  const handleTouchEnd = useCallback((e) => {
    if (!isPlayMode || !touchStartRef.current || !e.changedTouches || e.changedTouches.length === 0) {
      return;
    }
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      gameActionsRef?.current?.setDir?.(dx > 0 ? SNAKE_DIRS.RIGHT : SNAKE_DIRS.LEFT);
    } else {
      gameActionsRef?.current?.setDir?.(dy > 0 ? SNAKE_DIRS.DOWN : SNAKE_DIRS.UP);
    }
  }, [isPlayMode, gameActionsRef]);

  return (
    <canvas
      ref={canvasRef}
      width={SVG_WIDTH}
      height={SVG_HEIGHT}
      className={`gh-profile-3d-svg gh-canvas-3d ${isPlayMode ? 'is-playing' : ''}`}
      role="img"
      aria-label={isPlayMode ? '3D Isometric Commit Snake Game' : '3D GitHub Contribution Graph'}
      onMouseMove={handlePointerMove}
      onClick={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    />
  );
});

const TelemetrySvg2D = memo(function TelemetrySvg2D({
  bars,
  monthLabels,
  themePalette,
  isVisible,
  onHoverCell
}) {
  const handlePointerEvent = useCallback((e) => {
    const node = e.target.closest('[data-bar-idx]');
    if (!node) return;
    const idx = Number(node.getAttribute('data-bar-idx'));
    const bar = bars[idx];
    if (bar) {
      onHoverCell(bar.cal, node, e.clientX, e.clientY);
    }
  }, [bars, onHoverCell]);

  const handleMouseLeave = useCallback(() => {
    onHoverCell(null);
  }, [onHoverCell]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
      className={`gh-profile-3d-svg gh-svg-layer gh-svg-layer-2d ${isVisible ? 'gh-layer-active' : 'gh-layer-inactive'}`}
      role="img"
      aria-label="2D GitHub Contribution Graph"
      aria-hidden={!isVisible}
      onMouseOver={handlePointerEvent}
      onClick={handlePointerEvent}
      onMouseLeave={handleMouseLeave}
    >
      {/* Month Labels */}
      <g className="gh-months-layer">
        {monthLabels.map((m, i) => (
          <text
            key={`m2d-${m.label}-${i}`}
            x={OFFSET_X + m.colIndex * STEP_X}
            y={20}
            fontSize="12px"
            fontWeight="600"
            fill={themePalette.weakColor}
            fontFamily="'JetBrains Mono', monospace"
          >
            {m.label}
          </text>
        ))}
      </g>

      {/* 2D Weekday Labels */}
      <g className="gh-2d-weekdays-layer">
        {WEEKDAYS_META.map((w) => (
          <text
            key={`2d-${w.label}`}
            x={OFFSET_X - 12}
            y={36 + w.day * 17.5 + 12}
            textAnchor="end"
            fontSize="11px"
            fontWeight="500"
            fill={themePalette.weakColor}
            fontFamily="'JetBrains Mono', monospace"
          >
            {w.label}
          </text>
        ))}
      </g>

      {/* 2D Flat Grid Cells */}
      <g className="gh-2d-layer">
        {bars.map((b, idx) => {
          const { x2d, y2d, cal, shades, isZero } = b;
          return (
            <rect
              key={`cell-2d-${cal.date}-${idx}`}
              data-bar-idx={idx}
              x={x2d}
              y={y2d}
              width={15.5}
              height={15.5}
              rx={3.5}
              ry={3.5}
              fill={shades.top}
              stroke={isZero ? shades.stroke : 'none'}
              strokeWidth={isZero ? '0.8' : '0'}
              className={`gh-2d-cell ${cal.level > 0 ? `level-${cal.level}` : 'level-0'}`}
              cursor="pointer"
            />
          );
        })}
      </g>
    </svg>
  );
});

const ProfileTelemetrySvg = memo(function ProfileTelemetrySvg({
  contributions,
  monthLabels,
  themePalette,
  isDark,
  onHoverCell,
  activeView,
  onGameHudChange,
  gameActionsRef,
  scrollContainerRef,
}) {
  // Controls the choreographed crossfade: 2D only appears once 3D pillars finish sinking
  const [show2DLayer, setShow2DLayer] = useState(activeView === '2d');
  const is3DCanvasActive = activeView === '3d' || activeView === 'play';

  useEffect(() => {
    if (is3DCanvasActive) {
      setShow2DLayer(false);
    }
  }, [is3DCanvasActive]);

  const handleSinkComplete = useCallback((done) => {
    if (done) setShow2DLayer(true);
  }, []);

  // Shading for realistic solid 3D faces (top illuminated, front medium, right shadow)
  const paletteShades = useMemo(() => {
    const getShades = (hex, idx) => {
      if (idx === 0) {
        return {
          top: themePalette.contribColors[0],
          front: themePalette.level0Front,
          right: themePalette.level0Right,
          stroke: themePalette.level0Stroke
        };
      }

      const num = parseInt(hex.replace('#', ''), 16);
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;

      const shade = (f) => {
        const toHex = (v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
        return '#' + toHex(r * f) + toHex(g * f) + toHex(b * f);
      };

      return {
        top: hex,
        front: shade(0.85),
        right: shade(0.68),
        stroke: shade(0.55)
      };
    };

    return themePalette.contribColors.map((c, idx) => getShades(c, idx));
  }, [themePalette]);

  // Compute 3D and 2D bars once per year/theme
  const bars = useMemo(() => {
    if (!contributions || contributions.length === 0) return [];

    const firstDate = new Date(contributions[0].date);
    const toEpochDays = (d) => Math.floor(d.getTime() / (24 * 60 * 60 * 1000));
    const sundayOfFirstWeek = toEpochDays(firstDate) - firstDate.getUTCDay();

    const items = contributions.map((cal) => {
      const calDate = new Date(cal.date);
      const week = Math.floor((toEpochDays(calDate) - sundayOfFirstWeek) / 7);
      const dayOfWeek = calDate.getUTCDay(); // 0 = sun, 1 = mon ...

      const x3d = OFFSET_X + week * STEP_X - dayOfWeek * SKEW_X;
      const y3d = OFFSET_Y + dayOfWeek * STEP_Y;

      const x2d = OFFSET_X + week * STEP_X;
      const y2d = 36 + dayOfWeek * 17.5;

      const h = cal.count === 0
        ? 0
        : Math.min(48, Math.log10(cal.count / 8 + 1) * 34 + 10);

      const shades = paletteShades[cal.level] || paletteShades[0];

      return {
        cal,
        week,
        dayOfWeek,
        x: +x3d.toFixed(1),
        y: +y3d.toFixed(1),
        x2d: +x2d.toFixed(1),
        y2d: +y2d.toFixed(1),
        h: +h.toFixed(1),
        shades,
        isZero: cal.count === 0
      };
    });

    items.sort((a, b) => {
      if (a.dayOfWeek !== b.dayOfWeek) {
        return a.dayOfWeek - b.dayOfWeek;
      }
      return a.week - b.week;
    });

    return items;
  }, [contributions, paletteShades]);

  return (
    <div className="gh-3d-svg-wrapper">
      <div className={`gh-svg-layer gh-svg-layer-3d ${!show2DLayer ? 'gh-layer-active' : 'gh-layer-inactive'}`}>
        <TelemetryCanvas3D
          bars={bars}
          monthLabels={monthLabels}
          themePalette={themePalette}
          isDark={isDark}
          isActive={is3DCanvasActive}
          isPlayMode={activeView === 'play'}
          onHoverCell={onHoverCell}
          onSinkComplete={handleSinkComplete}
          onGameHudChange={onGameHudChange}
          gameActionsRef={gameActionsRef}
          scrollContainerRef={scrollContainerRef}
        />
      </div>
      <TelemetrySvg2D
        bars={bars}
        monthLabels={monthLabels}
        themePalette={themePalette}
        isVisible={show2DLayer}
        onHoverCell={onHoverCell}
      />
    </div>
  );
});

// Skeleton Loader
function BentoSkeleton() {
  return (
    <div className="gh-skeleton-container" aria-hidden="true">
      <div className="gh-skeleton-header animate-pulse">
        <div className="gh-skeleton-line short" />
        <div className="gh-skeleton-line medium" />
      </div>
      <div className="gh-skeleton-grid animate-pulse">
        {Array.from({ length: 42 }).map((_, i) => (
          <div key={i} className="gh-skeleton-col">
            {Array.from({ length: 7 }).map((_, j) => (
              <div key={j} className="gh-skeleton-cell" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
