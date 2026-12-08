import React, { useState } from 'react';
import { tech3DConfig } from '../shared/tech3DData';
import antigravitySvg from '../../assets/antigravity.svg';
import archLinuxSvg from '../../assets/archlinux.svg';
import './TechMechanicalKeypad.css';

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
 * Option 2: 3D Tactile Mechanical Keypad (Teenage Engineering / Industrial Hardware).
 * Sculpted 3D extruded keycaps inside a machined aluminum bezel with real key-travel
 * press physics and brand-color underglow LEDs. 0% idle CPU on desktop and mobile.
 */
export function TechMechanicalKeypad({ items, activeName, onHoverItem, onSelectItem, isMobile = false }) {
  const [pressedName, setPressedName] = useState(null);
  const isCompactCount = items.length <= 6;

  return (
    <div className={`tech-kbd-wrap ${isMobile ? 'is-mobile' : ''}`}>
      <div className="tech-kbd-perspective">
        <div className="tech-kbd-chassis">
          {/* Subtle top hardware strip */}
          <div className="tech-kbd-topbar" aria-hidden="true">
            <span className="tech-kbd-screw" />
            <span className="tech-kbd-engraving">
              MITCHDEV // STACK-{String(items.length).padStart(2, '0')}
            </span>
            <span className="tech-kbd-led-cluster">
              <span className="tech-kbd-status-led" />
              <span className="tech-kbd-screw" />
            </span>
          </div>

          {/* Recessed switch-plate well */}
          <div
            className={`tech-kbd-plate ${isCompactCount ? 'is-compact-count' : ''}`}
            role="list"
            aria-label="Interactive mechanical tech keypad"
          >
            {items.map((skill) => {
              const isActive = activeName === skill.name;
              const isPressed = pressedName === skill.name;
              const brandColor = getBrandColor(skill.icon);

              return (
                <div key={skill.name} role="listitem" className="tech-kbd-socket">
                  <button
                    type="button"
                    className={`tech-kbd-key ${isActive ? 'is-active' : ''} ${isPressed ? 'is-pressed' : ''}`}
                    style={{ '--key-color': brandColor }}
                    aria-label={`Inspect ${skill.name}`}
                    aria-pressed={isActive}
                    onMouseEnter={!isMobile ? () => onHoverItem?.(skill.name) : undefined}
                    onFocus={() => onHoverItem?.(skill.name)}
                    onPointerDown={() => setPressedName(skill.name)}
                    onPointerUp={() => setPressedName(null)}
                    onPointerLeave={() => setPressedName(null)}
                    onClick={() => onSelectItem?.(skill.name)}
                  >
                    <span className="tech-kbd-cap">
                      <img
                        src={getIconSrc(skill.icon)}
                        alt={skill.name}
                        width={isMobile ? '22' : '24'}
                        height={isMobile ? '22' : '24'}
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
                    <span className="tech-kbd-underglow" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Bottom machined edge screws */}
          <div className="tech-kbd-bottombar" aria-hidden="true">
            <span className="tech-kbd-screw" />
            <span className="tech-kbd-screw" />
          </div>
        </div>
      </div>

      <p className="tech-kbd-hint" aria-hidden="true">
        {isMobile ? 'Tap any key to inspect' : 'Hover or press any key to inspect'}
      </p>
    </div>
  );
}
