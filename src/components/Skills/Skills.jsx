import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { skills, skillCategories } from '../../data/skills';
import { tech3DConfig } from '../shared/tech3DData';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import { TechOrbit3D } from './TechOrbit3D';
import './Skills.css';

const COMPACT_ORBIT_QUERY = '(max-width: 1023px), (hover: none), (pointer: coarse)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const GitHubTelemetry = lazy(() =>
  import('../GitHubTelemetry/GitHubTelemetry').then(m => ({ default: m.GitHubTelemetry }))
);

const CATEGORY_LABELS = {
  'Frontend Architecture': 'Frontend',
  'Backend & APIs': 'Backend',
  'Databases & Cloud': 'Data & Cloud',
  'Tooling & Workflow': 'Workflow & AI',
};

const ORDERED_CATEGORIES = skillCategories.filter((cat) => cat !== 'All');

const getBrandColor = (iconKey) => {
  const clean = String(iconKey || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return tech3DConfig[clean]?.color || 'var(--text-primary)';
};

export function Skills() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [hoveredSkillName, setHoveredSkillName] = useState(null);
  const [selectedSkillName, setSelectedSkillName] = useState(skills[0]?.name || '');
  const tapTimerRef = useRef(null);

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
    mqCompact.addEventListener('change', onCompact);
    mqMotion.addEventListener('change', onMotion);
    return () => {
      mqCompact.removeEventListener('change', onCompact);
      mqMotion.removeEventListener('change', onMotion);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const filteredSkills =
    activeCategory === 'All'
      ? skills
      : skills.filter((skill) => skill.category === activeCategory);

  const focusedIndex = Math.max(
    0,
    filteredSkills.findIndex((s) => s.name === (hoveredSkillName || selectedSkillName))
  );
  const focusedSkill = filteredSkills[focusedIndex] || null;
  const focusedBrandColor = focusedSkill ? getBrandColor(focusedSkill.icon) : 'var(--text-primary)';

  const handleStepSkill = (dir) => {
    if (filteredSkills.length <= 1) return;
    const nextIdx = (focusedIndex + dir + filteredSkills.length) % filteredSkills.length;
    const nextSkill = filteredSkills[nextIdx];
    if (!nextSkill) return;
    setSelectedSkillName(nextSkill.name);
    setHoveredSkillName(nextSkill.name);
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      setHoveredSkillName(null);
    }, 2000);
  };

  const getCategoryCount = (category) =>
    category === 'All'
      ? skills.length
      : skills.filter((s) => s.category === category).length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setHoveredSkillName(null);
    const nextList =
      category === 'All'
        ? skills
        : skills.filter((skill) => skill.category === category);
    if (nextList[0]) setSelectedSkillName(nextList[0].name);
  };

  const handleFocusSkill = (name) => {
    setHoveredSkillName(name);
    if (name) setSelectedSkillName(name);
  };

  const handleSelectSkill = (name) => {
    if (!name) return;
    setSelectedSkillName(name);
    if (isCompactOrbit) {
      setHoveredSkillName(name);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      tapTimerRef.current = setTimeout(() => {
        setHoveredSkillName(null);
      }, 2200);
    }
  };

  return (
    <section id="skills" className="section skills-section" aria-labelledby="skills-heading">
      <div className="container">
        <header className="section-header">
          <h2 id="skills-heading" className="section-title">
            Core Engineering Capabilities
          </h2>
          <p className="section-subtitle">
            Focused on modern front-end development, responsive component architecture, and high-performance cloud databases.
          </p>
        </header>

        {/* Minimalist Underline Tab Bar */}
        <div
          className="skills-tabs-bar"
          role="tablist"
          aria-label="Filter technologies by category"
        >
          {skillCategories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`skill-tab-link ${isActive ? 'active' : ''}`}
                onClick={() => handleCategoryChange(category)}
              >
                <span>{category}</span>
                <sup className="skill-tab-sup">{getCategoryCount(category)}</sup>
              </button>
            );
          })}
        </div>

        {/* 3D Galaxy Orbit + Minimal Spotlight (Desktop & Mobile-Optimized; 2D fallback only if Reduce Motion is on) */}
        {!prefersReducedMotion ? (
          <div className="skills-canvas has-desktop-3d" role="tabpanel">
            <TechOrbit3D
              key={`${activeCategory}-${isCompactOrbit ? 'm' : 'd'}`}
              items={filteredSkills}
              activeName={hoveredSkillName}
              onHoverItem={handleFocusSkill}
              onSelectItem={handleSelectSkill}
              isMobile={isCompactOrbit}
            />

            {focusedSkill && (
              <div
                key={focusedSkill.name}
                className="skills-minimal-focus"
                style={{ '--brand-color': focusedBrandColor }}
                aria-live="polite"
              >
                <div className="skills-minimal-eyebrow">
                  <span className="skills-minimal-bar" aria-hidden="true" />
                  <span>{CATEGORY_LABELS[focusedSkill.category] || focusedSkill.category}</span>
                  {focusedSkill.badge && (
                    <>
                      <span className="skills-minimal-sep" aria-hidden="true">/</span>
                      <span>{focusedSkill.badge}</span>
                    </>
                  )}
                </div>

                <div className="skills-minimal-head">
                  <Tech3DIcon iconKey={focusedSkill.icon} size={38} />
                  <h3 className="skills-minimal-title">{focusedSkill.name}</h3>
                </div>

                <p className="skills-minimal-desc">{focusedSkill.description}</p>

                {filteredSkills.length > 1 && (
                  <div className="skills-minimal-stepper">
                    <button
                      type="button"
                      className="skills-step-btn"
                      onClick={() => handleStepSkill(-1)}
                      aria-label="Previous technology"
                    >
                      <ChevronLeft size={15} aria-hidden="true" />
                    </button>
                    <span className="skills-step-counter">
                      {String(focusedIndex + 1).padStart(2, '0')} /{' '}
                      {String(filteredSkills.length).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      className="skills-step-btn"
                      onClick={() => handleStepSkill(1)}
                      aria-label="Next technology"
                    >
                      <ChevronRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : activeCategory === 'All' ? (
          /* Mobile / Tablet lightweight 2D All view (zero 3D overhead) */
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
        ) : (
          /* Mobile / Tablet lightweight 2D Filtered view */
          <div className="skills-spec-rows" role="tabpanel">
            {filteredSkills.map((skill) => {
              const brandColor = getBrandColor(skill.icon);
              return (
                <div
                  key={skill.name}
                  className="skills-spec-row"
                  style={{ '--brand-color': brandColor }}
                >
                  <div className="skills-spec-row-lead">
                    <span className="skills-spec-dot" aria-hidden="true" />
                    <Tech3DIcon iconKey={skill.icon} size={36} />
                    <h3 className="skills-spec-row-name">{skill.name}</h3>
                  </div>
                  <p className="skills-spec-row-desc">{skill.description}</p>
                </div>
              );
            })}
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
