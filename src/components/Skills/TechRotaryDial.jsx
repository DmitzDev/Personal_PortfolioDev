import React, { useState, useRef, useEffect } from 'react';
import { tech3DConfig } from '../shared/tech3DData';
import antigravitySvg from '../../assets/antigravity.svg';
import archLinuxSvg from '../../assets/archlinux.svg';
import './TechRotaryDial.css';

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
 * Option 3: 3D Rotary CoverFlow Dial.
 * Smooth horizontal 3D arc where the active technology snaps to center with
 * brand-color halo; drag/swipe left-right or click any neighboring emblem to spin.
 */
export function TechRotaryDial({ items, activeName, onSelectItem, isMobile = false }) {
  const count = items.length || 1;
  const activeIdx = Math.max(
    0,
    items.findIndex((i) => i.name === activeName)
  );

  // Fractional offset in item units during drag (0 when snapped)
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef(null);
  const startXRef = useRef(0);
  const movedRef = useRef(false);

  // Reset drag offset whenever category / items change
  useEffect(() => {
    setDragOffset(0);
    setIsDragging(false);
  }, [items]);

  const stepPx = isMobile ? 62 : 84;

  const handlePointerDown = (e) => {
    startXRef.current = e.clientX;
    movedRef.current = false;
    setIsDragging(true);
    stageRef.current?.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startXRef.current;
    if (Math.abs(dx) > 5) movedRef.current = true;
    setDragOffset(-dx / stepPx);
  };

  const finishDrag = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    stageRef.current?.releasePointerCapture?.(e.pointerId);

    if (movedRef.current && Math.abs(dragOffset) > 0.25) {
      const shift = Math.round(dragOffset);
      const nextIdx = (((activeIdx + shift) % count) + count) % count;
      if (items[nextIdx]) {
        onSelectItem?.(items[nextIdx].name);
      }
    }
    setDragOffset(0);
  };

  const centerBrandColor = items[activeIdx] ? getBrandColor(items[activeIdx].icon) : '#94a3b8';

  return (
    <div
      className={`tech-dial-wrap ${isMobile ? 'is-mobile' : ''}`}
      style={{ '--dial-color': centerBrandColor }}
    >
      <div
        ref={stageRef}
        className={`tech-dial-stage ${isDragging ? 'is-dragging' : ''}`}
        role="listbox"
        aria-label="3D Rotary technology dial"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        {/* Subtle ambient spotlight behind center slot */}
        <div className="tech-dial-glow" aria-hidden="true" />
        <div className="tech-dial-arc-line" aria-hidden="true" />

        {items.map((skill, idx) => {
          // Shortest wrapped angular distance from active center (-count/2 .. +count/2)
          let diff = idx - (activeIdx + dragOffset);
          while (diff > count / 2) diff -= count;
          while (diff < -count / 2) diff += count;

          const absDiff = Math.abs(diff);
          const maxVisible = isMobile ? 2.6 : 3.4;
          const isHidden = absDiff > maxVisible;

          // Smooth 3D CoverFlow arc geometry
          const tx = diff * (isMobile ? 64 : 88);
          const tz = -absDiff * absDiff * (isMobile ? 22 : 28);
          const ty = absDiff * absDiff * (isMobile ? 3.5 : 4.5);
          const ry = Math.max(-52, Math.min(52, -diff * 22));
          const scale = Math.max(0.58, 1.24 - absDiff * 0.2);
          const opacity = isHidden ? 0 : Math.max(0.18, 1 - absDiff * 0.27);
          const zIndex = Math.round(100 - absDiff * 20);

          const isCenter = absDiff < 0.45;
          const brandColor = getBrandColor(skill.icon);

          return (
            <button
              key={skill.name}
              type="button"
              role="option"
              aria-selected={isCenter}
              aria-label={`Select ${skill.name}`}
              className={`tech-dial-item ${isCenter ? 'is-center' : ''}`}
              style={{
                '--node-color': brandColor,
                transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, ${tz.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                opacity: opacity.toFixed(3),
                zIndex,
                pointerEvents: isHidden ? 'none' : 'auto',
              }}
              onClick={(e) => {
                if (movedRef.current) {
                  e.preventDefault();
                  return;
                }
                onSelectItem?.(skill.name);
              }}
            >
              <span className="tech-dial-emblem">
                <img
                  src={getIconSrc(skill.icon)}
                  alt={skill.name}
                  width={isMobile ? '28' : '34'}
                  height={isMobile ? '28' : '34'}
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
            </button>
          );
        })}
      </div>

      {/* Minimal Precision Ruler Ticks Under Dial */}
      <div className="tech-dial-ticks" aria-hidden="true">
        {items.map((skill, idx) => (
          <button
            key={skill.name}
            type="button"
            tabIndex={-1}
            className={`tech-dial-tick ${idx === activeIdx ? 'is-active' : ''}`}
            onClick={() => onSelectItem?.(skill.name)}
          />
        ))}
      </div>

      <p className="tech-dial-hint" aria-hidden="true">
        {isMobile ? 'Swipe or tap icons to spin' : 'Drag left / right or click any icon'}
      </p>
    </div>
  );
}
