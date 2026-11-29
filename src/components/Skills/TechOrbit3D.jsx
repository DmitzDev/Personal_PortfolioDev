import React, { useEffect, useRef, useMemo } from 'react';
import { tech3DConfig } from '../shared/tech3DData';
import antigravitySvg from '../../assets/antigravity.svg';
import archLinuxSvg from '../../assets/archlinux.svg';
import './TechOrbit3D.css';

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
 * Desktop-only 60fps 3D Fibonacci Sphere for the Tech Stack.
 * Uses direct DOM transform3d updates via refs (zero React re-renders per frame)
 * and auto-pauses when scrolled out of view via IntersectionObserver.
 */
export function TechOrbit3D({ items, activeName, onHoverItem }) {
  const stageRef = useRef(null);
  const nodeRefs = useRef([]);
  const activeNameRef = useRef(activeName);

  useEffect(() => {
    activeNameRef.current = activeName;
  }, [activeName]);

  // Distribute points evenly on a unit 3D sphere using the Golden Angle Fibonacci Lattice
  const basePoints = useMemo(() => {
    const n = items.length || 1;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    return items.map((item, i) => {
      const y = 1 - (i / (n - 1 || 1)) * 2; // 1 to -1
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;
      return {
        x,
        y,
        z,
        name: item.name,
        icon: item.icon,
        color: getBrandColor(item.icon),
      };
    });
  }, [items]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || basePoints.length === 0) return;

    // Live mutable 3D points & rotation velocity
    const points = basePoints.map((p) => ({ x: p.x, y: p.y, z: p.z }));
    const radius = basePoints.length <= 6 ? 128 : 158;
    const perspective = 520;

    let velX = 0.0022;
    let velY = 0.0048;
    let targetVelX = 0.0022;
    let targetVelY = 0.0048;

    let isDragging = false;
    let isPointerInside = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let isVisible = true;
    let rafId = null;

    const handlePointerDown = (e) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      stage.classList.add('is-dragging');
      stage.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e) => {
      if (isDragging) {
        const dx = e.clientX - lastPointerX;
        const dy = e.clientY - lastPointerY;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        velY = dx * 0.0065;
        velX = -dy * 0.0065;
        return;
      }

      const rect = stage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetVelY = nx * 0.011;
      targetVelX = -ny * 0.009;
    };

    const handlePointerUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove('is-dragging');
      stage.releasePointerCapture?.(e.pointerId);
    };

    const handlePointerEnter = () => {
      isPointerInside = true;
    };

    const handlePointerLeave = () => {
      isPointerInside = false;
      isDragging = false;
      stage.classList.remove('is-dragging');
      targetVelX = 0.0022;
      targetVelY = 0.0048;
    };

    stage.addEventListener('pointerdown', handlePointerDown);
    stage.addEventListener('pointermove', handlePointerMove);
    stage.addEventListener('pointerup', handlePointerUp);
    stage.addEventListener('pointercancel', handlePointerUp);
    stage.addEventListener('pointerenter', handlePointerEnter);
    stage.addEventListener('pointerleave', handlePointerLeave);

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(stage);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      // Smooth velocity easing & inertia damping
      const hoveredActive = Boolean(activeNameRef.current);
      if (!isDragging) {
        const damping = hoveredActive ? 0.06 : 0.045;
        const goalX = hoveredActive ? targetVelX * 0.18 : isPointerInside ? targetVelX : 0.002;
        const goalY = hoveredActive ? targetVelY * 0.18 : isPointerInside ? targetVelY : 0.0046;
        velX += (goalX - velX) * damping;
        velY += (goalY - velY) * damping;
      }

      const cosX = Math.cos(velX);
      const sinX = Math.sin(velX);
      const cosY = Math.cos(velY);
      const sinY = Math.sin(velY);

      for (let i = 0; i < points.length; i++) {
        const p = points[i];

        // Rotate around Y axis
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;

        // Rotate around X axis
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;

        p.x = x1;
        p.y = y2;
        p.z = z2;

        const el = nodeRefs.current[i];
        if (!el) continue;

        const px = p.x * radius;
        const py = p.y * radius;
        const pz = p.z * radius;

        const scale = perspective / (perspective - pz);
        const depthNorm = (p.z + 1) / 2; // 0 (back) to 1 (front)
        const isFocused = activeNameRef.current === basePoints[i].name;

        const finalScale = isFocused ? Math.max(scale * 1.18, 1.12) : scale;
        const finalOpacity = isFocused
          ? 1
          : activeNameRef.current
            ? 0.22 + depthNorm * 0.45
            : 0.28 + depthNorm * 0.72;

        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
        el.style.opacity = finalOpacity.toFixed(3);
        el.style.zIndex = isFocused ? '200' : String(Math.round(depthNorm * 100));
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      stage.removeEventListener('pointerdown', handlePointerDown);
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerup', handlePointerUp);
      stage.removeEventListener('pointercancel', handlePointerUp);
      stage.removeEventListener('pointerenter', handlePointerEnter);
      stage.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [basePoints]);

  return (
    <div className="tech-orbit-wrap" aria-label="Interactive 3D technology sphere">
      <div ref={stageRef} className="tech-orbit-stage">
        {/* Subtle architectural orbital guide rings */}
        <div className="tech-orbit-ring tech-orbit-ring-outer" aria-hidden="true" />
        <div className="tech-orbit-ring tech-orbit-ring-inner" aria-hidden="true" />
        <div className="tech-orbit-core-glow" aria-hidden="true" />

        {/* 3D Projected Tech Nodes */}
        {basePoints.map((pt, idx) => {
          const isFocused = activeName === pt.name;
          return (
            <div
              key={pt.name}
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              className={`tech-orbit-node ${isFocused ? 'is-focused' : ''}`}
              style={{ '--node-color': pt.color }}
              onMouseEnter={() => onHoverItem?.(pt.name)}
              onMouseLeave={() => onHoverItem?.(null)}
            >
              <span className="tech-orbit-emblem">
                <img
                  src={getIconSrc(pt.icon)}
                  alt={pt.name}
                  width="26"
                  height="26"
                  draggable="false"
                  loading="lazy"
                  onError={(e) => {
                    if (!e.currentTarget.dataset.retried) {
                      e.currentTarget.dataset.retried = 'true';
                      const clean = String(pt.icon || '').toLowerCase();
                      e.currentTarget.src = `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${clean}/${clean}-plain.svg`;
                    }
                  }}
                />
              </span>
              <span className="tech-orbit-label">{pt.name}</span>
            </div>
          );
        })}
      </div>

      <p className="tech-orbit-hint" aria-hidden="true">
        Drag to rotate · Hover to focus
      </p>
    </div>
  );
}
