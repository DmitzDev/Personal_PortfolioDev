import React, { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { skills, skillCategories } from '../../data/skills';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import { TechSystemDiagram } from './TechSystemDiagram';
import './Skills.css';

const COMPACT_ORBIT_QUERY = '(max-width: 1023px), (hover: none), (pointer: coarse)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const GitHubTelemetry = lazy(() =>
  import('../GitHubTelemetry/GitHubTelemetry').then(m => ({ default: m.GitHubTelemetry }))
);

const CATEGORY_LABELS = {
  'Frontend Architecture': 'UI Layer',
  'Backend & APIs': 'API & Logic',
  'Databases & Cloud': 'Data & Cloud',
  'Tooling & Workflow': 'Workflow',
  'AI Tools': 'AI Tools',
};

const SHORT_NAMES = {
  'JavaScript (ES6+)': 'JavaScript',
  'HTML5 / Semantic': 'HTML5',
  'CSS3 / Modern Styling': 'CSS3',
  'Git & GitHub': 'GitHub',
};

const ORDERED_CATEGORIES = skillCategories.filter((cat) => cat !== 'All');

const getShortName = (name) => SHORT_NAMES[name] || name;

export function Skills() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [hoveredSkillName, setHoveredSkillName] = useState(null);
  const [pinnedSkillName, setPinnedSkillName] = useState(null);
  const tabsTrackRef = useRef(null);
  const tabButtonRefs = useRef({});
  const [tabSlider, setTabSlider] = useState({ x: 0, y: 0, width: 0, height: 0, ready: false });

  const updateTabSlider = useCallback(() => {
    const track = tabsTrackRef.current;
    const activeBtn = tabButtonRefs.current[activeCategory];
    if (!track || !activeBtn) return;

    const trackRect = track.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    setTabSlider({
      x: btnRect.left - trackRect.left + track.scrollLeft,
      y: btnRect.top - trackRect.top + track.scrollTop,
      width: btnRect.width,
      height: btnRect.height,
      ready: true,
    });
  }, [activeCategory]);

  useEffect(() => {
    updateTabSlider();
    const raf = requestAnimationFrame(updateTabSlider);
    const onResize = () => updateTabSlider();
    window.addEventListener('resize', onResize, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateTabSlider).catch(() => {});
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [updateTabSlider]);

  const [isCompactOrbit, setIsCompactOrbit] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(COMPACT_ORBIT_QUERY).matches : false
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(REDUCED_MOTION_QUERY).matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mqCompact = window.matchMedia(COMPACT_ORBIT_QUERY);
    const mqMotion = window.matchMedia(REDUCED_MOTION_QUERY);
    const onCompact = (e) => setIsCompactOrbit(e.matches);
    const onMotion = (e) => setPrefersReducedMotion(e.matches);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPinnedSkillName(null);
        setHoveredSkillName(null);
      }
    };
    mqCompact.addEventListener('change', onCompact);
    mqMotion.addEventListener('change', onMotion);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      mqCompact.removeEventListener('change', onCompact);
      mqMotion.removeEventListener('change', onMotion);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const filteredSkills =
    activeCategory === 'All'
      ? skills
      : skills.filter((skill) => skill.category === activeCategory);

  const activeName = hoveredSkillName || pinnedSkillName;
  const focusedSkill = activeName
    ? filteredSkills.find((s) => s.name === activeName) || null
    : null;

  const getCategoryCount = (category) =>
    category === 'All'
      ? skills.length
      : skills.filter((s) => s.category === category).length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setHoveredSkillName(null);
    setPinnedSkillName(null);

    const btn = tabButtonRefs.current[category];
    if (btn && typeof btn.scrollIntoView === 'function' && window.innerWidth <= 900) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleHoverSkill = (name) => {
    setHoveredSkillName(name);
  };

  const handleSelectSkill = (name) => {
    if (!name) return;
    setPinnedSkillName((prev) => {
      const next = prev === name ? null : name;
      if (next === null) setHoveredSkillName(null);
      return next;
    });
  };

  const handleClearSelection = () => {
    setPinnedSkillName(null);
    setHoveredSkillName(null);
  };

  return (
    <section id="skills" className="section skills-section" aria-labelledby="skills-heading">
      <div className="container">
        <header className="section-header">
          <h2 id="skills-heading" className="section-title">
            Tech Stack
          </h2>
          <p className="section-subtitle">
            Focused on modern front-end development, responsive component architecture, and high-performance cloud databases.
          </p>
        </header>

        {/* Segmented Category Filter Bar with GPU-Sliding Active Pill */}
        <div className="skills-tabs-bar">
          <div
            ref={tabsTrackRef}
            className="skills-tabs-track"
            role="tablist"
            aria-label="Filter technologies by category"
          >
            <span
              className={`skills-tab-slider ${tabSlider.ready ? 'is-ready' : ''}`}
              aria-hidden="true"
              style={{
                width: `${tabSlider.width}px`,
                height: `${tabSlider.height}px`,
                transform: `translate3d(${tabSlider.x}px, ${tabSlider.y}px, 0)`,
              }}
            />
            {skillCategories.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  ref={(el) => {
                    if (el) tabButtonRefs.current[category] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`skill-tab-link ${isActive ? 'active' : ''}`}
                  onClick={() => handleCategoryChange(category)}
                >
                  <span className="skill-tab-label">{category}</span>
                  <span className="skill-tab-count">{getCategoryCount(category)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* All: Centered Connected System Diagram | Filtered: Clean Tech Stack Tiles */}
        {!prefersReducedMotion && activeCategory === 'All' ? (
          <div className="skills-canvas has-desktop-3d" role="tabpanel">
            <TechSystemDiagram
              key={`all-${isCompactOrbit ? 'm' : 'd'}`}
              items={filteredSkills}
              activeName={focusedSkill?.name || null}
              pinnedName={pinnedSkillName}
              showConnections
              onHoverItem={handleHoverSkill}
              onSelectItem={handleSelectSkill}
              onClearSelection={handleClearSelection}
              isMobile={isCompactOrbit}
            />
          </div>
        ) : activeCategory !== 'All' ? (
          /* Clean Tech Stack Tiles Only for Filtered Categories */
          <div key={activeCategory} className="skills-deck-wrap" role="tabpanel">
            <div className="skills-deck-dock" role="list" aria-label={`${activeCategory} technologies`}>
              {filteredSkills.map((skill, idx) => (
                <div
                  key={skill.name}
                  role="listitem"
                  className="skills-deck-key"
                  style={{ '--deck-delay': `${idx * 42}ms` }}
                >
                  <Tech3DIcon iconKey={skill.icon} size={isCompactOrbit ? 44 : 52} />
                  <span className="skills-deck-key-name">{getShortName(skill.name)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Reduced-motion lightweight 2D All view */
          <div className="skills-canvas">
            <div className="skills-columns-grid">
              {ORDERED_CATEGORIES.map((category) => {
                const groupSkills = skills.filter((s) => s.category === category);
                const label = CATEGORY_LABELS[category] || category;

                return (
                  <div key={category} className="skills-column">
                    <div className="skills-col-head">
                      <h3 className="skills-col-title">{label}</h3>
                      <span className="skills-col-count">{groupSkills.length}</span>
                    </div>

                    <div className="skills-col-list" role="list">
                      {groupSkills.map((skill) => (
                        <div key={skill.name} role="listitem" className="skill-row-item">
                          <span className="skill-row-icon">
                            <Tech3DIcon iconKey={skill.icon} size={30} />
                          </span>
                          <span className="skill-row-name">{skill.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* GitHub Telemetry Bento Grid Showcase */}
        <AnimateOnScroll animation="fade-up" delay={100}>
          <Suspense fallback={<div className="p-8 text-center text-sm font-mono text-slate-500">Loading Telemetry...</div>}><GitHubTelemetry username="DmitzDev" /></Suspense>
        </AnimateOnScroll>
      </div>
    </section>
  );
}
