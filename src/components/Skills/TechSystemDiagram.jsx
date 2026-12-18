import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { skillConnections } from '../../data/skills';
import { tech3DConfig } from '../shared/tech3DData';
import antigravitySvg from '../../assets/antigravity.svg';
import archLinuxSvg from '../../assets/archlinux.svg';
import './TechSystemDiagram.css';

const LAYER_BANDS = [
  [
    { key: 'Frontend Architecture', label: 'UI LAYER', weight: 6 },
    { key: 'Tooling & Workflow', label: 'WORKFLOW', weight: 5 },
  ],
  [
    { key: 'Backend & APIs', label: 'API & LOGIC', weight: 4 },
    { key: 'Databases & Cloud', label: 'DATA & CLOUD', weight: 4 },
    { key: 'AI Tools', label: 'AI TOOLS', weight: 2 },
  ],
];

const SHORT_NAMES = {
  'JavaScript (ES6+)': 'JavaScript',
  'HTML5 / Semantic': 'HTML5',
  'CSS3 / Modern Styling': 'CSS3',
  'Git & GitHub': 'GitHub',
};

const getShortName = (name) => SHORT_NAMES[name] || name;

const getBrandColor = (iconKey) => {
  const clean = String(iconKey || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return tech3DConfig[clean]?.color || '#94a3b8';
};

const getIconSrc = (iconKey) => {
  const clean = String(iconKey || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean === 'antigravity') return antigravitySvg;
  if (clean === 'archlinux') return archLinuxSvg;
  const fileKey = clean === 'vite' ? 'vitejs' : clean;
  return `/icons/${fileKey}.svg`;
};

/**
 * Option 4: Live Connected Full-Stack System Diagram.
 * Idle by default (all nodes crisp, zero clutter). Hovering or selecting a node
 * draws live animated cubic Bezier SVG signal lines to its real full-stack
 * partners; moving away or clicking again cleanly resets to idle.
 */
export function TechSystemDiagram({
  items,
  activeName = null,
  pinnedName = null,
  highlightedTarget = null,
  showConnections = true,
  onHoverItem,
  onSelectItem,
  onClearSelection,
  isMobile = false,
}) {
  const containerRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const [paths, setPaths] = useState([]);
  const [svgSize, setSvgSize] = useState({ w: 0, h: 0 });
  const [hasEntered, setHasEntered] = useState(() =>
    typeof window !== 'undefined' && typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || hasEntered || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasEntered(true);
          io.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasEntered]);

  const bands = useMemo(() => {
    const presentCats = new Set(items.map((i) => i.category));
    return LAYER_BANDS.map((band) =>
      band
        .filter((l) => presentCats.has(l.key))
        .map((layer) => ({
          ...layer,
          items: items.filter((s) => s.category === layer.key),
        }))
    ).filter((band) => band.length > 0);
  }, [items]);

  const activeSkill = useMemo(
    () => (activeName ? items.find((i) => i.name === activeName) || null : null),
    [items, activeName]
  );

  const connectedSet = useMemo(() => {
    if (!showConnections || !activeSkill) return new Set();
    const visibleNames = new Set(items.map((i) => i.name));
    const partners = (skillConnections[activeSkill.name] || []).filter((n) => visibleNames.has(n));
    return new Set(partners);
  }, [showConnections, activeSkill, items]);

  const activeColor = activeSkill ? getBrandColor(activeSkill.icon) : '#94a3b8';

  const recomputePaths = useCallback(() => {
    const container = containerRef.current;
    if (!showConnections || !container || !activeSkill) {
      setPaths([]);
      return;
    }

    const cRect = container.getBoundingClientRect();
    setSvgSize({ w: Math.round(cRect.width), h: Math.round(cRect.height) });

    const srcEl = nodeRefs.current.get(activeSkill.name);
    if (!srcEl) {
      setPaths([]);
      return;
    }

    const sRect = srcEl.getBoundingClientRect();
    const x1 = sRect.left - cRect.left + sRect.width * 0.5;
    const y1 = sRect.top - cRect.top + sRect.height * 0.5;

    const nextPaths = [];
    connectedSet.forEach((targetName) => {
      const tgtEl = nodeRefs.current.get(targetName);
      if (!tgtEl) return;
      const tRect = tgtEl.getBoundingClientRect();
      const x2 = tRect.left - cRect.left + tRect.width * 0.5;
      const y2 = tRect.top - cRect.top + tRect.height * 0.5;

      // Smooth architectural Bezier curve (distance-scaled arch for same-band, S-curve across bands)
      const midY = (y1 + y2) * 0.5;
      const dx = Math.abs(x2 - x1);
      const archLift = isMobile ? 28 : Math.min(54, Math.max(34, dx * 0.11));
      const d =
        Math.abs(y1 - y2) < 16
          ? `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${((x1 + x2) * 0.5).toFixed(1)} ${(y1 - archLift).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
          : `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

      nextPaths.push({
        id: `${activeSkill.name}->${targetName}`,
        targetName,
        d,
        x1,
        y1,
        x2,
        y2,
      });
    });

    setPaths(nextPaths);
  }, [showConnections, activeSkill, connectedSet, isMobile]);

  useEffect(() => {
    const raf = requestAnimationFrame(recomputePaths);
    const ro = new ResizeObserver(recomputePaths);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [recomputePaths]);

  const hasTargetEmphasis = Boolean(highlightedTarget && connectedSet.has(highlightedTarget));

  const handleBoardClick = (e) => {
    if (!e.target.closest('.tech-sys-node')) {
      onClearSelection?.();
    }
  };

  return (
    <div
      className={`tech-sys-wrap ${isMobile ? 'is-mobile' : ''}`}
      style={{ '--sys-color': activeColor }}
    >
      <div
        ref={containerRef}
        className={`tech-sys-board ${hasEntered ? 'is-entered' : ''}`}
        onClick={handleBoardClick}
        onMouseLeave={!isMobile ? () => onHoverItem?.(null) : undefined}
      >
        {/* Live SVG Signal Lines & Endpoint Anchors Layer */}
        {svgSize.w > 0 && paths.length > 0 && (
          <svg
            className="tech-sys-svg"
            width={svgSize.w}
            height={svgSize.h}
            viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
            aria-hidden="true"
          >
            {paths.map((p, pathIdx) => {
              const isEmphasized = hasTargetEmphasis && p.targetName === highlightedTarget;
              const isMuted = hasTargetEmphasis && p.targetName !== highlightedTarget;
              const groupClass = isEmphasized
                ? 'tech-sys-path-group is-emphasized'
                : isMuted
                  ? 'tech-sys-path-group is-muted'
                  : 'tech-sys-path-group';
              const branchDelay = pathIdx * 36;

              return (
                <g
                  key={p.id}
                  className={groupClass}
                  style={{ '--branch-delay': `${branchDelay}ms` }}
                >
                  <path d={p.d} pathLength="100" className="tech-sys-line-base" />
                  <path d={p.d} className="tech-sys-line-flow" />
                  {!isMobile && (
                    <circle r="2.6" className="tech-sys-pulse-dot">
                      <animateMotion
                        dur="1.45s"
                        begin={`${(branchDelay / 1000).toFixed(2)}s`}
                        repeatCount="indefinite"
                        path={p.d}
                      />
                    </circle>
                  )}
                  <circle cx={p.x2} cy={p.y2} r={isEmphasized ? 4 : 3} className="tech-sys-anchor" />
                </g>
              );
            })}
          </svg>
        )}

        {/* Full-Width 2-Band Architectural Matrix */}
        <div className="tech-sys-bands">
          {bands.map((band, bandIdx) => {
            const bandTemplate = band.map((l) => `${l.weight}fr`).join(' ');
            return (
              <div
                key={`band-${bandIdx}`}
                className={`tech-sys-band tech-sys-band-${band.length}`}
                style={!isMobile ? { '--band-cols': bandTemplate } : undefined}
              >
                {band.map((layer, layerIdx) => {
                  const isLayerActive = activeSkill?.category === layer.key;
                  const isLayerLinked = layer.items.some((s) => connectedSet.has(s.name));
                  const layerDelay = bandIdx * 140 + layerIdx * 70;

                  return (
                    <div
                      key={layer.key}
                      className={`tech-sys-layer ${isLayerActive ? 'is-layer-active' : ''} ${isLayerLinked ? 'is-layer-linked' : ''}`}
                      style={{ '--layer-delay': `${layerDelay}ms` }}
                    >
                      <div className="tech-sys-layer-meta">
                        <span className="tech-sys-layer-dot" aria-hidden="true" />
                        <span className="tech-sys-layer-label">{layer.label}</span>
                      </div>

                      <div
                        className="tech-sys-row"
                        role="list"
                        aria-label={layer.key}
                        onMouseLeave={!isMobile ? () => onHoverItem?.(null) : undefined}
                      >
                        {layer.items.map((skill, skillIdx) => {
                          const isActive = activeSkill?.name === skill.name;
                          const isPinned = pinnedName === skill.name;
                          const isConnected = connectedSet.has(skill.name);
                          const isTargetHighlight = hasTargetEmphasis && highlightedTarget === skill.name;
                          const isDimmed =
                            Boolean(activeSkill) &&
                            ((!isActive && !isConnected) ||
                              (hasTargetEmphasis && !isActive && !isTargetHighlight));
                          const brandColor = getBrandColor(skill.icon);
                          const enterDelay = bandIdx * 150 + layerIdx * 75 + skillIdx * 34;

                          return (
                            <button
                              key={skill.name}
                              type="button"
                              role="listitem"
                              ref={(el) => {
                                if (el) nodeRefs.current.set(skill.name, el);
                                else nodeRefs.current.delete(skill.name);
                              }}
                              className={`tech-sys-node ${isActive ? 'is-active' : ''} ${isPinned ? 'is-pinned' : ''} ${isConnected ? 'is-connected' : ''} ${isTargetHighlight ? 'is-target-highlight' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                              style={{ '--node-color': brandColor, '--enter-delay': `${enterDelay}ms` }}
                              aria-label={`Inspect ${skill.name}`}
                              aria-pressed={isPinned}
                              onMouseEnter={!isMobile ? () => onHoverItem?.(skill.name) : undefined}
                              onFocus={() => onHoverItem?.(skill.name)}
                              onBlur={() => onHoverItem?.(null)}
                              onClick={() => onSelectItem?.(skill.name)}
                            >
                              <img
                                src={getIconSrc(skill.icon)}
                                alt={skill.name}
                                width={isMobile ? '20' : '34'}
                                height={isMobile ? '20' : '34'}
                                draggable="false"
                                loading="lazy"
                                onError={(e) => {
                                  if (!e.currentTarget.dataset.retried) {
                                    e.currentTarget.dataset.retried = 'true';
                                    const clean = String(skill.icon || '').toLowerCase();
                                    e.currentTarget.src = `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${clean}/${clean}-plain.svg`;
                                  }
                                }}
                              />
                              <span className="tech-sys-tooltip" aria-hidden="true">
                                {getShortName(skill.name)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
