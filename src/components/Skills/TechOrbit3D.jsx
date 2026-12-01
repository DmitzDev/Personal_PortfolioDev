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

const hexToRgba = (hex, alpha) => {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(148, 163, 184, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Project a point on a tilted 3D ring at angle theta with interactive camera angles
const projectRingPoint = (radius, theta, tiltX, tiltZ, cosCamX, sinCamX, cosCamY, sinCamY, perspective) => {
  const lx = Math.cos(theta) * radius;
  const ly = Math.sin(theta) * radius;

  const cosZ = Math.cos(tiltZ);
  const sinZ = Math.sin(tiltZ);
  const x1 = lx * cosZ - ly * sinZ;
  const y1 = lx * sinZ + ly * cosZ;

  const cosX = Math.cos(tiltX);
  const sinX = Math.sin(tiltX);
  const y2 = y1 * cosX;
  const z2 = y1 * sinX;

  const x3 = x1 * cosCamY + z2 * sinCamY;
  const z3 = -x1 * sinCamY + z2 * cosCamY;
  const y4 = y2 * cosCamX - z3 * sinCamX;
  const z4 = y2 * sinCamX + z3 * cosCamX;

  const scale = perspective / (perspective - z4);
  return {
    x: x3 * scale,
    y: y4 * scale,
    z: z4,
    scale,
  };
};

/**
 * Desktop-only 60fps 3D Galaxy Orbit for the Tech Stack.
 * Combines a DPR-scaled Canvas layer (depth-graded 3D orbital rings, brand-colored
 * comet trails, 3D cosmic stardust, and hover energy tether) with GPU-composited
 * HTML tech emblems passing in front of and behind a reactive central core.
 */
export function TechOrbit3D({ items, activeName, onHoverItem }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const nodeRefs = useRef([]);
  const activeNameRef = useRef(activeName);

  useEffect(() => {
    activeNameRef.current = activeName;
  }, [activeName]);

  const activeColor = useMemo(() => {
    if (!activeName) return null;
    const found = items.find((i) => i.name === activeName);
    return found ? getBrandColor(found.icon) : null;
  }, [items, activeName]);

  // Configure tilted 3D orbital rings & distribute items evenly
  const { rings, orbitNodes, stardust } = useMemo(() => {
    const n = items.length || 1;
    const ringConfigs =
      n <= 6
        ? [
            { radius: 112, tiltX: 1.04, tiltZ: -0.34, speed: 0.0086 },
            { radius: 160, tiltX: 1.16, tiltZ: 0.4, speed: -0.0056 },
          ]
        : [
            { radius: 96, tiltX: 1.06, tiltZ: -0.32, speed: 0.0094 },
            { radius: 142, tiltX: 1.18, tiltZ: 0.36, speed: -0.0064 },
            { radius: 180, tiltX: 0.96, tiltZ: -0.14, speed: 0.0044 },
          ];

    const buckets = ringConfigs.map(() => []);
    items.forEach((item, idx) => {
      if (ringConfigs.length === 2) {
        buckets[idx % 2].push(item);
      } else {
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

    // Deterministic 3D cosmic stardust particles orbiting lazily around the galaxy
    const dust = Array.from({ length: 34 }, (_, i) => {
      const seed = (i + 1) * 1.6180339;
      return {
        radius: 68 + ((seed * 137.5) % 126),
        theta: (i / 34) * Math.PI * 2,
        tiltX: 0.72 + ((seed * 53.1) % 0.75),
        tiltZ: -0.55 + ((seed * 29.7) % 1.1),
        speed: (i % 2 === 0 ? 1 : -1) * (0.0014 + ((seed * 17) % 0.0028)),
        size: 0.85 + ((seed * 11) % 1.35),
      };
    });

    return { rings: ringConfigs, orbitNodes: nodes, stardust: dust };
  }, [items]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas || orbitNodes.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 410;
    const height = 400;
    const cx = width / 2;
    const cy = height / 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const angles = orbitNodes.map((n) => n.initialAngle);
    const dustAngles = stardust.map((d) => d.theta);
    const perspective = 620;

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
        targetCamY += dx * 0.0085;
        targetCamX = Math.max(-0.85, Math.min(0.85, targetCamX + dy * 0.0085));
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

      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

      // Smooth spring camera easing & hover slowdown
      camX += (targetCamX - camX) * 0.08;
      camY += (targetCamY - camY) * 0.08;

      const hoveredName = activeNameRef.current;
      const desiredTimeScale = hoveredName ? 0.14 : 1;
      timeScale += (desiredTimeScale - timeScale) * 0.08;

      const cosCamX = Math.cos(camX);
      const sinCamX = Math.sin(camX);
      const cosCamY = Math.cos(camY);
      const sinCamY = Math.sin(camY);

      ctx.clearRect(0, 0, width, height);

      // 1. Draw 3D cosmic stardust particles
      for (let d = 0; d < stardust.length; d++) {
        const dust = stardust[d];
        dustAngles[d] += dust.speed * (0.4 + timeScale * 0.6);
        const p = projectRingPoint(
          dust.radius,
          dustAngles[d],
          dust.tiltX,
          dust.tiltZ,
          cosCamX,
          sinCamX,
          cosCamY,
          sinCamY,
          perspective
        );
        const depthNorm = Math.max(0, Math.min(1, (p.z / 195 + 1) / 2));
        const alpha = (isDark ? 0.12 : 0.14) + depthNorm * (isDark ? 0.34 : 0.24);
        ctx.fillStyle = isDark
          ? `rgba(226, 232, 240, ${alpha.toFixed(3)})`
          : `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx + p.x, cy + p.y, dust.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Draw depth-graded 3D elliptical orbital rings (front arcs sharper, back arcs softer)
      const segments = 64;
      const step = (Math.PI * 2) / segments;
      for (let r = 0; r < rings.length; r++) {
        const cfg = rings[r];
        let prev = projectRingPoint(
          cfg.radius,
          0,
          cfg.tiltX,
          cfg.tiltZ,
          cosCamX,
          sinCamX,
          cosCamY,
          sinCamY,
          perspective
        );
        for (let s = 1; s <= segments; s++) {
          const curr = projectRingPoint(
            cfg.radius,
            s * step,
            cfg.tiltX,
            cfg.tiltZ,
            cosCamX,
            sinCamX,
            cosCamY,
            sinCamY,
            perspective
          );
          const avgZ = (prev.z + curr.z) * 0.5;
          const depthNorm = Math.max(0, Math.min(1, (avgZ / 190 + 1) / 2));
          const ringAlpha = (isDark ? 0.05 : 0.06) + depthNorm * (isDark ? 0.19 : 0.15);

          ctx.strokeStyle = isDark
            ? `rgba(226, 232, 240, ${ringAlpha.toFixed(3)})`
            : `rgba(15, 23, 42, ${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = 0.8 + depthNorm * 0.65;
          ctx.beginPath();
          ctx.moveTo(cx + prev.x, cy + prev.y);
          ctx.lineTo(cx + curr.x, cy + curr.y);
          ctx.stroke();

          prev = curr;
        }
      }

      // 3. Advance orbiting tech nodes, draw luminous comet trails + optional focus tether
      let focusedProj = null;
      let focusedColor = null;

      for (let i = 0; i < orbitNodes.length; i++) {
        const node = orbitNodes[i];
        angles[i] += node.speed * timeScale;
        const theta = angles[i];

        const curr = projectRingPoint(
          node.radius,
          theta,
          node.tiltX,
          node.tiltZ,
          cosCamX,
          sinCamX,
          cosCamY,
          sinCamY,
          perspective
        );

        const depthNorm = Math.max(0, Math.min(1, (curr.z / 190 + 1) / 2));
        const isFocused = hoveredName === node.name;

        // Draw smooth brand-colored comet trail behind each orbiting emblem
        const trailSteps = 8;
        const trailDir = node.speed >= 0 ? -1 : 1;
        let tPrev = curr;
        for (let t = 1; t <= trailSteps; t++) {
          const tAngle = theta + trailDir * t * 0.052;
          const tCurr = projectRingPoint(
            node.radius,
            tAngle,
            node.tiltX,
            node.tiltZ,
            cosCamX,
            sinCamX,
            cosCamY,
            sinCamY,
            perspective
          );
          const fade = 1 - t / (trailSteps + 1);
          const trailAlpha =
            fade * (isFocused ? 0.62 : 0.14 + depthNorm * 0.24) * (hoveredName && !isFocused ? 0.4 : 1);

          ctx.strokeStyle = hexToRgba(node.color, trailAlpha.toFixed(3));
          ctx.lineWidth = (isFocused ? 2.4 : 1.55) * fade * curr.scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + tPrev.x, cy + tPrev.y);
          ctx.lineTo(cx + tCurr.x, cy + tCurr.y);
          ctx.stroke();
          tPrev = tCurr;
        }

        if (isFocused) {
          focusedProj = curr;
          focusedColor = node.color;
        }

        // Update HTML emblem via direct GPU transform3d
        const el = nodeRefs.current[i];
        if (!el) continue;

        const finalScale = isFocused ? Math.max(curr.scale * 1.2, 1.16) : curr.scale;
        const finalOpacity = isFocused
          ? 1
          : hoveredName
            ? 0.22 + depthNorm * 0.42
            : 0.34 + depthNorm * 0.66;

        el.style.transform = `translate3d(${curr.x.toFixed(1)}px, ${curr.y.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
        el.style.opacity = finalOpacity.toFixed(3);
        el.style.zIndex = isFocused ? '200' : String(Math.round(depthNorm * 100));
      }

      // 4. Draw subtle glowing energy tether from Central Core to focused node
      if (focusedProj && focusedColor) {
        const grad = ctx.createLinearGradient(cx, cy, cx + focusedProj.x, cy + focusedProj.y);
        grad.addColorStop(0, hexToRgba(focusedColor, 0.18));
        grad.addColorStop(1, hexToRgba(focusedColor, 0.72));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + focusedProj.x, cy + focusedProj.y);
        ctx.stroke();
        ctx.setLineDash([]);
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
  }, [rings, orbitNodes, stardust]);

  return (
    <div
      className="tech-orbit-wrap"
      style={activeColor ? { '--core-active-color': activeColor } : undefined}
      aria-label="Interactive 3D galaxy tech orbit"
    >
      <div ref={stageRef} className="tech-orbit-stage">
        {/* Ambient radial core nebula glow */}
        <div
          className={`tech-orbit-core-glow ${activeColor ? 'is-reactive' : ''}`}
          aria-hidden="true"
        />

        {/* DPR-scaled 60fps Canvas: 3D depth rings, comet trails, stardust & focus tether */}
        <canvas ref={canvasRef} className="tech-orbit-canvas" aria-hidden="true" />

        {/* Central Living Core (zIndex: 50 so back nodes pass behind, front nodes pass over) */}
        <div className={`tech-orbit-core ${activeColor ? 'is-reactive' : ''}`} aria-hidden="true">
          <span className="tech-orbit-core-ring tech-orbit-core-ring-1" />
          <span className="tech-orbit-core-ring tech-orbit-core-ring-2" />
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
                  width="22"
                  height="22"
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
        Drag to tilt galaxy · Hover to inspect
      </p>
    </div>
  );
}
