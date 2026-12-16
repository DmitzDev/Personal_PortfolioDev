import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import { ThemeToggle } from '../shared/ThemeToggle';
import { personalInfo } from '../../data/personalInfo';
import { MobileBottomNav } from './MobileBottomNav';
import ceoMitchNoBg from '../../assets/Mitch-NoBG.webp';
import './Navbar.css';

const navLinks = [
  { id: 'hero', label: 'Home' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Tech' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'experience', label: 'Experience' },
  { id: 'services', label: 'Services' },
  { id: 'contact', label: 'Contact' },
];

const FULL_NAME = 'Mitchelle Salazar';
const MORPHED_NAME = 'MitchDev';
const COMMON_ROOT = 'Mitch';

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMorphed, setIsMorphed] = useState(false);
  const [typedText, setTypedText] = useState(FULL_NAME);
  const [isTyping, setIsTyping] = useState(false);
  const avatarRef = useRef(null);
  const navListRef = useRef(null);
  const navLinkRefs = useRef(new Map());
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });
  const sectionIds = navLinks.map(link => link.id);
  const [activeSection, setActiveSection] = useScrollSpy(sectionIds, 110);

  const updateIndicator = useCallback(() => {
    const listEl = navListRef.current;
    const activeEl = navLinkRefs.current.get(activeSection);
    if (!listEl || !activeEl) {
      setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const listRect = listEl.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();
    const nextLeft = Math.round(activeRect.left - listRect.left);
    const nextWidth = Math.round(activeRect.width);
    setIndicator((prev) =>
      prev.left === nextLeft && prev.width === nextWidth && prev.visible
        ? prev
        : { left: nextLeft, width: nextWidth, visible: true }
    );
  }, [activeSection]);

  useLayoutEffect(() => {
    updateIndicator();
    const listEl = navListRef.current;
    if (!listEl || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(updateIndicator);
    ro.observe(listEl);
    return () => ro.disconnect();
  }, [updateIndicator]);

  // Smooth typewriter eraser & typing engine
  // Erases character-by-character down to "Mitch", pauses briefly, then types forward to target
  useEffect(() => {
    const target = isMorphed ? MORPHED_NAME : FULL_NAME;
    let timer = null;

    const step = () => {
      let delay = 55;

      setTypedText((current) => {
        if (current === target) {
          setIsTyping(false);
          return current;
        }

        setIsTyping(true);

        // Need to erase down to COMMON_ROOT:
        // Erase 1 character if target doesn't start with current and current is longer than COMMON_ROOT
        if (!target.startsWith(current) && current.length > COMMON_ROOT.length) {
          const next = current.slice(0, -1);
          // When it reaches "Mitch", pause briefly before typing forward
          if (next === COMMON_ROOT) {
            delay = 140;
          } else {
            delay = 50; // smooth deliberate backspace
          }
          return next;
        }

        // When at COMMON_ROOT or current matches start of target, type forward
        if (target.startsWith(current) && current.length < target.length) {
          delay = 72; // deliberate, readable typing keystroke
          return target.slice(0, current.length + 1);
        }

        // Fallback: delete if mismatched
        if (!target.startsWith(current)) {
          delay = 50;
          return current.slice(0, -1);
        }

        return current;
      });

      timer = setTimeout(step, delay);
    };

    // Initial micro-pause before starting typewriter
    timer = setTimeout(step, 80);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [isMorphed]);

  useEffect(() => {
    let rafId = null;

    const updateScrollState = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 25);

      const portraitEl = document.getElementById('hero-portrait-img') ||
        document.getElementById('hero-portrait-stage') ||
        document.querySelector('.hero-portrait-stage');
      let shouldMorph = false;

      if (portraitEl) {
        const rect = portraitEl.getBoundingClientRect();
        // Morph once the bottom of the portrait scrolls off past the top navigation bar (~75px)
        shouldMorph = rect.bottom <= 75;
      } else {
        shouldMorph = scrollY > 400;
      }

      setIsMorphed(shouldMorph);
    };

    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScrollState);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    updateScrollState();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollTo = (id) => {
    if (id === 'hero') {
      setActiveSection('hero');
      if (window.lenis) {
        window.lenis.scrollTo(0, { duration: 1.1 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const element = document.getElementById(id);
    if (element) {
      setActiveSection(id);
      const navOffset = window.innerWidth <= 768 ? 64 : 76;
      const targetTop = element.getBoundingClientRect().top + window.scrollY - navOffset;

      if (window.lenis) {
        window.lenis.scrollTo(targetTop, { duration: 1.1 });
      } else {
        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        });
      }
    }
  };

  return (
    <>
      <header className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
        <div className="navbar-dock">
          <a
            href="#hero"
            className={`capsule-brand-pill ${isMorphed ? 'is-morphed' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              scrollTo('hero');
            }}
            aria-label={isMorphed ? 'MitchDev - Return to Top' : 'Mitchelle Salazar - AI-Native Developer'}
          >
            {/* Brand Mark on Left Side: MD Logo in Hero -> Portrait Photo on Scroll */}
            <div className={`brand-pill-avatar-wrap ${isMorphed ? 'is-active' : ''}`} ref={avatarRef}>
              <div className="brand-pill-avatar-inner">
                {personalInfo.logoImage && (
                  <img
                    src={personalInfo.logoImage}
                    alt="MD Logo"
                    className="brand-pill-logo-img"
                    width="28"
                    height="28"
                    loading="eager"
                    aria-hidden={isMorphed}
                  />
                )}
                <img
                  src={ceoMitchNoBg}
                  alt="Mitchelle Salazar"
                  className="brand-pill-avatar-img"
                  width="28"
                  height="28"
                  loading="eager"
                  aria-hidden={!isMorphed}
                />
                <span className="brand-pill-avatar-gleam" aria-hidden="true" />
              </div>
            </div>

            {/* Dynamic Typewriter Name */}
            <div className="brand-pill-text-wrap">
              <div className="brand-pill-type-container">
                {typedText.startsWith('Mitch') && (isMorphed || typedText.startsWith('MitchD')) ? (
                  <>
                    <span className="brand-pill-name-mitch">Mitch</span>
                    <span className="brand-pill-name-dev">{typedText.slice(5)}</span>
                  </>
                ) : (
                  <span className="brand-pill-name">{typedText}</span>
                )}
                <span className={`brand-pill-cursor ${isTyping ? 'typing' : ''}`} aria-hidden="true">|</span>
              </div>
            </div>
          </a>

          <span className="nav-dock-divider" aria-hidden="true" />

          {/* Desktop Nav */}
          <nav className="desktop-nav" aria-label="Primary navigation">
            <ul className="nav-links" ref={navListRef}>
              <span
                className="nav-active-pill"
                aria-hidden="true"
                style={{
                  transform: `translate3d(${indicator.left}px, 0, 0)`,
                  width: `${indicator.width}px`,
                  opacity: indicator.visible ? 1 : 0,
                }}
              />
              {navLinks.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    ref={(el) => {
                      if (el) navLinkRefs.current.set(link.id, el);
                      else navLinkRefs.current.delete(link.id);
                    }}
                    className={`nav-link ${activeSection === link.id ? 'active' : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo(link.id);
                    }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <span className="nav-dock-divider" aria-hidden="true" />

            <div className="nav-actions">
              <ThemeToggle />
              <a
                href={personalInfo.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-resume"
              >
                <span>Resume</span>
                <ArrowUpRight size={13} className="btn-resume-arrow" aria-hidden="true" />
              </a>
            </div>
          </nav>

          {/* Mobile Top Header Actions */}
          <div className="mobile-nav-toggle">
            <ThemeToggle />
            <a
              href={personalInfo.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-resume mobile-btn"
            >
              <span>Resume</span>
              <ArrowUpRight size={12} className="btn-resume-arrow" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav activeSection={activeSection} scrollTo={scrollTo} />
    </>
  );
}
