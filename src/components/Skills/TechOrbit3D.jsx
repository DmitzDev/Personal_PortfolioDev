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
const projectRingPoint = (
  radius,
  theta,
  tiltX,
  tiltZ,
  cosCamX,
  sinCamX,
  cosCamY,
  sinCamY,
  perspective
) => {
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
 * 60fps 3D Galaxy Orbit for the Tech Stack (Desktop + Mobile-Optimized).
 * Desktop: Constellation proximity filaments, twinkling 3D starfield with 4-point glints,
 * brand-colored comet trails, traveling energy spark tether, gyroscope drag inertia.
 * Mobile: Lightweight 320x280 stage, 1x canvas DPR, 14 twinkling stars, 4-step trails,
 * native pan-y scrolling, and tap-to-inspect.
 */
export function TechOrbit3D({ items, activeName, onHoverItem, onSelectItem, isMobile = false }) {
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

  const { rings, orbitNodes, stardust } = useMemo(() => {
    const n = items.length || 1;
    const ringConfigs = isMobile
      ? n <= 6
        ? [
            { radius: 82, tiltX: 1.04, tiltZ: -0.34, speed: 0.0085 },
            { radius: 120, tiltX: 1.16, tiltZ: 0.4, speed: -0.0056 },
          ]
        : [
            { radius: 70, tiltX: 1.06, tiltZ: -0.32, speed: 0.0092 },
            { radius: 104, tiltX: 1.18, tiltZ: 0.36, speed: -0.0062 },
            { radius: 138, tiltX: 0.96, tiltZ: -0.14, speed: 0.0044 },
          ]
      : n <= 6
        ? [
            { radius: 135, tiltX: 1.04, tiltZ: -0.34, speed: 0.0086 },
            { radius: 195, tiltX: 1.16, tiltZ: 0.4, speed: -0.0056 },
          ]
        : [
            { radius: 114, tiltX: 1.06, tiltZ: -0.32, speed: 0.0094 },
            { radius: 168, tiltX: 1.18, tiltZ: 0.36, speed: -0.0064 },
            { radius: 220, tiltX: 0.96, tiltZ: -0.14, speed: 0.0044 },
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

    // Deterministic 3D twinkling starfield
    const dustCount = isMobile ? 14 : 44;
    const minDustR = isMobile ? 52 : 76;
    const dustSpan = isMobile ? 96 : 168;
    const dust = Array.from({ length: dustCount }, (_, i) => {
      const seed = (i + 1) * 1.6180339;
      return {
        radius: minDustR + ((seed * 137.5) % dustSpan),
        theta: (i / dustCount) * Math.PI * 2,
        tiltX: 0.65 + ((seed * 53.1) % 0.82),
        tiltZ: -0.6 + ((seed * 29.7) % 1.2),
        speed: (i % 2 === 0 ? 1 : -1) * (0.0012 + ((seed * 17) % 0.0028)),
        size: 0.8 + ((seed * 11) % 1.35),
        twinklePhase: (seed * 19.3) % (Math.PI * 2),
        twinkleSpeed: 0.025 + ((seed * 7.1) % 0.035),
        isGlint: !isMobile && i % 7 === 0,
      };
    });

    return { rings: ringConfigs, orbitNodes: nodes, stardust: dust };
  }, [items, isMobile]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas || orbitNodes.length === 0) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const width = isMobile ? 320 : 520;
    const height = isMobile ? 280 : 460;
    const cx = width / 2;
    const cy = height / 2;
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const angles = orbitNodes.map((n) => n.initialAngle);
    const dustAngles = stardust.map((d) => d.theta);
    const glintAngles = rings.map((_, i) => i * 2.1);
    const perspective = isMobile ? 520 : 740;
    const depthSpan = isMobile ? 148 : 230;
    const ringSegments = isMobile ? 36 : 64;
    const trailSteps = isMobile ? 4 : 8;

    let camX = 0.08;
    let camY = 0;
    let targetCamX = 0.08;
    let targetCamY = 0;
    let dragVelX = 0;
    let dragVelY = 0;
    let timeScale = 1;
    let frameTick = 0;

    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let isVisible = true;
    let pulsePhase = 0;
    let sparkPhase = 0;
    let rafId = null;

    const handlePointerDown = (e) => {
      isDragging = true;
      dragVelX = 0;
      dragVelY = 0;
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
        dragVelY = dx * 0.0085;
        dragVelX = dy * 0.0085;
        targetCamY += dragVelY;
        targetCamX = Math.max(-0.85, Math.min(0.85, targetCamX + dragVelX));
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

    if (!isMobile) {
      stage.addEventListener('pointerdown', handlePointerDown);
      stage.addEventListener('pointermove', handlePointerMove);
      stage.addEventListener('pointerup', handlePointerUp);
      stage.addEventListener('pointercancel', handlePointerUp);
      stage.addEventListener('pointerleave', handlePointerLeave);
    }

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

      frameTick++;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

      // Gyroscope drag inertia damping after release
      if (!isDragging && (Math.abs(dragVelX) > 0.0002 || Math.abs(dragVelY) > 0.0002)) {
        targetCamY += dragVelY;
        targetCamX = Math.max(-0.85, Math.min(0.85, targetCamX + dragVelX));
        dragVelX *= 0.92;
        dragVelY *= 0.92;
      }

      camX += (targetCamX - camX) * 0.08;
      camY += (targetCamY - camY) * 0.08;

      const focusedName = activeNameRef.current;
      const focusedNodeMeta = focusedName
        ? orbitNodes.find((n) => n.name === focusedName)
        : null;
      const desiredTimeScale = focusedName ? (isMobile ? 0.3 : 0.14) : 1;
      timeScale += (desiredTimeScale - timeScale) * 0.08;
      pulsePhase = (pulsePhase + 0.028) % 1;
      sparkPhase = (sparkPhase + 0.04) % 1;

      const cosCamX = Math.cos(camX);
      const sinCamX = Math.sin(camX);
      const cosCamY = Math.cos(camY);
      const sinCamY = Math.sin(camY);

      ctx.clearRect(0, 0, width, height);

      // 1. Twinkling 3D starfield with delicate 4-point star glints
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
        const depthNorm = Math.max(0, Math.min(1, (p.z / depthSpan + 1) / 2));
        const twinkle = 0.65 + 0.35 * Math.sin(frameTick * dust.twinkleSpeed + dust.twinklePhase);
        const alpha = ((isDark ? 0.12 : 0.14) + depthNorm * (isDark ? 0.38 : 0.26)) * twinkle;
        const px = cx + p.x;
        const py = cy + p.y;
        const rStar = dust.size * p.scale;

        ctx.fillStyle = isDark
          ? `rgba(226, 232, 240, ${alpha.toFixed(3)})`
          : `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, rStar, 0, Math.PI * 2);
        ctx.fill();

        // Subtle 4-point star glint on select bright front stars (desktop only)
        if (dust.isGlint && depthNorm > 0.55) {
          const arm = rStar * 3.1 * twinkle;
          ctx.strokeStyle = isDark
            ? `rgba(241, 245, 249, ${(alpha * 0.65).toFixed(3)})`
            : `rgba(15, 23, 42, ${(alpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(px - arm, py);
          ctx.lineTo(px + arm, py);
          ctx.moveTo(px, py - arm);
          ctx.lineTo(px, py + arm);
          ctx.stroke();
        }
      }

      // 2. Depth-graded 3D elliptical orbital rings + subtle traveling specular glint
      const step = (Math.PI * 2) / ringSegments;
      for (let r = 0; r < rings.length; r++) {
        const cfg = rings[r];
        const isActiveRing = focusedNodeMeta && focusedNodeMeta.ringIdx === r;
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
        for (let s = 1; s <= ringSegments; s++) {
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
          const depthNorm = Math.max(0, Math.min(1, (avgZ / depthSpan + 1) / 2));

          if (isActiveRing) {
            const activeAlpha = 0.14 + depthNorm * 0.36;
            ctx.strokeStyle = hexToRgba(focusedNodeMeta.color, activeAlpha.toFixed(3));
            ctx.lineWidth = 1.15 + depthNorm * 0.85;
          } else {
            const ringAlpha = (isDark ? 0.05 : 0.06) + depthNorm * (isDark ? 0.2 : 0.16);
            ctx.strokeStyle = isDark
              ? `rgba(226, 232, 240, ${ringAlpha.toFixed(3)})`
              : `rgba(15, 23, 42, ${ringAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.8 + depthNorm * 0.6;
          }
          ctx.beginPath();
          ctx.moveTo(cx + prev.x, cy + prev.y);
          ctx.lineTo(cx + curr.x, cy + curr.y);
          ctx.stroke();

          prev = curr;
        }

        // Subtle orbiting specular glint racing along each ring
        glintAngles[r] += cfg.speed * 2.1 * (0.35 + timeScale * 0.65);
        const gp = projectRingPoint(
          cfg.radius,
          glintAngles[r],
          cfg.tiltX,
          cfg.tiltZ,
          cosCamX,
          sinCamX,
          cosCamY,
          sinCamY,
          perspective
        );
        const gDepth = Math.max(0, Math.min(1, (gp.z / depthSpan + 1) / 2));
        ctx.fillStyle = isActiveRing
          ? hexToRgba(focusedNodeMeta.color, (0.35 + gDepth * 0.55).toFixed(3))
          : isDark
            ? `rgba(248, 250, 252, ${(0.18 + gDepth * 0.42).toFixed(3)})`
            : `rgba(15, 23, 42, ${(0.15 + gDepth * 0.32).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx + gp.x, cy + gp.y, 1.5 * gp.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Project all orbiting tech nodes
      const projectedNodes = new Array(orbitNodes.length);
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
        const depthNorm = Math.max(0, Math.min(1, (curr.z / depthSpan + 1) / 2));
        projectedNodes[i] = { curr, depthNorm, node, theta };
      }

      // 4. Desktop-only subtle Constellation Proximity Filaments between nearby orbiting nodes
      if (!isMobile) {
        const maxDist = 112;
        ctx.lineWidth = 0.75;
        for (let i = 0; i < projectedNodes.length; i++) {
          const a = projectedNodes[i];
          for (let j = i + 1; j < projectedNodes.length; j++) {
            const b = projectedNodes[j];
            const dx = a.curr.x - b.curr.x;
            const dy = a.curr.y - b.curr.y;
            const dist = Math.hypot(dx, dy);
            if (dist < maxDist) {
              const proximity = 1 - dist / maxDist;
              const avgDepth = (a.depthNorm + b.depthNorm) * 0.5;
              const filAlpha = proximity * avgDepth * (isDark ? 0.22 : 0.16) * (focusedName ? 0.45 : 1);
              ctx.strokeStyle = isDark
                ? `rgba(203, 213, 225, ${filAlpha.toFixed(3)})`
                : `rgba(15, 23, 42, ${filAlpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(cx + a.curr.x, cy + a.curr.y);
              ctx.lineTo(cx + b.curr.x, cy + b.curr.y);
              ctx.stroke();
            }
          }
        }
      }

      // 5. Draw luminous comet trails & update GPU-composited HTML emblems
      for (let i = 0; i < projectedNodes.length; i++) {
        const { curr, depthNorm, node, theta } = projectedNodes[i];
        const isFocused = focusedName === node.name;

        const trailDir = node.speed >= 0 ? -1 : 1;
        const trailArc = isMobile ? 0.075 : 0.052;
        let tPrev = curr;
        for (let t = 1; t <= trailSteps; t++) {
          const tAngle = theta + trailDir * t * trailArc;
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
            fade * (isFocused ? 0.65 : 0.15 + depthNorm * 0.25) * (focusedName && !isFocused ? 0.42 : 1);

          ctx.strokeStyle = hexToRgba(node.color, trailAlpha.toFixed(3));
          ctx.lineWidth = (isFocused ? 2.3 : 1.5) * fade * curr.scale;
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

        const el = nodeRefs.current[i];
        if (!el) continue;

        const finalScale = isFocused ? Math.max(curr.scale * 1.18, 1.14) : curr.scale;
        const finalOpacity = isFocused
          ? 1
          : focusedName
            ? 0.26 + depthNorm * 0.42
            : 0.36 + depthNorm * 0.64;

        el.style.transform = `translate3d(${curr.x.toFixed(1)}px, ${curr.y.toFixed(1)}px, 0) scale(${finalScale.toFixed(3)})`;
        el.style.opacity = finalOpacity.toFixed(3);
        el.style.zIndex = isFocused ? '200' : String(Math.round(depthNorm * 100));
      }

      // 6. Glowing energy tether + traveling energy spark + expanding radar pulse on focused node
      if (focusedProj && focusedColor) {
        const fx = cx + focusedProj.x;
        const fy = cy + focusedProj.y;

        const grad = ctx.createLinearGradient(cx, cy, fx, fy);
        grad.addColorStop(0, hexToRgba(focusedColor, 0.2));
        grad.addColorStop(1, hexToRgba(focusedColor, 0.78));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.setLineDash([]);

        // Traveling luminous data spark gliding from core to focused node
        const sx = cx + (fx - cx) * sparkPhase;
        const sy = cy + (fy - cy) * sparkPhase;
        ctx.fillStyle = focusedColor;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
        ctx.fill();

        // Expanding subtle radar pulse ring around focused node
        const baseR = (isMobile ? 19 : 25) * focusedProj.scale;
        const pulseR = baseR + pulsePhase * (isMobile ? 16 : 24);
        const pulseAlpha = (1 - pulsePhase) * 0.58;
        ctx.strokeStyle = hexToRgba(focusedColor, pulseAlpha.toFixed(3));
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(fx, fy, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      if (!isMobile) {
        stage.removeEventListener('pointerdown', handlePointerDown);
        stage.removeEventListener('pointermove', handlePointerMove);
        stage.removeEventListener('pointerup', handlePointerUp);
        stage.removeEventListener('pointercancel', handlePointerUp);
        stage.removeEventListener('pointerleave', handlePointerLeave);
      }
    };
  }, [rings, orbitNodes, stardust, isMobile]);

  return (
    <div
      className={`tech-orbit-wrap ${isMobile ? 'is-mobile' : ''}`}
      style={activeColor ? { '--core-active-color': activeColor } : undefined}
      aria-label="Interactive 3D galaxy tech orbit"
    >
      <div ref={stageRef} className="tech-orbit-stage">
        <div
          className={`tech-orbit-core-glow ${activeColor ? 'is-reactive' : ''}`}
          aria-hidden="true"
        />

        <canvas ref={canvasRef} className="tech-orbit-canvas" aria-hidden="true" />

        <div className={`tech-orbit-core ${activeColor ? 'is-reactive' : ''}`} aria-hidden="true">
          <span className="tech-orbit-core-ring tech-orbit-core-ring-1" />
          <span className="tech-orbit-core-ring tech-orbit-core-ring-2" />
          <img
            src={personalInfo.logoImage}
            alt=""
            width={isMobile ? '22' : '32'}
            height={isMobile ? '22' : '32'}
            draggable="false"
            loading="lazy"
          />
        </div>

        {orbitNodes.map((pt, idx) => {
          const isFocused = activeName === pt.name;
          return (
            <button
              key={pt.name}
              type="button"
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              className={`tech-orbit-node ${isFocused ? 'is-focused' : ''}`}
              style={{ '--node-color': pt.color }}
              aria-label={`Inspect ${pt.name}`}
              onClick={() => onSelectItem?.(pt.name)}
              onMouseEnter={!isMobile ? () => onHoverItem?.(pt.name) : undefined}
              onMouseLeave={!isMobile ? () => onHoverItem?.(null) : undefined}
            >
              <span className="tech-orbit-emblem">
                <img
                  src={getIconSrc(pt.icon)}
                  alt={pt.name}
                  width={isMobile ? '18' : '24'}
                  height={isMobile ? '18' : '24'}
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
            </button>
          );
        })}
      </div>

      <p className="tech-orbit-hint" aria-hidden="true">
        {isMobile ? 'Tap any icon to inspect' : 'Drag to tilt galaxy · Hover to inspect'}
      </p>
    </div>
  );
}
