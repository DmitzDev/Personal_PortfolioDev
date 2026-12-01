import React, { useEffect, useRef, useMemo } from 'react';
import { tech3DConfig } from '../shared/tech3DData';
import { personalInfo } from '../../data/personalInfo';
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
 * Desktop-only 60fps 3D Multi-Ring Planetary Orbit for the Tech Stack.
 * Icons orbit along tilted 3D elliptical paths passing in front of and behind
 * a central core, with drag-to-tilt 3D camera control and zero React re-renders per frame.
 */
export function TechOrbit3D({ items, activeName, onHoverItem }) {
  const stageRef = useRef(null);
  const nodeRefs = useRef([]);
  const ringRefs = useRef([]);
  const activeNameRef = useRef(activeName);

  useEffect(() => {
    activeNameRef.current = activeName;
  }, [activeName]);

  // Configure 2 or 3 tilted 3D orbital rings depending on item count
  const { rings, orbitNodes } = useMemo(() => {
    const n = items.length || 1;
    const ringConfigs =
      n <= 6
        ? [
            { radius: 112, tiltX: 1.05, tiltZ: -0.35, speed: 0.0085 },
            { radius: 158, tiltX: 1.15, tiltZ: 0.42, speed: -0.0058 },
          ]
        : [
            { radius: 96, tiltX: 1.08, tiltZ: -0.32, speed: 0.0092 },
            { radius: 142, tiltX: 1.18, tiltZ: 0.36, speed: -0.0064 },
            { radius: 178, tiltX: 0.96, tiltZ: -0.14, speed: 0.0044 },
          ];

    // Distribute items evenly across rings
    const buckets = ringConfigs.map(() => []);
    items.forEach((item, idx) => {
      if (ringConfigs.length === 2) {
        buckets[idx % 2].push(item);
      } else {
        // 5 on inner, 7 on middle, rest on outer
        if (idx < 5) buckets[0].push(item);
        else if (idx < 12) buckets[1].push(item);
        else buckets[2].push(item);
      }
    });

    const nodes = [];
    buckets.forEach((bucket, ringIdx) => {
      const cfg = ringConfigs[ringIdx];
      const count = bucket.length || 1;
      bucket.forEach((item, i) => {
        nodes.push({
          name: item.name,
          icon: item.icon,
          color: getBrandColor(item.icon),
          ringIdx,
          radius: cfg.radius,
          tiltX: cfg.tiltX,
          tiltZ: cfg.tiltZ,
          speed: cfg.speed,
          initialAngle: (i / count) * Math.PI * 2 + ringIdx * 0.7,
        });
      });
    });

    return { rings: ringConfigs, orbitNodes: nodes };
  }, [items]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || orbitNodes.length === 0) return;

    const angles = orbitNodes.map((n) => n.initialAngle);
    const perspective = 620;

    // Interactive camera tilt angles (radians)
    let camX = 0.08;
    let camY = 0;
    let targetCamX = 0.08;
    let targetCamY = 0;
    let timeScale = 1;

    let isDragging = false;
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
        targetCamY += dx * 0.008;
        targetCamX = Math.max(-0.85, Math.min(0.85, targetCamX + dy * 0.008));
        return;
      }

      const rect = stage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetCamY = nx * 0.24;
      targetCamX = 0.08 + ny * 0.22;
    };

    const handlePointerUp = (e) => {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove('is-dragging');
      stage.releasePointerCapture?.(e.pointerId);
    };

    const handlePointerLeave = () => {
      isDragging = false;
      stage.classList.remove('is-dragging');
      targetCamX = 0.08;
      targetCamY = 0;
    };

    stage.addEventListener('pointerdown', handlePointerDown);
    stage.addEventListener('pointermove', handlePointerMove);
    stage.addEventListener('pointerup', handlePointerUp);
    stage.addEventListener('pointercancel', handlePointerUp);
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

      // Ease camera tilt & hover slowdown
      camX += (targetCamX - camX) * 0.08;
      camY += (targetCamY - camY) * 0.08;

      const isHoveringNode = Boolean(activeNameRef.current);
      const desiredTimeScale = isHoveringNode ? 0.16 : 1;
      timeScale += (desiredTimeScale - timeScale) * 0.08;

      const cosCamX = Math.cos(camX);
      const sinCamX = Math.sin(camX);
      const cosCamY = Math.cos(camY);
      const sinCamY = Math.sin(camY);

      // Update visual 3D tilted orbital ring tracks to match exact math
      for (let r = 0; r < rings.length; r++) {
        const ringEl = ringRefs.current[r];
        if (!ringEl) continue;
        const cfg = rings[r];
        const rxDeg = ((cfg.tiltX + camX) * 180) / Math.PI;
        const ryDeg = (camY * 180) / Math.PI;
        const rzDeg = (cfg.tiltZ * 180) / Math.PI;
        ringEl.style.transform = `translate(-50%, -50%) perspective(${perspective}px) rotateY(${ryDeg.toFixed(2)}deg) rotateX(${rxDeg.toFixed(2)}deg) rotateZ(${rzDeg.toFixed(2)}deg)`;
      }

      // Advance each orbiting tech node along its tilted 3D ellipse
      for (let i = 0; i < orbitNodes.length; i++) {
        const node = orbitNodes[i];
        angles[i] += node.speed * timeScale;
        const theta = angles[i];

        // Position on flat XY circle of radius R
        const lx = Math.cos(theta) * node.radius;
        const ly = Math.sin(theta) * node.radius;

        // Apply ring's Z tilt
        const cosZ = Math.cos(node.tiltZ);
        const sinZ = Math.sin(node.tiltZ);
        const x1 = lx * cosZ - ly * sinZ;
        const y1 = lx * sinZ + ly * cosZ;

        // Apply ring's X tilt (creates the 3D ellipse passing front & back)
        const cosX = Math.cos(node.tiltX);
        const sinX = Math.sin(node.tiltX);
        const y2 = y1 * cosX;
        const z2 = y1 * sinX;

        // Apply interactive camera rotation (Y then X)
        const x3 = x1 * cosCamY + z2 * sinCamY;
        const z3 = -x1 * sinCamY + z2 * cosCamY;
        const y4 = y2 * cosCamX - z3 * sinCamX;
        const z4 = y2 * sinCamX + z3 * cosCamX;

        const el = nodeRefs.current[i];
        if (!el) continue;

        const scale = perspective / (perspective - z4);
        const depthNorm = Math.max(0, Math.min(1, (z4 / 190 + 1) / 2)); // 0 (back) to 1 (front)
        const isFocused = activeNameRef.current === node.name;

        const finalScale = isFocused ? Math.max(scale * 1.2, 1.16) : scale;
        const finalOpacity = isFocused
          ? 1
          : activeNameRef.current
            ? 0.22 + depthNorm * 0.42
            : 0.34 + depthNorm * 0.66;

        el.style.transform = `translate3d(${x3.toFixed(1)}px, ${y4.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
        el.style.opacity = finalOpacity.toFixed(3);
        // Core sits at zIndex 50 -> nodes < 50 pass behind core, > 50 pass in front!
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
      stage.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [rings, orbitNodes]);

  return (
    <div className="tech-orbit-wrap" aria-label="Interactive 3D planetary tech orbit">
      <div ref={stageRef} className="tech-orbit-stage">
        {/* Ambient radial core glow */}
        <div className="tech-orbit-core-glow" aria-hidden="true" />

        {/* 3D Tilted Elliptical Orbital Tracks */}
        {rings.map((ring, idx) => (
          <div
            key={ring.radius}
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
            className="tech-orbit-track"
            style={{
              width: `${ring.radius * 2}px`,
              height: `${ring.radius * 2}px`,
            }}
            aria-hidden="true"
          />
        ))}

        {/* Central Gravitational Core (zIndex: 50 so back nodes pass behind, front nodes pass over) */}
        <div className="tech-orbit-core" aria-hidden="true">
          <img
            src={personalInfo.logoImage}
            alt=""
            width="28"
            height="28"
            draggable="false"
            loading="lazy"
          />
        </div>

        {/* 3D Orbiting Tech Nodes */}
        {orbitNodes.map((pt, idx) => {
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
                  width="24"
                  height="24"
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
        Drag to tilt orbit · Hover to inspect
      </p>
    </div>
  );
}
