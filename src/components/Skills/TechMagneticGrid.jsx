import React, { useRef, useEffect, useCallback } from 'react';
import { tech3DConfig } from '../shared/tech3DData';
import antigravitySvg from '../../assets/antigravity.svg';
import archLinuxSvg from '../../assets/archlinux.svg';
import './TechMagneticGrid.css';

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
 * Option 1: Apple / macOS-inspired 2D Magnetic Wave Icon Grid.
 * Uses direct DOM transform3d updates on pointer move (zero React re-renders per frame)
 * with cosine magnification wave + subtle magnetic attraction on desktop,
 * and crisp zero-overhead tap-to-focus on mobile.
 */
export function TechMagneticGrid({ items, activeName, onHoverItem, onSelectItem, isMobile = false }) {
  const gridRef = useRef(null);
  const itemRefs = useRef([]);
  const rafRef = useRef(null);
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  const applyWave = useCallback(() => {
    rafRef.current = null;
    const { x, y, active } = pointerRef.current;
    const influenceRadius = 148;

    for (let i = 0; i < items.length; i++) {
      const el = itemRefs.current[i];
      if (!el) continue;

      if (!active) {
        el.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
        el.style.zIndex = '';
        continue;
      }

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < influenceRadius) {
        // Smooth cosine bell wave (Apple Dock style)
        const wave = 0.5 * (1 + Math.cos((Math.PI * dist) / influenceRadius));
        const scale = 1 + wave * 0.36;
        // Subtle magnetic pull toward cursor
        const pullX = (dx / influenceRadius) * wave * 9;
        const pullY = (dy / influenceRadius) * wave * 9 - wave * 4;
        el.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        el.style.zIndex = String(Math.round(10 + wave * 40));
      } else {
        el.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
        el.style.zIndex = '1';
      }
    }
  }, [items.length]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Reset inline transforms whenever the filtered items list changes
  useEffect(() => {
    pointerRef.current.active = false;
    itemRefs.current.forEach((el) => {
      if (el) {
        el.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
        el.style.zIndex = '';
      }
    });
  }, [items]);

  const handlePointerMove = (e) => {
    if (isMobile || e.pointerType !== 'mouse') return;
    pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(applyWave);
    }
  };

  const handlePointerLeave = () => {
    if (isMobile) return;
    pointerRef.current.active = false;
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(applyWave);
    }
    onHoverItem?.(null);
  };

  const isCompactCount = items.length <= 6;

  return (
    <div className={`tech-mag-wrap ${isMobile ? 'is-mobile' : ''}`}>
      <div
        ref={gridRef}
        className={`tech-mag-grid ${isCompactCount ? 'is-compact-count' : ''}`}
        role="list"
        aria-label="Interactive technology icons"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {items.map((skill, idx) => {
          const isActive = activeName === skill.name;
          const brandColor = getBrandColor(skill.icon);

          return (
            <button
              key={skill.name}
              type="button"
              role="listitem"
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              className={`tech-mag-node ${isActive ? 'is-active' : ''}`}
              style={{ '--node-color': brandColor }}
              aria-label={`Inspect ${skill.name}`}
              aria-pressed={isActive}
              onClick={() => onSelectItem?.(skill.name)}
              onMouseEnter={!isMobile ? () => onHoverItem?.(skill.name) : undefined}
              onFocus={() => onHoverItem?.(skill.name)}
            >
              <span className="tech-mag-emblem">
                <img
                  src={getIconSrc(skill.icon)}
                  alt={skill.name}
                  width={isMobile ? '24' : '28'}
                  height={isMobile ? '24' : '28'}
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
              </span>
              <span className="tech-mag-tooltip" aria-hidden="true">
                {skill.name}
              </span>
            </button>
          );
        })}
      </div>

      <p className="tech-mag-hint" aria-hidden="true">
        {isMobile ? 'Tap any icon to inspect' : 'Glide cursor across stack to inspect'}
      </p>
    </div>
  );
}
