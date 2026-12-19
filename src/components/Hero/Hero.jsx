import React, { useEffect, useRef, useState } from 'react';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import ceoMitchNoBg from '../../assets/Mitch-NoBG.webp';
import ceoMitchBlink from '../../assets/Mitch-BlinkOverlay.webp';
import './Hero.css';

const FIRST_NAME_LETTERS = 'MITCHELLE'.split('');
const LAST_NAME_LETTERS = 'SALAZAR'.split('');

const coreTechIcons = [
  { name: 'React', icon: '/icons/react.svg' },
  { name: 'JavaScript', icon: '/icons/javascript.svg' },
  { name: 'TypeScript', icon: '/icons/typescript.svg' },
  { name: 'Vite', icon: '/icons/vitejs.svg' },
  { name: 'Tailwind CSS', icon: '/icons/tailwindcss.svg' },
  { name: 'Node.js', icon: '/icons/nodejs.svg' },
  { name: 'Firebase', icon: '/icons/firebase.svg' },
  { name: 'Git', icon: '/icons/git.svg' },
];

export function Hero() {
  const [isHeroReentered, setIsHeroReentered] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHeroVisible, setIsHeroVisible] = useState(true);
  const wasScrolledPastRef = useRef(false);
  const isHeroVisibleRef = useRef(true);
  const stageRectRef = useRef(null);
  const tiltRafRef = useRef(null);
  const pendingTiltRef = useRef(null);

  // Zero-CPU IntersectionObserver re-entry & visibility detection
  useEffect(() => {
    const portraitEl = document.getElementById('hero-portrait-stage');
    if (!portraitEl || typeof IntersectionObserver === 'undefined') return undefined;

    let reenterTimer = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isHeroVisibleRef.current = entry.isIntersecting;
        setIsHeroVisible(entry.isIntersecting);
        if (!entry.isIntersecting) {
          wasScrolledPastRef.current = true;
        } else if (wasScrolledPastRef.current && entry.intersectionRatio >= 0.25) {
          wasScrolledPastRef.current = false;
          setIsHeroReentered(true);
          if (reenterTimer) clearTimeout(reenterTimer);
          reenterTimer = setTimeout(() => setIsHeroReentered(false), 900);
        }
      },
      { threshold: [0, 0.25] }
    );

    observer.observe(portraitEl);
    return () => {
      observer.disconnect();
      if (reenterTimer) clearTimeout(reenterTimer);
      if (tiltRafRef.current) cancelAnimationFrame(tiltRafRef.current);
    };
  }, []);

  // Natural human eye-blink scheduler (200ms biomechanics, randomized 3.4-6.2s cadence, occasional double-blink)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    let nextTimer = null;
    let openTimer = null;
    let secondBlinkTimer = null;
    let cancelled = false;

    const triggerBlink = (allowDouble) => {
      if (cancelled) return;
      if (!isHeroVisibleRef.current || document.hidden) {
        scheduleNext(2200);
        return;
      }

      setIsBlinking(true);
      openTimer = setTimeout(() => {
        if (cancelled) return;
        setIsBlinking(false);

        if (allowDouble && Math.random() < 0.18) {
          secondBlinkTimer = setTimeout(() => triggerBlink(false), 230);
        } else {
          scheduleNext(3400 + Math.random() * 2800);
        }
      }, 105);
    };

    const scheduleNext = (delayMs) => {
      if (cancelled) return;
      nextTimer = setTimeout(() => triggerBlink(true), delayMs);
    };

    // Subtle first blink shortly after arrival so the living portrait reveals itself naturally
    scheduleNext(1900);

    return () => {
      cancelled = true;
      if (nextTimer) clearTimeout(nextTimer);
      if (openTimer) clearTimeout(openTimer);
      if (secondBlinkTimer) clearTimeout(secondBlinkTimer);
    };
  }, []);

  const scrollTo = (id) => {
    const element = document.getElementById(id);
    if (element) {
      const navOffset = window.innerWidth <= 768 ? 64 : 76;
      const targetTop = element.getBoundingClientRect().top + window.scrollY - navOffset;
      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });
    }
  };

  const handleStageMouseEnter = (e) => {
    if (window.innerWidth <= 1024) return;
    stageRectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const handleStageMouseMove = (e) => {
    if (window.innerWidth <= 1024) return;
    const stage = e.currentTarget;
    const rect = stageRectRef.current || stage.getBoundingClientRect();
    stageRectRef.current = rect;
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    pendingTiltRef.current = { stage, x, y };

    if (!tiltRafRef.current) {
      tiltRafRef.current = requestAnimationFrame(() => {
        tiltRafRef.current = null;
        const p = pendingTiltRef.current;
        if (!p) return;
        p.stage.style.setProperty('--hero-tilt-x', `${(p.x * 10).toFixed(2)}deg`);
        p.stage.style.setProperty('--hero-tilt-y', `${(-p.y * 8).toFixed(2)}deg`);
        p.stage.style.setProperty('--hero-shift-x', `${(-p.x * 6).toFixed(2)}px`);
      });
    }
  };

  const handleStageMouseLeave = (e) => {
    stageRectRef.current = null;
    pendingTiltRef.current = null;
    e.currentTarget.style.setProperty('--hero-tilt-x', '0deg');
    e.currentTarget.style.setProperty('--hero-tilt-y', '0deg');
    e.currentTarget.style.setProperty('--hero-shift-x', '0px');
  };

  return (
    <section id="hero" className={`hero-section editorial-hero ${!isHeroVisible ? 'is-offscreen' : ''}`}>
      {/* Cinematic Ambient Atmosphere (Studio Streaks + Center Fog Glow) */}
      <div className="hero-atmosphere-backdrop" aria-hidden="true"></div>

      {/* Main Center Stage: Monumental Name Layered Underneath Portrait */}
      <div
        className="hero-center-stage"
        onMouseEnter={handleStageMouseEnter}
        onMouseMove={handleStageMouseMove}
        onMouseLeave={handleStageMouseLeave}
      >
        {/* Giant Name Typography Layer */}
        <h1 className="hero-monumental-name" aria-label="Mitchelle Salazar">
          <span className="name-word name-first">
            {FIRST_NAME_LETTERS.map((char, i) => (
              <span
                key={`first-${i}`}
                className="char-3d"
                style={{ '--char-i': i }}
              >
                {char}
              </span>
            ))}
          </span>

          <span className="hero-name-arch-badge" aria-hidden="true" title="Arch Linux">
            <svg
              viewBox="0 0 128 128"
              className="hero-name-arch-svg"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                d="M61.113 4.886C55.82 17.788 52.629 26.23 46.738 38.749c3.613 3.805 8.047 8.242 15.246 13.25-7.742-3.168-13.02-6.347-16.969-9.648-7.539 15.644-19.351 37.933-43.324 80.77 18.844-10.817 33.45-17.485 47.059-20.032a33.989 33.989 0 0 1-.895-8.023l.024-.602c.296-12.004 6.578-21.238 14.015-20.61 7.438.626 13.223 10.872 12.922 22.876-.055 2.261-.312 4.433-.762 6.449 13.465 2.621 27.914 9.273 46.5 19.941-3.664-6.707-6.933-12.757-10.058-18.52-4.922-3.792-10.055-8.726-20.524-14.073 7.196 1.863 12.348 4.007 16.364 6.406C74.578 38.12 72.004 30.308 61.113 4.886Zm0 0"
              />
              <path d="M121.14 112.57v-3.243h-1.215v-.433h2.93v.433h-1.223v3.243h-.492M123.363 112.57v-3.676h.734l.875 2.601c.082.243.14.426.176.543.043-.132.11-.328.2-.586l.882-2.558h.66v3.676h-.472v-3.079l-1.075 3.079h-.441l-1.066-3.13v3.13h-.473" />
            </svg>
          </span>

          {/* Column 2: SALAZAR */}
          <span className="name-word name-last">
            {LAST_NAME_LETTERS.map((char, i) => (
              <span
                key={`last-${i}`}
                className="char-3d"
                style={{ '--char-i': i }}
              >
                {char}
              </span>
            ))}
          </span>
        </h1>

        {/* Portrait in Foreground Layer Overlapping the Name */}
        <div
          id="hero-portrait-stage"
          className={`hero-portrait-stage ${isHeroReentered ? 'is-reentered' : ''} ${!isHeroVisible ? 'is-offscreen' : ''}`}
        >
          <div className="portrait-backlight" aria-hidden="true"></div>
          <div className="portrait-figure">
            <img
              id="hero-portrait-img"
              src={ceoMitchNoBg}
              alt="Mitchelle Salazar"
              className="portrait-img"
              loading="eager"
              fetchPriority="high"
              width="500"
              height="500"
            />
            <img
              src={ceoMitchBlink}
              alt=""
              aria-hidden="true"
              className={`portrait-blink-overlay ${isBlinking ? 'is-blinking' : ''}`}
              loading="eager"
              decoding="async"
              width="500"
              height="500"
            />
          </div>
        </div>
      </div>

      {/* Bottom Bar: User Specified Content in Left Corner */}
      <div className="hero-bottom-bar">
        {/* Left Corner: Role, Bio & CTAs */}
        <AnimateOnScroll animation="fade-up" delay={80} className="hero-bottom-left-corner">
          <p className="hero-corner-role">
            AI-Native Full-Stack Developer
          </p>

          <p className="hero-corner-desc">
            I architect and ship production web and mobile applications using modern full-stack engineering and AI-native workflows. Based in the Philippines.
          </p>

          <div className="hero-corner-actions">
            <a
              href="#contact"
              className="btn-primary hero-btn-corner"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('contact');
              }}
            >
              <span>Get in touch</span>
            </a>
            <a
              href="#projects"
              className="hero-link-work"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('projects');
              }}
            >
              <span>Projects</span>
            </a>
          </div>
        </AnimateOnScroll>

        {/* Right Corner: OS & Core Stack */}
        <AnimateOnScroll animation="fade-up" delay={120} className="hero-bottom-right-corner">
          {/* OS Section */}
          <div className="hero-corner-group">
            <span className="hero-corner-stack-label">OS</span>
            <div className="hero-corner-os-item" title="Arch Linux" aria-label="Arch Linux">
              <Tech3DIcon iconKey="archlinux" size={20} showGlow={false} />
              <span className="hero-corner-os-name">Arch Linux</span>
            </div>
          </div>

          {/* Core Technologies Section */}
          <div className="hero-corner-group hero-tech-group">
            <span className="hero-corner-stack-label">Core Technologies</span>
            <div className="hero-corner-tech-cluster" role="list" aria-label="Core technologies">
              {coreTechIcons.map((tech, idx) => (
                <div
                  key={tech.name}
                  className="hero-corner-tech-item"
                  style={{ '--tech-i': idx }}
                  role="listitem"
                  title={tech.name}
                  aria-label={tech.name}
                >
                  <span className="hero-tech-motion-wrap">
                    <Tech3DIcon iconKey={tech.name} size={30} />
                    <span className="hero-tech-glint" aria-hidden="true" />
                  </span>
                  <span className="hero-tech-label" aria-hidden="true">
                    {tech.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </AnimateOnScroll>
      </div>
    </section>
  );
}
