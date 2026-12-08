import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { tech3DConfig } from '../shared/tech3DData';
import antigravitySvg from '../../assets/antigravity.svg';
import archLinuxSvg from '../../assets/archlinux.svg';
import './TechSystemDiagram.css';

const LAYER_ORDER = [
  { key: 'Frontend Architecture', label: 'UI LAYER' },
  { key: 'Backend & APIs', label: 'API & LOGIC' },
  { key: 'Databases & Cloud', label: 'DATA & CLOUD' },
  { key: 'Tooling & Workflow', label: 'WORKFLOW' },
];

// Real full-stack architectural relationships between technologies
const STACK_LINKS = {
  React: ['TypeScript', 'JavaScript (ES6+)', 'Vite', 'Firebase', 'Node.js', 'Tailwind CSS'],
  TypeScript: ['React', 'Vite', 'Node.js', 'Firebase'],
  'JavaScript (ES6+)': ['React', 'Node.js', 'HTML5 / Semantic', 'Firebase'],
  'HTML5 / Semantic': ['CSS3 / Modern Styling', 'JavaScript (ES6+)', 'PHP', 'Figma'],
  'CSS3 / Modern Styling': ['HTML5 / Semantic', 'React', 'Figma', 'Tailwind CSS'],
  'Tailwind CSS': ['React', 'Vite', 'Figma', 'CSS3 / Modern Styling'],
  'Node.js': ['React', 'TypeScript', 'Firebase', 'Supabase', 'Postman'],
  Python: ['Flask', 'SQLite', 'MySQL', 'Postman'],
  Flask: ['Python', 'SQLite', 'MySQL', 'Postman'],
  PHP: ['MySQL', 'HTML5 / Semantic', 'CSS3 / Modern Styling'],
  Firebase: ['React', 'TypeScript', 'Node.js', 'Vite'],
  MySQL: ['PHP', 'Python', 'Flask', 'Node.js'],
  Supabase: ['React', 'TypeScript', 'Node.js', 'Postman'],
  SQLite: ['Python', 'Flask', 'Node.js'],
  Vite: ['React', 'TypeScript', 'Tailwind CSS', 'Git & GitHub'],
  'Git & GitHub': ['Vite', 'Antigravity', 'React', 'Node.js'],
  Antigravity: ['React', 'TypeScript', 'Vite', 'Git & GitHub', 'Node.js'],
  Figma: ['React', 'CSS3 / Modern Styling', 'Tailwind CSS', 'HTML5 / Semantic'],
  Postman: ['Node.js', 'Flask', 'Supabase', 'PHP'],
};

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
 * Organizes technologies into 4 architectural layers and draws live animated
 * cubic Bezier SVG signal lines between the active technology and its real
 * full-stack partners. Zero idle JS loop, crisp on both desktop and mobile.
 */
export function TechSystemDiagram({ items, activeName, onHoverItem, onSelectItem, isMobile = false }) {
  const containerRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const [paths, setPaths] = useState([]);
  const [svgSize, setSvgSize] = useState({ w: 0, h: 0 });

  const layers = useMemo(() => {
    const presentCats = new Set(items.map((i) => i.category));
    return LAYER_ORDER.filter((l) => presentCats.has(l.key)).map((layer) => ({
      ...layer,
      items: items.filter((s) => s.category === layer.key),
    }));
  }, [items]);

  const activeSkill = useMemo(
    () => items.find((i) => i.name === activeName) || items[0] || null,
    [items, activeName]
  );

  const connectedSet = useMemo(() => {
    if (!activeSkill) return new Set();
    const visibleNames = new Set(items.map((i) => i.name));
    const partners = (STACK_LINKS[activeSkill.name] || []).filter((n) => visibleNames.has(n));
    return new Set(partners);
  }, [activeSkill, items]);

  const activeColor = activeSkill ? getBrandColor(activeSkill.icon) : '#94a3b8';

  const recomputePaths = useCallback(() => {
    const container = containerRef.current;
    if (!container || !activeSkill) {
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

      // Smooth architectural cubic Bezier curve
      const midY = (y1 + y2) * 0.5;
      const d =
        Math.abs(y1 - y2) < 12
          ? `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${((x1 + x2) * 0.5).toFixed(1)} ${(y1 - 28).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
          : `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${midY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;

      nextPaths.push({ id: `${activeSkill.name}->${targetName}`, d });
    });

    setPaths(nextPaths);
  }, [activeSkill, connectedSet]);

  useEffect(() => {
    const raf = requestAnimationFrame(recomputePaths);
    const ro = new ResizeObserver(recomputePaths);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [recomputePaths]);

  return (
    <div
      className={`tech-sys-wrap ${isMobile ? 'is-mobile' : ''}`}
      style={{ '--sys-color': activeColor }}
    >
      <div ref={containerRef} className="tech-sys-board">
        {/* Live SVG Signal Lines Layer */}
        {svgSize.w > 0 && paths.length > 0 && (
          <svg
            className="tech-sys-svg"
            width={svgSize.w}
            height={svgSize.h}
            viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
            aria-hidden="true"
          >
            {paths.map((p) => (
              <g key={p.id}>
                <path d={p.d} className="tech-sys-line-base" />
                <path d={p.d} className="tech-sys-line-flow" />
              </g>
            ))}
          </svg>
        )}

        {/* 4 Architectural Layers */}
        <div className="tech-sys-layers">
          {layers.map((layer) => (
            <div key={layer.key} className="tech-sys-layer">
              <span className="tech-sys-layer-label">{layer.label}</span>
              <div className="tech-sys-row" role="list">
                {layer.items.map((skill) => {
                  const isActive = activeSkill?.name === skill.name;
                  const isConnected = connectedSet.has(skill.name);
                  const isDimmed = Boolean(activeSkill) && !isActive && !isConnected;
                  const brandColor = getBrandColor(skill.icon);

                  return (
                    <button
                      key={skill.name}
                      type="button"
                      role="listitem"
                      ref={(el) => {
                        if (el) nodeRefs.current.set(skill.name, el);
                        else nodeRefs.current.delete(skill.name);
                      }}
                      className={`tech-sys-node ${isActive ? 'is-active' : ''} ${isConnected ? 'is-connected' : ''} ${isDimmed ? 'is-dimmed' : ''}`}
                      style={{ '--node-color': brandColor }}
                      aria-label={`Inspect ${skill.name}`}
                      aria-pressed={isActive}
                      onMouseEnter={!isMobile ? () => onHoverItem?.(skill.name) : undefined}
                      onFocus={() => onHoverItem?.(skill.name)}
                      onClick={() => onSelectItem?.(skill.name)}
                    >
                      <img
                        src={getIconSrc(skill.icon)}
                        alt={skill.name}
                        width={isMobile ? '20' : '22'}
                        height={isMobile ? '20' : '22'}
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
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="tech-sys-hint" aria-hidden="true">
        {isMobile ? 'Tap a node to trace stack connections' : 'Hover any node to trace architecture connections'}
      </p>
    </div>
  );
}
