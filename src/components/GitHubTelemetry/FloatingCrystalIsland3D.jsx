import React, { useEffect, useRef, useMemo, useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import './FloatingCrystalIsland3D.css';

const DEFAULT_YAW = 0;       // Straight horizontal by default (Jan -> Dec)
const DEFAULT_PITCH = 0.56;  // Elevated 3D angle showing full skyline depth

// Option 1B: Emerald -> Mint -> Sky-Cyan -> Ice-Cyan Crystal Spectrum
const CRYSTAL_PALETTE = {
  dark: {
    waferTop: ['#1c2434', '#16202e', '#1c283a'],
    waferEdgeL: 'rgba(16, 185, 129, 0.42)',
    waferEdgeR: 'rgba(56, 189, 248, 0.45)',
    waferStroke: 'rgba(56, 189, 248, 0.3)',
    shadowFill: 'rgba(0, 0, 0, 0.36)',
    glowCenter: 'rgba(16, 185, 129, 0.24)',
    glowMid: 'rgba(6, 182, 212, 0.09)',
    labelColor: '#64748b',
    levels: [
      { top: 'rgba(49, 58, 76, 0.62)', sideA: 'rgba(30, 37, 52, 0.72)', sideB: 'rgba(22, 28, 40, 0.78)', rim: 'rgba(255, 255, 255, 0.07)' },
      { top: '#10b981', sideA: '#047857', sideB: '#065f46', rim: 'rgba(255, 255, 255, 0.28)' },
      { top: '#2dd4bf', sideA: '#0d9488', sideB: '#0f766e', rim: 'rgba(255, 255, 255, 0.36)' },
      { top: '#38bdf8', sideA: '#0284c7', sideB: '#0369a1', rim: 'rgba(255, 255, 255, 0.55)' },
      { top: '#bae6fd', sideA: '#38bdf8', sideB: '#0284c7', rim: 'rgba(255, 255, 255, 0.78)' },
    ],
  },
  light: {
    waferTop: ['#f8fafc', '#eef2f6', '#e2e8f0'],
    waferEdgeL: 'rgba(16, 185, 129, 0.55)',
    waferEdgeR: 'rgba(14, 165, 233, 0.55)',
    waferStroke: 'rgba(14, 165, 233, 0.32)',
    shadowFill: 'rgba(15, 23, 42, 0.12)',
    glowCenter: 'rgba(16, 185, 129, 0.16)',
    glowMid: 'rgba(14, 165, 233, 0.08)',
    labelColor: '#475569',
    levels: [
      { top: 'rgba(226, 232, 240, 0.9)', sideA: 'rgba(203, 213, 225, 0.9)', sideB: 'rgba(186, 198, 214, 0.92)', rim: 'rgba(255, 255, 255, 0.85)' },
      { top: '#10b981', sideA: '#059669', sideB: '#047857', rim: 'rgba(255, 255, 255, 0.45)' },
      { top: '#14b8a6', sideA: '#0d9488', sideB: '#0f766e', rim: 'rgba(255, 255, 255, 0.52)' },
      { top: '#0ea5e9', sideA: '#0284c7', sideB: '#0369a1', rim: 'rgba(255, 255, 255, 0.65)' },
      { top: '#38bdf8', sideA: '#0284c7', sideB: '#075985', rim: 'rgba(255, 255, 255, 0.85)' },
    ],
  },
};

export const CRYSTAL_LEGEND_COLORS = {
  dark: ['#273043', '#10b981', '#2dd4bf', '#38bdf8', '#bae6fd'],
  light: ['#e2e8f0', '#10b981', '#14b8a6', '#0ea5e9', '#38bdf8'],
};

// Fast 2D point-in-quad test using cross products
const pointInQuad = (px, py, q) => {
  let pos = 0;
  let neg = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    const cross = (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
    if (cross > 0) pos++;
    else if (cross < 0) neg++;
  }
  return pos === 0 || neg === 0;
};

/**
 * Interactive 3D Floating Crystal Island (Option 1B) rendered on a demand-driven
 * DPR-scaled HTML5 Canvas. Horizontal by default; drag with mouse or finger to
 * rotate/tilt smoothly in 3D space. Zero CPU usage when idle.
 */
export function FloatingCrystalIsland3D({
  contributions,
  monthLabels,
  isDark,
  onHoverCell,
  isSunk,
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [isRotated, setIsRotated] = useState(false);

  // Camera & animation state stored in refs for 60fps zero-re-render dragging
  const camRef = useRef({
    yaw: DEFAULT_YAW,
    pitch: DEFAULT_PITCH,
    targetYaw: DEFAULT_YAW,
    targetPitch: DEFAULT_PITCH,
    rise: 0,
    hoveredIdx: -1,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  // Hit-test cache of projected front-to-back bar bounding quads
  const hitBoxesRef = useRef([]);
  const scheduleDrawRef = useRef(() => {});

  // Precompute 3D cell coordinates once per dataset
  const { cells, weekCount } = useMemo(() => {
    if (!contributions || contributions.length === 0) {
      return { cells: [], weekCount: 53 };
    }
    const firstDate = new Date(contributions[0].date);
    const toEpochDays = (d) => Math.floor(d.getTime() / (24 * 60 * 60 * 1000));
    const sundayOfFirstWeek = toEpochDays(firstDate) - firstDate.getUTCDay();

    let maxWeek = 51;
    const list = contributions.map((cal) => {
      const calDate = new Date(cal.date);
      const week = Math.floor((toEpochDays(calDate) - sundayOfFirstWeek) / 7);
      const day = calDate.getUTCDay();
      if (week > maxWeek) maxWeek = week;
      const h =
        cal.count === 0
          ? 2.2
          : Math.min(72, Math.log10(cal.count / 5 + 1) * 46 + 14);
      return { cal, week, day, level: cal.level || 0, h };
    });

    return { cells: list, weekCount: maxWeek + 1 };
  }, [contributions]);

  const handleResetView = useCallback(() => {
    camRef.current.targetYaw = DEFAULT_YAW;
    camRef.current.targetPitch = DEFAULT_PITCH;
    setIsRotated(false);
    scheduleDrawRef.current();
  }, []);

  // Trigger smooth rise wave when data updates or unsinks
  useEffect(() => {
    camRef.current.rise = isSunk ? 0 : 0.01;
    scheduleDrawRef.current();
  }, [cells, isSunk]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = null;
    let width = 1000;
    let height = 270;
    let dpr = 1;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(300, Math.round(rect.width));
      const isCompact = width < 640;
      height = isCompact ? 225 : 275;
      dpr = isCompact
        ? Math.min(window.devicePixelRatio || 1, 1.5)
        : Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scheduleDraw();
    };

    const drawFrame = () => {
      rafId = null;
      const cam = camRef.current;
      const palette = isDark ? CRYSTAL_PALETTE.dark : CRYSTAL_PALETTE.light;

      // Smooth spring interpolation for yaw, pitch, and rise wave
      const dYaw = cam.targetYaw - cam.yaw;
      const dPitch = cam.targetPitch - cam.pitch;
      cam.yaw += dYaw * 0.14;
      cam.pitch += dPitch * 0.14;

      const targetRise = isSunk ? 0 : 1;
      const dRise = targetRise - cam.rise;
      cam.rise += dRise * 0.12;
      if (Math.abs(dRise) < 0.004) cam.rise = targetRise;

      ctx.clearRect(0, 0, width, height);

      // Fit the 52-week wafer cleanly inside viewport width
      const isCompact = width < 640;
      const cellStep = Math.min(18.5, Math.max(5.4, (width - (isCompact ? 34 : 110)) / (weekCount + 1.5)));
      const barSize = cellStep * 0.78;
      const halfBar = barSize * 0.5;
      const totalW = weekCount * cellStep;
      const totalD = 7 * cellStep;
      const halfW = totalW * 0.5;
      const halfD = totalD * 0.5;
      const heightScale = Math.min(1.05, Math.max(0.58, cellStep / 15.5));

      const fov = isCompact ? 720 : 1050;
      const cx = width * 0.5;
      const cy = height * (isCompact ? 0.58 : 0.6);

      const cosY = Math.cos(cam.yaw);
      const sinY = Math.sin(cam.yaw);
      const cosP = Math.cos(cam.pitch);
      const sinP = Math.sin(cam.pitch);

      // 3D -> 2D perspective projection (world: X=right, Y=up, Z=toward viewer)
      const project = (wx, wy, wz) => {
        // Rotate around Y (yaw)
        const x1 = wx * cosY - wz * sinY;
        const z1 = wx * sinY + wz * cosY;
        // Rotate around X (pitch)
        const y2 = -wy * cosP + z1 * sinP;
        const z2 = wy * sinP + z1 * cosP;
        const sc = fov / (fov + z2 + 240);
        return { x: cx + x1 * sc, y: cy + y2 * sc, z: z2, sc };
      };

      const padX = cellStep * 0.85;
      const padZ = cellStep * 0.75;

      // 1. Ambient levitation shadow & emerald-cyan underglow below wafer
      const underOffset = -28 * heightScale;
      const s0 = project(-halfW - padX, underOffset, -halfD - padZ);
      const s1 = project(halfW + padX, underOffset, -halfD - padZ);
      const s2 = project(halfW + padX, underOffset, halfD + padZ);
      const s3 = project(-halfW - padX, underOffset, halfD + padZ);

      ctx.fillStyle = palette.shadowFill;
      ctx.beginPath();
      ctx.moveTo(s0.x, s0.y);
      ctx.lineTo(s1.x, s1.y);
      ctx.lineTo(s2.x, s2.y);
      ctx.lineTo(s3.x, s3.y);
      ctx.closePath();
      ctx.fill();

      const glowCenter = project(0, underOffset - 2, 0);
      const glowRx = Math.max(80, (s2.x - s3.x) * 0.48);
      const glowRy = Math.max(16, Math.abs(s2.y - s0.y) * 0.45);
      ctx.save();
      ctx.translate(glowCenter.x, glowCenter.y);
      ctx.scale(1, glowRy / glowRx);
      const rad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowRx);
      rad.addColorStop(0, palette.glowCenter);
      rad.addColorStop(0.6, palette.glowMid);
      rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(0, 0, glowRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Thin Levitating Titanium Wafer Deck (5px thin with glowing edge)
      const waferThick = 4.5 * heightScale;
      const wTop = [
        project(-halfW - padX, 0, -halfD - padZ),
        project(halfW + padX, 0, -halfD - padZ),
        project(halfW + padX, 0, halfD + padZ),
        project(-halfW - padX, 0, halfD + padZ),
      ];
      const wBot = [
        project(-halfW - padX, -waferThick, -halfD - padZ),
        project(halfW + padX, -waferThick, -halfD - padZ),
        project(halfW + padX, -waferThick, halfD + padZ),
        project(-halfW - padX, -waferThick, halfD + padZ),
      ];

      // Draw visible wafer thickness edges
      const drawWaferSide = (i1, i2, fill) => {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(wTop[i1].x, wTop[i1].y);
        ctx.lineTo(wTop[i2].x, wTop[i2].y);
        ctx.lineTo(wBot[i2].x, wBot[i2].y);
        ctx.lineTo(wBot[i1].x, wBot[i1].y);
        ctx.closePath();
        ctx.fill();
      };
      // Front edge always visible
      drawWaferSide(3, 2, palette.waferEdgeR);
      if (cam.yaw > 0.02) drawWaferSide(0, 3, palette.waferEdgeL);
      if (cam.yaw < -0.02) drawWaferSide(2, 1, palette.waferEdgeL);

      // Wafer top surface
      const wGrad = ctx.createLinearGradient(wTop[0].x, wTop[0].y, wTop[1].x, wTop[2].y);
      wGrad.addColorStop(0, palette.waferTop[0]);
      wGrad.addColorStop(0.5, palette.waferTop[1]);
      wGrad.addColorStop(1, palette.waferTop[2]);
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = palette.waferStroke;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(wTop[0].x, wTop[0].y);
      ctx.lineTo(wTop[1].x, wTop[1].y);
      ctx.lineTo(wTop[2].x, wTop[2].y);
      ctx.lineTo(wTop[3].x, wTop[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 3. Sort all contribution crystal towers back-to-front by rotated depth
      const sorted = cells.map((cell, idx) => {
        const wx = (cell.week + 0.5) * cellStep - halfW;
        const wz = (cell.day + 0.5) * cellStep - halfD;
        // Camera depth of cell center for painter's sort
        const z1 = wx * sinY + wz * cosY;
        return { cell, idx, wx, wz, zSort: z1 };
      });
      sorted.sort((a, b) => a.zSort - b.zSort);

      const newHitBoxes = [];
      const riseFactor = cam.rise;

      // 4. Render each 3D Crystal Prism
      for (let i = 0; i < sorted.length; i++) {
        const { cell, idx, wx, wz } = sorted[i];
        const isHov = cam.hoveredIdx === idx;
        const lvlStyle = palette.levels[cell.level] || palette.levels[0];

        // Subtle wave stagger by week during rise
        const weekWave = Math.max(0, Math.min(1, riseFactor * 1.35 - (cell.week / weekCount) * 0.35));
        const h =
          cell.level === 0
            ? 2 * heightScale
            : Math.max(2.5, (cell.h * heightScale + (isHov ? 7 : 0)) * weekWave);

        const b0 = project(wx - halfBar, 0, wz - halfBar); // back-left
        const b1 = project(wx + halfBar, 0, wz - halfBar); // back-right
        const b2 = project(wx + halfBar, 0, wz + halfBar); // front-right
        const b3 = project(wx - halfBar, 0, wz + halfBar); // front-left

        const t0 = project(wx - halfBar, h, wz - halfBar);
        const t1 = project(wx + halfBar, h, wz - halfBar);
        const t2 = project(wx + halfBar, h, wz + halfBar);
        const t3 = project(wx - halfBar, h, wz + halfBar);

        const drawQuad = (p0, p1, p2, p3, fill, stroke, lw = 0.6) => {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.fill();
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw;
            ctx.stroke();
          }
        };

        // Side faces (back-face culled by camera yaw)
        if (cell.level > 0 || h > 1.5) {
          // Front face (always visible for pitch > 0 & |yaw| < pi/2)
          drawQuad(b3, b2, t2, t3, lvlStyle.sideA, isHov ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.08)', 0.5);
          // Left face visible when yaw > 0
          if (cam.yaw > 0.015) {
            drawQuad(b0, b3, t3, t0, lvlStyle.sideB, 'rgba(255,255,255,0.06)', 0.5);
          }
          // Right face visible when yaw < 0
          if (cam.yaw < -0.015) {
            drawQuad(b2, b1, t1, t2, lvlStyle.sideB, 'rgba(255,255,255,0.06)', 0.5);
          }
        }

        // Top specular face
        drawQuad(
          t0,
          t1,
          t2,
          t3,
          isHov ? '#ffffff' : lvlStyle.top,
          isHov ? '#ffffff' : lvlStyle.rim,
          isHov ? 1.3 : 0.75
        );

        // Save hit-test quads (top + front) in draw order so reverse search hits front-most bar first
        newHitBoxes.push({
          idx,
          cal: cell.cal,
          topQuad: [t0, t1, t2, t3],
          frontQuad: [b3, b2, t2, t3],
        });
      }

      hitBoxesRef.current = newHitBoxes;

      // 5. Projected Month Labels along the front edge of the floating wafer
      ctx.font = `600 ${isCompact ? 9.5 : 11}px "JetBrains Mono", monospace`;
      ctx.fillStyle = palette.labelColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let m = 0; m < monthLabels.length; m++) {
        const ml = monthLabels[m];
        const mx = (ml.colIndex + 1) * cellStep - halfW;
        const pt = project(mx, -waferThick - 2, halfD + padZ + cellStep * 0.75);
        ctx.fillText(ml.label, pt.x, pt.y);
      }

      // Keep animating ONLY if camera or rise wave is still moving (0% CPU when settled!)
      if (
        Math.abs(cam.targetYaw - cam.yaw) > 0.0015 ||
        Math.abs(cam.targetPitch - cam.pitch) > 0.0015 ||
        Math.abs(targetRise - cam.rise) > 0.002
      ) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const scheduleDraw = () => {
      if (!rafId) rafId = requestAnimationFrame(drawFrame);
    };
    scheduleDrawRef.current = scheduleDraw;

    // Hit-test pointer against projected bars (front-to-back)
    const findHit = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const boxes = hitBoxesRef.current;
      for (let i = boxes.length - 1; i >= 0; i--) {
        const b = boxes[i];
        if (pointInQuad(px, py, b.topQuad) || pointInQuad(px, py, b.frontQuad)) {
          return b;
        }
      }
      return null;
    };

    // Interactive 3D drag (Mouse + Touch finger)
    let startX = 0;
    let startY = 0;
    let movedDist = 0;

    const onPointerDown = (e) => {
      camRef.current.dragging = true;
      camRef.current.lastX = e.clientX;
      camRef.current.lastY = e.clientY;
      startX = e.clientX;
      startY = e.clientY;
      movedDist = 0;
      canvas.classList.add('is-dragging');
      canvas.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e) => {
      const cam = camRef.current;
      if (cam.dragging) {
        const dx = e.clientX - cam.lastX;
        const dy = e.clientY - cam.lastY;
        movedDist += Math.hypot(dx, dy);
        cam.lastX = e.clientX;
        cam.lastY = e.clientY;

        cam.targetYaw = Math.max(-0.82, Math.min(0.82, cam.targetYaw + dx * 0.0065));
        cam.targetPitch = Math.max(0.22, Math.min(1.18, cam.targetPitch + dy * 0.0055));

        const awayFromDefault =
          Math.abs(cam.targetYaw - DEFAULT_YAW) > 0.05 ||
          Math.abs(cam.targetPitch - DEFAULT_PITCH) > 0.05;
        setIsRotated(awayFromDefault);

        if (cam.hoveredIdx !== -1) {
          cam.hoveredIdx = -1;
          onHoverCell?.(null);
        }
        scheduleDraw();
        return;
      }

      // Desktop hover inspection
      if (e.pointerType === 'mouse') {
        const hit = findHit(e.clientX, e.clientY);
        const nextIdx = hit ? hit.idx : -1;
        if (nextIdx !== cam.hoveredIdx) {
          cam.hoveredIdx = nextIdx;
          scheduleDraw();
        }
        if (hit) {
          onHoverCell?.(hit.cal, { x: e.clientX, y: e.clientY });
        } else {
          onHoverCell?.(null);
        }
      }
    };

    const onPointerUp = (e) => {
      const cam = camRef.current;
      if (!cam.dragging) return;
      cam.dragging = false;
      canvas.classList.remove('is-dragging');
      canvas.releasePointerCapture?.(e.pointerId);

      // Tap-to-inspect on touch devices (if finger didn't drag)
      if (movedDist < 8 && Math.hypot(e.clientX - startX, e.clientY - startY) < 8) {
        const hit = findHit(e.clientX, e.clientY);
        cam.hoveredIdx = hit ? hit.idx : -1;
        scheduleDraw();
        if (hit) {
          onHoverCell?.(hit.cal, { x: e.clientX, y: e.clientY });
        } else {
          onHoverCell?.(null);
        }
      }
    };

    const onPointerLeave = () => {
      const cam = camRef.current;
      cam.dragging = false;
      canvas.classList.remove('is-dragging');
      if (cam.hoveredIdx !== -1) {
        cam.hoveredIdx = -1;
        scheduleDraw();
      }
      onHoverCell?.(null);
    };

    const onDoubleClick = () => {
      handleResetView();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('dblclick', onDoubleClick);

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('dblclick', onDoubleClick);
    };
  }, [cells, weekCount, monthLabels, isDark, isSunk, onHoverCell, handleResetView]);

  return (
    <div ref={wrapRef} className="gh-crystal-stage">
      <canvas
        ref={canvasRef}
        className="gh-crystal-canvas"
        role="img"
        aria-label="Interactive 3D Floating Crystal Island GitHub contribution graph. Drag to rotate or tilt."
      />
      <div className="gh-crystal-controls">
        <span className="gh-crystal-hint">Drag to rotate 3D</span>
        {isRotated && (
          <button
            type="button"
            className="gh-crystal-reset-btn"
            onClick={handleResetView}
            aria-label="Reset 3D camera to horizontal view"
          >
            <RotateCcw size={11} aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
}
