import React, { useState, useEffect, useMemo, useRef, useCallback, memo } from 'react';
import { createPortal } from 'react-dom';
import {
  ExternalLink,
  Layers,
  Box,
  RefreshCw,
  AlertCircle,
  ChevronDown,
} from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import './GitHubTelemetry.css';

const DEFAULT_USERNAME = 'DmitzDev';
const GITHUB_PROFILE_URL = `https://github.com/${DEFAULT_USERNAME}`;
const START_YEAR = 2026; // User started using GitHub in 2026

// Reference colors for Studio-Lit 3D Isometric Contributions
const PROFILE_3D_PALETTES = {
  light: {
    isDark: false,
    backgroundColor: '#ffffff',
    foregroundColor: '#0f172a',
    strongColor: '#0f172a',
    weakColor: '#64748b',
    // 0: ceramic white pad, 1: fresh mint, 2: emerald, 3: forest, 4: deep jade
    contribColors: ['#ffffff', '#86efac', '#34d399', '#16a34a', '#15803d'],
    level0Top: '#ffffff',
    level0TopAlt: '#f8fafc',
    level0Front: '#dde5ef',
    level0Right: '#c7d3e2',
    level0Stroke: 'rgba(148, 163, 184, 0.42)',
    deckTopStart: '#f1f5f9',
    deckTopEnd: '#e6edf6',
    deckFrontStart: '#cbd5e1',
    deckFrontEnd: '#b4c2d4',
    deckRightStart: '#9fb0c6',
    deckRightEnd: '#8598b2',
    deckRim: 'rgba(255, 255, 255, 0.92)',
    deckBorder: 'rgba(148, 163, 184, 0.45)',
    castShadow: 'rgba(15, 23, 42, 0.11)',
    specularEdge: 'rgba(255, 255, 255, 0.62)',
    hoverRim: '#059669',
    peakRim: '#047857',
  },
  dark: {
    isDark: true,
    backgroundColor: '#0c0f16',
    foregroundColor: '#f1f5f9',
    strongColor: '#ffffff',
    weakColor: '#94a3b8',
    contribColors: ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'],
    level0Top: '#171f2e',
    level0TopAlt: '#131a27',
    level0Front: '#101622',
    level0Right: '#0b1019',
    level0Stroke: 'rgba(71, 85, 105, 0.42)',
    deckTopStart: '#121826',
    deckTopEnd: '#0b101a',
    deckFrontStart: '#1d2738',
    deckFrontEnd: '#0e1420',
    deckRightStart: '#101725',
    deckRightEnd: '#080c14',
    deckRim: 'rgba(255, 255, 255, 0.14)',
    deckBorder: 'rgba(51, 65, 85, 0.55)',
    castShadow: 'rgba(0, 0, 0, 0.34)',
    specularEdge: 'rgba(255, 255, 255, 0.28)',
    hoverRim: '#34d399',
    peakRim: '#6ee7b7',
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
  const [activeView, setActiveView] = useState('3d'); // '3d' | '2d'
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hoveredCell, setHoveredCell] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const sectionRef = useRef(null);
  const scrollContainerRef = useRef(null);

  // Trigger choreographed 3D skyline rise the first time the section scrolls into view
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || hasEnteredView) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEnteredView]);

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

  // Instant, interruptible 3D <-> 2D switcher
  const handleSwitchView = useCallback((targetView) => {
    setActiveView((prev) => {
      if (prev === targetView) return prev;
      return targetView;
    });
    setHoveredCell(null);
  }, []);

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
    <section id="github-telemetry" className="gh-telemetry-section" ref={sectionRef}>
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

          {/* Right: Segmented View Switcher (3D Isometric and 2D Grid) */}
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
              {/* Fixed Stats Summary Bar (STATIONARY while grid is swiped horizontally) */}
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

              {/* Horizontally Scrollable Grid Container */}
              <div className="gh-3d-profile-container" ref={scrollContainerRef}>
                <ProfileTelemetrySvg
                  contributions={data?.contributions || []}
                  monthLabels={monthLabels}
                  themePalette={currentThemePalette}
                  activeView={activeView}
                  hasEnteredView={hasEnteredView}
                  onHoverCell={handleHoverCell}
                />
              </div>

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
      {hoveredCell && typeof document !== 'undefined' && createPortal(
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
   UNIFIED TELEMETRY SHOWCASE (STUDIO-LIT 3D ISOMETRIC HARDWARE + 2D GRID)
   High-DPI HTML5 Canvas with machined architectural plinth, directional cast
   shadows, vertical AO gradients, specular top bevels, magnetic hover springs,
   and 60/120fps choreographed 3D <-> 2D handoff (0% idle CPU).
   ========================================================================== */
const SVG_WIDTH = 1160;
const SVG_HEIGHT = 212;
const STEP_X = 19.5;
const STEP_Y = 15;
const SKEW_X = 4;
const W_CELL = 15.5;
const D_DEPTH = 4.0;
const H_DEPTH = 7.5;
const OFFSET_X = 58;
const OFFSET_Y = 78;
const LEVEL0_HEIGHT = 2.2;
const PLINTH_THICKNESS = 8.5;

const WEEKDAYS_META = [
  { label: 'Mon', day: 1 },
  { label: 'Wed', day: 3 },
  { label: 'Fri', day: 5 }
];

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const TelemetryCanvas3D = memo(function TelemetryCanvas3D({
  bars,
  monthLabels,
  themePalette,
  isActive,
  hasEnteredView,
  onHoverCell,
  onSinkComplete
}) {
  const canvasRef = useRef(null);
  const progressRef = useRef(0); // 0 = flat on floor, 1 = full 3D height
  const rafRef = useRef(null);
  const hoverRafRef = useRef(null);
  const hoveredIdxRef = useRef(-1);
  const liftValsRef = useRef(new Float32Array(0));
  const hasPlayedIntroRef = useRef(false);
  const barsRef = useRef(bars);
  const monthLabelsRef = useRef(monthLabels);
  const paletteRef = useRef(themePalette);

  barsRef.current = bars;
  monthLabelsRef.current = monthLabels;
  paletteRef.current = themePalette;

  if (liftValsRef.current.length !== bars.length) {
    liftValsRef.current = new Float32Array(bars.length);
  }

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
    const lifts = liftValsRef.current;
    const slabEased = easeOutCubic(Math.max(0, Math.min(1, rawProgress * 1.35)));

    // 1. Month labels (crisp above tallest towers)
    ctx.font = "600 11.5px 'JetBrains Mono', monospace";
    ctx.fillStyle = palette.weakColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < months.length; i++) {
      const m = months[i];
      ctx.fillText(m.label, OFFSET_X + m.colIndex * STEP_X + 2, 16);
    }

    // 2. 3D Weekday labels
    ctx.font = "500 10.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    for (let i = 0; i < WEEKDAYS_META.length; i++) {
      const w = WEEKDAYS_META[i];
      ctx.fillText(w.label, OFFSET_X - w.day * SKEW_X - 14, OFFSET_Y + w.day * STEP_Y + 3);
    }

    if (list.length === 0) return;

    // 3. Machined Architectural 3D Plinth (Base Slab) with grounded drop shadow
    let maxWeek = 52;
    for (let i = 0; i < list.length; i++) {
      if (list[i].week > maxWeek) maxWeek = list[i].week;
    }

    const padX = 9;
    const padY = 6;
    const pTLx = OFFSET_X + D_DEPTH - padX;
    const pTLy = OFFSET_Y - H_DEPTH - padY;
    const pTRx = OFFSET_X + maxWeek * STEP_X + W_CELL + D_DEPTH + padX;
    const pTRy = pTLy;
    const pBRx = OFFSET_X + maxWeek * STEP_X - 6 * SKEW_X + W_CELL + padX;
    const pBRy = OFFSET_Y + 6 * STEP_Y + padY;
    const pBLx = OFFSET_X - 6 * SKEW_X - padX;
    const pBLy = pBRy;
    const slabH = PLINTH_THICKNESS * slabEased;

    if (slabEased > 0.02) {
      // Soft multi-layer ambient contact shadow beneath the machined slab (zero blur filter cost)
      const shadowLayers = palette.isDark
        ? [
            { dx: 5, dy: slabH + 10, alpha: 0.20 * slabEased },
            { dx: 2, dy: slabH + 5, alpha: 0.34 * slabEased },
          ]
        : [
            { dx: 5, dy: slabH + 10, alpha: 0.045 * slabEased },
            { dx: 2, dy: slabH + 5, alpha: 0.08 * slabEased },
          ];

      for (let s = 0; s < shadowLayers.length; s++) {
        const sl = shadowLayers[s];
        ctx.beginPath();
        ctx.moveTo(pTLx + sl.dx, pTLy + sl.dy);
        ctx.lineTo(pTRx + sl.dx, pTRy + sl.dy);
        ctx.lineTo(pBRx + sl.dx, pBRy + sl.dy);
        ctx.lineTo(pBLx + sl.dx, pBLy + sl.dy);
        ctx.closePath();
        ctx.fillStyle = palette.isDark
          ? `rgba(0, 0, 0, ${sl.alpha.toFixed(3)})`
          : `rgba(15, 23, 42, ${sl.alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Plinth Front Thickness Face
      if (slabH > 0.4) {
        const frontGrad = ctx.createLinearGradient(0, pBLy, 0, pBLy + slabH);
        frontGrad.addColorStop(0, palette.deckFrontStart);
        frontGrad.addColorStop(1, palette.deckFrontEnd);
        ctx.beginPath();
        ctx.moveTo(pBLx, pBLy);
        ctx.lineTo(pBRx, pBRy);
        ctx.lineTo(pBRx, pBRy + slabH);
        ctx.lineTo(pBLx, pBLy + slabH);
        ctx.closePath();
        ctx.fillStyle = frontGrad;
        ctx.fill();

        // Plinth Right Thickness Face
        const rightGrad = ctx.createLinearGradient(pBRx, pBRy, pTRx, pTRy + slabH);
        rightGrad.addColorStop(0, palette.deckRightStart);
        rightGrad.addColorStop(1, palette.deckRightEnd);
        ctx.beginPath();
        ctx.moveTo(pBRx, pBRy);
        ctx.lineTo(pTRx, pTRy);
        ctx.lineTo(pTRx, pTRy + slabH);
        ctx.lineTo(pBRx, pBRy + slabH);
        ctx.closePath();
        ctx.fillStyle = rightGrad;
        ctx.fill();
      }

      // Plinth Top Deck
      const deckGrad = ctx.createLinearGradient(pTLx, pTLy, pBRx, pBRy);
      deckGrad.addColorStop(0, palette.deckTopStart);
      deckGrad.addColorStop(1, palette.deckTopEnd);
      ctx.beginPath();
      ctx.moveTo(pTLx, pTLy);
      ctx.lineTo(pTRx, pTRy);
      ctx.lineTo(pBRx, pBRy);
      ctx.lineTo(pBLx, pBLy);
      ctx.closePath();
      ctx.fillStyle = deckGrad;
      ctx.fill();
      ctx.lineWidth = 0.85;
      ctx.strokeStyle = palette.deckBorder;
      ctx.stroke();

      // Crisp specular highlight along front-top and left-top chamfer of the machined slab
      ctx.beginPath();
      ctx.moveTo(pTLx, pTLy);
      ctx.lineTo(pBLx, pBLy);
      ctx.lineTo(pBRx, pBRy);
      ctx.lineWidth = 1;
      ctx.strokeStyle = palette.deckRim;
      ctx.stroke();
    }

    // Precompute current heights for all bars (wave stagger + magnetic hover spring lift)
    const waveSpread = 0.24;
    const curHeights = new Float32Array(list.length);

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const delayFrac = (b.week / Math.max(1, maxWeek)) * waveSpread;
      const localT = Math.max(0, Math.min(1, (rawProgress - delayFrac) / (1 - waveSpread)));
      const eased = isRising ? easeOutCubic(localT) : easeInOutCubic(localT);
      const lift = lifts[i] || 0;
      curHeights[i] = b.isZero ? LEVEL0_HEIGHT * slabEased + lift : b.h * eased + lift;
    }

    // 4. Pre-pass: Directional Sun Cast Shadows on the deck (drawn behind all pillars!)
    if (slabEased > 0.05) {
      ctx.fillStyle = palette.castShadow;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (b.isZero) continue;
        const curH = curHeights[i];
        if (curH <= 2) continue;

        const shDx = curH * 0.26;
        const shDy = curH * 0.12;
        const x = b.x;
        const y = b.y;
        const xRight = x + W_CELL;
        const xBackRight = xRight + D_DEPTH;
        const yBack = y - H_DEPTH;

        ctx.beginPath();
        ctx.moveTo(xRight, y);
        ctx.lineTo(xBackRight, yBack);
        ctx.lineTo(xBackRight + shDx, yBack + shDy);
        ctx.lineTo(xRight + shDx, y + shDy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Painter's Algorithm Pass: Recessed Matte Pads & Studio-Lit 3D Emerald Pillars
    ctx.lineJoin = 'round';
    const hasHover = hoveredIdx >= 0;

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const { x, y, shades, isZero, isPeak } = b;
      const isHovered = i === hoveredIdx;
      const curH = curHeights[i];
      const lift = lifts[i] || 0;

      const xRight = x + W_CELL;
      const xBackLeft = x + D_DEPTH;
      const xBackRight = xRight + D_DEPTH;
      const yBack = y - H_DEPTH;

      if (curH <= 0.35) {
        // Sunk flat on the floor (during 2D handoff)
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(xRight, y);
        ctx.lineTo(xBackRight, yBack);
        ctx.lineTo(xBackLeft, yBack);
        ctx.closePath();
        ctx.fillStyle = shades.top;
        ctx.fill();
        ctx.lineWidth = 0.75;
        ctx.strokeStyle = shades.stroke;
        ctx.stroke();
        continue;
      }

      const yTop = y - curH;
      const yBackTop = yTop - H_DEPTH;

      if (isZero) {
        // Subtle 2.2px machined matte keycap tile
        ctx.lineWidth = 0.65;

        // Front lip
        ctx.beginPath();
        ctx.moveTo(x, yTop);
        ctx.lineTo(xRight, yTop);
        ctx.lineTo(xRight, y);
        ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fillStyle = palette.level0Front;
        ctx.fill();

        // Right lip
        ctx.beginPath();
        ctx.moveTo(xRight, yTop);
        ctx.lineTo(xBackRight, yBackTop);
        ctx.lineTo(xBackRight, yBack);
        ctx.lineTo(xRight, y);
        ctx.closePath();
        ctx.fillStyle = palette.level0Right;
        ctx.fill();

        // Top ceramic/matte face
        const topGrad = ctx.createLinearGradient(xBackLeft, yBackTop, xRight, yTop);
        topGrad.addColorStop(0, palette.level0Top);
        topGrad.addColorStop(1, palette.level0TopAlt);
        ctx.beginPath();
        ctx.moveTo(x, yTop);
        ctx.lineTo(xRight, yTop);
        ctx.lineTo(xBackRight, yBackTop);
        ctx.lineTo(xBackLeft, yBackTop);
        ctx.closePath();
        ctx.fillStyle = topGrad;
        ctx.fill();
        if (isHovered) {
          ctx.fillStyle = palette.isDark
            ? 'rgba(52, 211, 153, 0.16)'
            : 'rgba(16, 185, 129, 0.14)';
          ctx.fill();
        }
        ctx.strokeStyle = isHovered ? palette.hoverRim : palette.level0Stroke;
        ctx.stroke();
        continue;
      }

      // Subtle emerald bounce glow on deck under tall level-3/4 towers in dark mode
      if (palette.isDark && b.cal.level >= 3 && curH > 16) {
        ctx.beginPath();
        ctx.moveTo(x - 1, y + 1);
        ctx.lineTo(xRight + 1, y + 1);
        ctx.lineTo(xBackRight + 1, yBack - 1);
        ctx.lineTo(xBackLeft - 1, yBack - 1);
        ctx.closePath();
        ctx.fillStyle = isHovered ? 'rgba(57, 211, 83, 0.22)' : 'rgba(57, 211, 83, 0.09)';
        ctx.fill();
      }

      // Front face with vertical studio lighting + base ambient occlusion
      const frontGrad = ctx.createLinearGradient(0, yTop, 0, y);
      frontGrad.addColorStop(0, shades.frontTop);
      frontGrad.addColorStop(1, shades.frontBottom);
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(xRight, yTop);
      ctx.lineTo(xRight, y);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fillStyle = frontGrad;
      ctx.fill();
      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();
      } else if (hasHover && lift < 0.2) {
        ctx.fillStyle = palette.isDark ? 'rgba(6, 10, 18, 0.16)' : 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
      }
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = shades.stroke;
      ctx.stroke();

      // Right face with deeper shaded vertical gradient
      const rightGrad = ctx.createLinearGradient(0, yBackTop, 0, y);
      rightGrad.addColorStop(0, shades.rightTop);
      rightGrad.addColorStop(1, shades.rightBottom);
      ctx.beginPath();
      ctx.moveTo(xRight, yTop);
      ctx.lineTo(xBackRight, yBackTop);
      ctx.lineTo(xBackRight, yBack);
      ctx.lineTo(xRight, y);
      ctx.closePath();
      ctx.fillStyle = rightGrad;
      ctx.fill();
      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
      } else if (hasHover && lift < 0.2) {
        ctx.fillStyle = palette.isDark ? 'rgba(6, 10, 18, 0.16)' : 'rgba(255, 255, 255, 0.12)';
        ctx.fill();
      }
      ctx.strokeStyle = shades.stroke;
      ctx.stroke();

      // Top face with diagonal studio key-light sheen
      const topGrad = ctx.createLinearGradient(xBackLeft, yBackTop, xRight, yTop);
      topGrad.addColorStop(0, shades.topHighlight);
      topGrad.addColorStop(1, shades.top);
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(xRight, yTop);
      ctx.lineTo(xBackRight, yBackTop);
      ctx.lineTo(xBackLeft, yBackTop);
      ctx.closePath();
      ctx.fillStyle = topGrad;
      ctx.fill();
      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fill();
      } else if (hasHover && lift < 0.2) {
        ctx.fillStyle = palette.isDark ? 'rgba(6, 10, 18, 0.14)' : 'rgba(255, 255, 255, 0.10)';
        ctx.fill();
      }
      ctx.lineWidth = isHovered || isPeak ? 1.05 : 0.65;
      ctx.strokeStyle = isHovered
        ? palette.hoverRim
        : isPeak
          ? palette.peakRim
          : shades.stroke;
      ctx.stroke();

      // Precision 1px specular bevel along top-left & top-front ridge (machined hardware sheen)
      ctx.beginPath();
      ctx.moveTo(xBackLeft + 0.5, yBackTop + 0.3);
      ctx.lineTo(x + 0.4, yTop);
      ctx.lineTo(xRight - 0.4, yTop);
      ctx.lineWidth = isHovered ? 1.25 : 0.85;
      ctx.strokeStyle = isHovered ? 'rgba(255, 255, 255, 0.78)' : palette.specularEdge;
      ctx.stroke();
    }
  }, []);

  // Lightweight hover magnetic spring loop (auto-stops at 0% CPU once settled)
  const startHoverSpring = useCallback(() => {
    if (hoverRafRef.current) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stepSpring = () => {
      const list = barsRef.current;
      const lifts = liftValsRef.current;
      const hIdx = hoveredIdxRef.current;
      const hBar = hIdx >= 0 ? list[hIdx] : null;
      let needsMore = false;

      for (let i = 0; i < list.length; i++) {
        let targetLift = 0;
        if (hBar) {
          if (i === hIdx) {
            targetLift = list[i].isZero ? 2.8 : 5.5;
          } else {
            const dist =
              Math.abs(list[i].week - hBar.week) + Math.abs(list[i].dayOfWeek - hBar.dayOfWeek);
            if (dist === 1) {
              targetLift = list[i].isZero ? 0.9 : 1.7;
            } else if (dist === 2) {
              targetLift = list[i].isZero ? 0.3 : 0.6;
            }
          }
        }

        if (prefersReduced) {
          lifts[i] = targetLift;
        } else {
          const diff = targetLift - lifts[i];
          if (Math.abs(diff) > 0.035) {
            lifts[i] += diff * 0.24;
            needsMore = true;
          } else {
            lifts[i] = targetLift;
          }
        }
      }

      // Only draw if main rise/sink loop isn't already drawing this frame
      if (!rafRef.current) {
        drawFrame(progressRef.current, true);
      }

      if (needsMore) {
        hoverRafRef.current = requestAnimationFrame(stepSpring);
      } else {
        hoverRafRef.current = null;
      }
    };

    hoverRafRef.current = requestAnimationFrame(stepSpring);
  }, [drawFrame]);

  // Animate pillars smoothly rising (0 -> 1) when 3D is active & in view, sinking (1 -> 0) for 2D
  useEffect(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const effectiveActive = isActive && hasEnteredView;
    const target = effectiveActive ? 1 : 0;

    if (prefersReduced) {
      progressRef.current = target;
      if (effectiveActive) hasPlayedIntroRef.current = true;
      drawFrame(target, effectiveActive);
      if (!isActive) onSinkComplete(true);
      return;
    }

    const startVal = progressRef.current;
    const distance = Math.abs(target - startVal);
    if (distance < 0.001) {
      drawFrame(target, effectiveActive);
      if (!isActive) onSinkComplete(true);
      return;
    }

    // First scroll-in wave rise is cinematic (620ms); subsequent 3D<->2D switches are snappy (420ms / 300ms)
    const isInitialReveal = effectiveActive && !hasPlayedIntroRef.current;
    const baseDuration = effectiveActive ? (isInitialReveal ? 620 : 420) : 300;
    const duration = baseDuration * distance;
    let startTime = null;
    let handoffTriggered = false;

    const tick = (now) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const current = startVal + (target - startVal) * t;
      progressRef.current = current;

      drawFrame(current, effectiveActive);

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
        if (effectiveActive) hasPlayedIntroRef.current = true;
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
  }, [isActive, hasEnteredView, drawFrame, onSinkComplete]);

  // Clean up hover spring RAF on unmount
  useEffect(() => {
    return () => {
      if (hoverRafRef.current) {
        cancelAnimationFrame(hoverRafRef.current);
        hoverRafRef.current = null;
      }
    };
  }, []);

  // Redraw active 3D canvas cleanly on next frame when data or theme changes (skips hidden canvas)
  useEffect(() => {
    if (!isActive) return undefined;
    const rafId = requestAnimationFrame(() => {
      drawFrame(progressRef.current, true);
    });
    return () => cancelAnimationFrame(rafId);
  }, [bars, monthLabels, themePalette, isActive, drawFrame]);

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
    const lifts = liftValsRef.current;

    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      const curH = (b.isZero ? LEVEL0_HEIGHT : b.h) * progress + (lifts[i] || 0);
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
    if (!isActive) return;
    const hit = hitTestPointer(e.clientX, e.clientY);
    const nextIdx = hit ? hit.idx : -1;

    if (nextIdx !== hoveredIdxRef.current) {
      hoveredIdxRef.current = nextIdx;
      startHoverSpring();
    }

    if (hit) {
      onHoverCell(hit.bar.cal, null, hit.anchorX, hit.anchorY);
    } else {
      onHoverCell(null);
    }
  }, [isActive, hitTestPointer, startHoverSpring, onHoverCell]);

  const handlePointerLeave = useCallback(() => {
    if (hoveredIdxRef.current !== -1) {
      hoveredIdxRef.current = -1;
      startHoverSpring();
    }
    onHoverCell(null);
  }, [startHoverSpring, onHoverCell]);

  return (
    <canvas
      ref={canvasRef}
      width={SVG_WIDTH}
      height={SVG_HEIGHT}
      className="gh-profile-3d-svg gh-canvas-3d"
      role="img"
      aria-label="3D GitHub Contribution Graph"
      onMouseMove={handlePointerMove}
      onClick={handlePointerMove}
      onMouseLeave={handlePointerLeave}
    />
  );
});

const drawRoundedRectPath = (ctx, x, y, w, h, r) => {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const CELL_2D_SIZE = 15.5;
const CELL_2D_STEP_Y = 19;
const CELL_2D_OFFSET_Y = 44;

const TelemetryCanvas2D = memo(function TelemetryCanvas2D({
  bars,
  monthLabels,
  themePalette,
  isVisible,
  onHoverCell
}) {
  const canvasRef = useRef(null);
  const hoveredIdxRef = useRef(-1);
  const scalesRef = useRef(new Float32Array(0));
  const hoverRafRef = useRef(null);
  const introRafRef = useRef(null);
  const introProgressRef = useRef(1);
  const barsRef = useRef(bars);
  const monthLabelsRef = useRef(monthLabels);
  const paletteRef = useRef(themePalette);

  barsRef.current = bars;
  monthLabelsRef.current = monthLabels;
  paletteRef.current = themePalette;

  if (scalesRef.current.length !== bars.length) {
    const arr = new Float32Array(bars.length);
    arr.fill(1);
    scalesRef.current = arr;
  }

  const draw2DFrame = useCallback(() => {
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
    const hoveredBar = hoveredIdx >= 0 ? list[hoveredIdx] : null;
    const scales = scalesRef.current;
    const introP = introProgressRef.current;

    if (list.length === 0) return;

    let maxWeek = 52;
    for (let i = 0; i < list.length; i++) {
      if (list[i].week > maxWeek) maxWeek = list[i].week;
    }

    // Resolve active month for label highlight when hovering
    let activeMonthCol = -1;
    if (hoveredBar) {
      for (let i = months.length - 1; i >= 0; i--) {
        if (hoveredBar.week >= months[i].colIndex) {
          activeMonthCol = months[i].colIndex;
          break;
        }
      }
    }

    // 1. Month labels (brighten active month on hover)
    ctx.font = "600 11.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < months.length; i++) {
      const m = months[i];
      const isMonthActive = m.colIndex === activeMonthCol;
      ctx.fillStyle = isMonthActive ? palette.strongColor : palette.weakColor;
      ctx.fillText(m.label, OFFSET_X + m.colIndex * STEP_X + 1, 22);
    }

    // 2. Weekday labels (brighten active weekday on hover)
    ctx.font = "500 10.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    for (let i = 0; i < WEEKDAYS_META.length; i++) {
      const w = WEEKDAYS_META[i];
      const isDayActive = hoveredBar && hoveredBar.dayOfWeek === w.day;
      ctx.fillStyle = isDayActive ? palette.strongColor : palette.weakColor;
      ctx.fillText(w.label, OFFSET_X - 16, CELL_2D_OFFSET_Y + w.day * CELL_2D_STEP_Y + 11.5);
    }

    // 3. Machined Precision Matrix Plate (matches 3D Plinth hardware language)
    const trayX = OFFSET_X - 10;
    const trayY = CELL_2D_OFFSET_Y - 10;
    const trayW = maxWeek * STEP_X + CELL_2D_SIZE + 20;
    const trayH = 6 * CELL_2D_STEP_Y + CELL_2D_SIZE + 20;

    // Grounded soft contact shadow (pure polygon alpha, zero blur cost)
    drawRoundedRectPath(ctx, trayX + 1, trayY + 5, trayW, trayH, 13);
    ctx.fillStyle = palette.isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(15, 23, 42, 0.065)';
    ctx.fill();

    // Recessed tray surface with subtle studio sheen
    const trayGrad = ctx.createLinearGradient(trayX, trayY, trayX, trayY + trayH);
    trayGrad.addColorStop(0, palette.deckTopStart);
    trayGrad.addColorStop(1, palette.deckTopEnd);
    drawRoundedRectPath(ctx, trayX, trayY, trayW, trayH, 12);
    ctx.fillStyle = trayGrad;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = palette.deckBorder;
    ctx.stroke();

    // Crisp 1px top specular bevel along top edge of tray
    ctx.beginPath();
    ctx.moveTo(trayX + 12, trayY + 0.75);
    ctx.lineTo(trayX + trayW - 12, trayY + 0.75);
    ctx.lineWidth = 1;
    ctx.strokeStyle = palette.deckRim;
    ctx.stroke();

    // Subtle vertical month boundary hairlines inside the tray
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = palette.isDark
      ? 'rgba(148, 163, 184, 0.10)'
      : 'rgba(148, 163, 184, 0.22)';
    for (let i = 1; i < months.length; i++) {
      const m = months[i];
      if (m.colIndex <= 0) continue;
      const gx = OFFSET_X + m.colIndex * STEP_X - 2.1;
      ctx.beginPath();
      ctx.moveTo(gx, trayY + 6);
      ctx.lineTo(gx, trayY + trayH - 6);
      ctx.stroke();
    }

    // 4. Precision Interactive Crosshair Guides (active week column + weekday row)
    if (hoveredBar) {
      const colX = OFFSET_X + hoveredBar.week * STEP_X - 2;
      const rowY = CELL_2D_OFFSET_Y + hoveredBar.dayOfWeek * CELL_2D_STEP_Y - 1.8;
      const bandFill = palette.isDark
        ? 'rgba(52, 211, 153, 0.075)'
        : 'rgba(15, 23, 42, 0.045)';

      drawRoundedRectPath(ctx, colX, trayY + 4, CELL_2D_SIZE + 4, trayH - 8, 5);
      ctx.fillStyle = bandFill;
      ctx.fill();

      drawRoundedRectPath(ctx, trayX + 4, rowY, trayW - 8, CELL_2D_SIZE + 3.6, 5);
      ctx.fillStyle = bandFill;
      ctx.fill();
    }

    // Helper to draw a single tactile 2D keycap cell
    const drawCell = (i, isElevated) => {
      const b = list[i];
      const { x2d, y2d, cal, shades, isZero, isPeak, week } = b;
      const isHovered = i === hoveredIdx;

      // Subtle choreographed wave-settle when entering 2D view
      let introScale = 1;
      if (introP < 1) {
        const delayFrac = (week / Math.max(1, maxWeek)) * 0.35;
        const localT = Math.max(0, Math.min(1, (introP - delayFrac) / 0.65));
        introScale = 0.82 + 0.18 * easeOutCubic(localT);
      }

      const scale = (scales[i] || 1) * introScale;
      const size = CELL_2D_SIZE * scale;
      const cx = x2d + CELL_2D_SIZE * 0.5;
      const cy = y2d + CELL_2D_SIZE * 0.5;
      const rx = cx - size * 0.5;
      const ry = cy - size * 0.5;
      const radius = 3.8 * scale;

      if (isZero) {
        // Recessed matte well
        drawRoundedRectPath(ctx, rx, ry, size, size, radius);
        ctx.fillStyle = palette.level0Top;
        ctx.fill();

        if (isHovered) {
          ctx.fillStyle = palette.isDark
            ? 'rgba(52, 211, 153, 0.18)'
            : 'rgba(16, 185, 129, 0.14)';
          ctx.fill();
        }

        ctx.lineWidth = isHovered ? 1.15 : 0.75;
        ctx.strokeStyle = isHovered ? palette.hoverRim : palette.level0Stroke;
        ctx.stroke();

        // Faint top inner well shadow for recessed depth
        if (!isHovered) {
          ctx.beginPath();
          ctx.moveTo(rx + radius * 0.8, ry + 0.9);
          ctx.lineTo(rx + size - radius * 0.8, ry + 0.9);
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = palette.isDark
            ? 'rgba(0, 0, 0, 0.32)'
            : 'rgba(15, 23, 42, 0.06)';
          ctx.stroke();
        }
        return;
      }

      // Soft lifted shadow on elevated hovered tile or subtle ambient emerald glow for Level 3/4
      if (isElevated) {
        drawRoundedRectPath(ctx, rx, ry + 2.5, size, size, radius);
        ctx.fillStyle = palette.isDark
          ? 'rgba(0, 0, 0, 0.52)'
          : 'rgba(15, 23, 42, 0.18)';
        ctx.fill();
      } else if (palette.isDark && cal.level >= 3) {
        drawRoundedRectPath(ctx, rx - 0.8, ry - 0.8, size + 1.6, size + 1.6, radius + 0.8);
        ctx.fillStyle = 'rgba(57, 211, 83, 0.11)';
        ctx.fill();
      }

      // Studio-lit top-down keycap gradient
      const cellGrad = ctx.createLinearGradient(rx, ry, rx, ry + size);
      cellGrad.addColorStop(0, shades.topHighlight);
      cellGrad.addColorStop(1, shades.top);

      drawRoundedRectPath(ctx, rx, ry, size, size, radius);
      ctx.fillStyle = cellGrad;
      ctx.fill();

      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.fill();
      } else if (hoveredBar && scale <= 1.01) {
        // Softly dim unrelated cells when focusing a specific day
        const sameLine = hoveredBar.week === b.week || hoveredBar.dayOfWeek === b.dayOfWeek;
        if (!sameLine) {
          ctx.fillStyle = palette.isDark
            ? 'rgba(9, 13, 22, 0.22)'
            : 'rgba(255, 255, 255, 0.20)';
          ctx.fill();
        }
      }

      ctx.lineWidth = isHovered || isPeak ? 1.15 : 0.65;
      ctx.strokeStyle = isHovered
        ? palette.hoverRim
        : isPeak
          ? palette.peakRim
          : shades.stroke;
      ctx.stroke();

      // Crisp 1px top specular highlight lip (matches 3D machined blocks)
      ctx.beginPath();
      ctx.moveTo(rx + radius * 0.75, ry + 0.9);
      ctx.lineTo(rx + size - radius * 0.75, ry + 0.9);
      ctx.lineWidth = isHovered ? 1.15 : 0.85;
      ctx.strokeStyle = isHovered ? 'rgba(255, 255, 255, 0.75)' : palette.specularEdge;
      ctx.stroke();

      // Precision center dot reticle on the single Peak Commit Day
      if (isPeak && !isHovered) {
        ctx.fillStyle = palette.isDark ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.arc(cx, cy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    // 5. Draw all non-hovered cells first, then hovered cell on top so its pop never clips
    for (let i = 0; i < list.length; i++) {
      if (i === hoveredIdx) continue;
      drawCell(i, false);
    }
    if (hoveredIdx >= 0 && hoveredIdx < list.length) {
      drawCell(hoveredIdx, true);
    }
  }, []);

  // Lightweight magnetic hover pop spring (stops automatically at 0% idle CPU)
  const startHoverSpring = useCallback(() => {
    if (hoverRafRef.current) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stepSpring = () => {
      const list = barsRef.current;
      const scales = scalesRef.current;
      const hIdx = hoveredIdxRef.current;
      const hBar = hIdx >= 0 ? list[hIdx] : null;
      let needsMore = false;

      for (let i = 0; i < list.length; i++) {
        let targetScale = 1;
        if (hBar) {
          if (i === hIdx) {
            targetScale = 1.24;
          } else {
            const dist =
              Math.abs(list[i].week - hBar.week) + Math.abs(list[i].dayOfWeek - hBar.dayOfWeek);
            if (dist === 1) {
              targetScale = 1.07;
            }
          }
        }

        if (prefersReduced) {
          scales[i] = targetScale;
        } else {
          const diff = targetScale - scales[i];
          if (Math.abs(diff) > 0.004) {
            scales[i] += diff * 0.26;
            needsMore = true;
          } else {
            scales[i] = targetScale;
          }
        }
      }

      if (!introRafRef.current) {
        draw2DFrame();
      }

      if (needsMore) {
        hoverRafRef.current = requestAnimationFrame(stepSpring);
      } else {
        hoverRafRef.current = null;
      }
    };

    hoverRafRef.current = requestAnimationFrame(stepSpring);
  }, [draw2DFrame]);

  // Choreographed subtle wave-settle whenever 2D layer becomes active
  useEffect(() => {
    if (introRafRef.current) {
      cancelAnimationFrame(introRafRef.current);
      introRafRef.current = null;
    }

    if (!isVisible) {
      if (hoveredIdxRef.current !== -1) {
        hoveredIdxRef.current = -1;
        scalesRef.current.fill(1);
      }
      return undefined;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      introProgressRef.current = 1;
      draw2DFrame();
      return undefined;
    }

    introProgressRef.current = 0;
    const duration = 260;
    let startTime = null;

    const tick = (now) => {
      if (startTime === null) startTime = now;
      const t = Math.min(1, (now - startTime) / duration);
      introProgressRef.current = t;
      draw2DFrame();

      if (t < 1) {
        introRafRef.current = requestAnimationFrame(tick);
      } else {
        introProgressRef.current = 1;
        introRafRef.current = null;
      }
    };

    introRafRef.current = requestAnimationFrame(tick);

    return () => {
      if (introRafRef.current) {
        cancelAnimationFrame(introRafRef.current);
        introRafRef.current = null;
      }
    };
  }, [isVisible, draw2DFrame]);

  // Redraw visible 2D canvas cleanly on next frame when data or theme changes (skips hidden canvas)
  useEffect(() => {
    if (!isVisible) return undefined;
    const rafId = requestAnimationFrame(() => {
      draw2DFrame();
    });
    return () => cancelAnimationFrame(rafId);
  }, [bars, monthLabels, themePalette, isVisible, draw2DFrame]);

  // Cleanup hover RAF on unmount
  useEffect(() => {
    return () => {
      if (hoverRafRef.current) {
        cancelAnimationFrame(hoverRafRef.current);
        hoverRafRef.current = null;
      }
    };
  }, []);

  const hitTest2D = useCallback((clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;

    const scaleX = SVG_WIDTH / rect.width;
    const scaleY = SVG_HEIGHT / rect.height;
    const lx = (clientX - rect.left) * scaleX;
    const ly = (clientY - rect.top) * scaleY;

    const list = barsRef.current;
    const hitPad = 1.8;

    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (
        lx >= b.x2d - hitPad &&
        lx <= b.x2d + CELL_2D_SIZE + hitPad &&
        ly >= b.y2d - hitPad &&
        ly <= b.y2d + CELL_2D_SIZE + hitPad
      ) {
        const anchorX = rect.left + ((b.x2d + CELL_2D_SIZE * 0.5) / scaleX);
        const anchorY = rect.top + ((b.y2d - 2) / scaleY);
        return { idx: i, bar: b, anchorX, anchorY };
      }
    }
    return null;
  }, []);

  const handlePointerMove = useCallback((e) => {
    if (!isVisible) return;
    const hit = hitTest2D(e.clientX, e.clientY);
    const nextIdx = hit ? hit.idx : -1;

    if (nextIdx !== hoveredIdxRef.current) {
      hoveredIdxRef.current = nextIdx;
      startHoverSpring();
    }

    if (hit) {
      onHoverCell(hit.bar.cal, null, hit.anchorX, hit.anchorY);
    } else {
      onHoverCell(null);
    }
  }, [isVisible, hitTest2D, startHoverSpring, onHoverCell]);

  const handlePointerLeave = useCallback(() => {
    if (hoveredIdxRef.current !== -1) {
      hoveredIdxRef.current = -1;
      startHoverSpring();
    }
    onHoverCell(null);
  }, [startHoverSpring, onHoverCell]);

  return (
    <canvas
      ref={canvasRef}
      width={SVG_WIDTH}
      height={SVG_HEIGHT}
      className={`gh-profile-3d-svg gh-canvas-3d gh-svg-layer gh-svg-layer-2d ${isVisible ? 'gh-layer-active' : 'gh-layer-inactive'}`}
      role="img"
      aria-label="2D GitHub Contribution Graph"
      aria-hidden={!isVisible}
      onMouseMove={handlePointerMove}
      onClick={handlePointerMove}
      onMouseLeave={handlePointerLeave}
    />
  );
});

const ProfileTelemetrySvg = memo(function ProfileTelemetrySvg({
  contributions,
  monthLabels,
  themePalette,
  onHoverCell,
  activeView,
  hasEnteredView
}) {
  // Controls the choreographed crossfade: 2D only appears once 3D pillars finish sinking
  const [show2DLayer, setShow2DLayer] = useState(activeView === '2d');

  useEffect(() => {
    if (activeView === '3d') {
      setShow2DLayer(false);
    }
  }, [activeView]);

  const handleSinkComplete = useCallback((done) => {
    if (done) setShow2DLayer(true);
  }, []);

  // Multi-stop studio lighting shades for realistic anodized/ceramic 3D faces
  const paletteShades = useMemo(() => {
    const getShades = (hex, idx) => {
      if (idx === 0) {
        return {
          top: themePalette.contribColors[0],
          topHighlight: themePalette.contribColors[0],
          frontTop: themePalette.level0Front,
          frontBottom: themePalette.level0Front,
          rightTop: themePalette.level0Right,
          rightBottom: themePalette.level0Right,
          stroke: themePalette.level0Stroke
        };
      }

      const num = parseInt(hex.replace('#', ''), 16);
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;

      const toHex = (v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0');
      const shade = (f) => '#' + toHex(r * f) + toHex(g * f) + toHex(b * f);
      const tint = (amt) =>
        '#' +
        toHex(r + (255 - r) * amt) +
        toHex(g + (255 - g) * amt) +
        toHex(b + (255 - b) * amt);

      return {
        top: hex,
        topHighlight: tint(themePalette.isDark ? 0.16 : 0.22),
        frontTop: shade(0.90),
        frontBottom: shade(0.66),
        rightTop: shade(0.72),
        rightBottom: shade(0.48),
        stroke: shade(0.42)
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

    let maxCount = 0;
    for (let i = 0; i < contributions.length; i++) {
      if (contributions[i].count > maxCount) maxCount = contributions[i].count;
    }

    const items = contributions.map((cal) => {
      const calDate = new Date(cal.date);
      const week = Math.floor((toEpochDays(calDate) - sundayOfFirstWeek) / 7);
      const dayOfWeek = calDate.getUTCDay(); // 0 = sun, 1 = mon ...

      const x3d = OFFSET_X + week * STEP_X - dayOfWeek * SKEW_X;
      const y3d = OFFSET_Y + dayOfWeek * STEP_Y;

      const x2d = OFFSET_X + week * STEP_X;
      const y2d = 44 + dayOfWeek * 19;

      const h = cal.count === 0
        ? 0
        : Math.min(44, Math.log10(cal.count / 8 + 1) * 32 + 10);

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
        isZero: cal.count === 0,
        isPeak: maxCount > 0 && cal.count === maxCount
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
          isActive={activeView === '3d'}
          hasEnteredView={hasEnteredView}
          onHoverCell={onHoverCell}
          onSinkComplete={handleSinkComplete}
        />
      </div>
      <TelemetryCanvas2D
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
