import React, { useState, useEffect, lazy, Suspense } from 'react';
import { skills, skillCategories } from '../../data/skills';
import { tech3DConfig } from '../shared/tech3DData';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import { TechOrbit3D } from './TechOrbit3D';
import './Skills.css';

const DESKTOP_3D_QUERY =
  '(hover: hover) and (pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)';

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
  const [isDesktop3D, setIsDesktop3D] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_3D_QUERY).matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia(DESKTOP_3D_QUERY);
    const update = (e) => setIsDesktop3D(e.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const filteredSkills =
    activeCategory === 'All'
      ? skills
      : skills.filter((skill) => skill.category === activeCategory);

  const focusedSkill =
    filteredSkills.find((s) => s.name === (hoveredSkillName || selectedSkillName)) ||
    filteredSkills[0] ||
    null;

  const focusedBrandColor = focusedSkill ? getBrandColor(focusedSkill.icon) : 'var(--text-primary)';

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

        {/* DESKTOP: 3D Interactive Sphere + Unified Editorial Spotlight Stage */}
        {isDesktop3D ? (
          <div className="skills-canvas has-desktop-3d">
            <TechOrbit3D
              key={activeCategory}
              items={filteredSkills}
              activeName={hoveredSkillName}
              onHoverItem={handleFocusSkill}
            />

            <div
              className="skills-dossier"
              role="tabpanel"
              onMouseLeave={() => setHoveredSkillName(null)}
            >
              {/* Dynamic Editorial Focus Readout (Zero Boxes) */}
              {focusedSkill && (
                <div
                  key={focusedSkill.name}
                  className="skills-dossier-hero"
                  style={{ '--brand-color': focusedBrandColor }}
                >
                  <div className="skills-dossier-eyebrow">
                    <span className="skills-dossier-accent" aria-hidden="true" />
                    <span>{focusedSkill.category}</span>
                    <span className="skills-dossier-sep" aria-hidden="true">/</span>
                    <span>{focusedSkill.badge}</span>
                  </div>

                  <h3 className="skills-dossier-title">{focusedSkill.name}</h3>
                  <p className="skills-dossier-desc">{focusedSkill.description}</p>
                </div>
              )}

              {/* Interactive Tech Selector Below the Spotlight */}
              <div className="skills-dossier-selector">
                {activeCategory === 'All' ? (
                  <div className="skills-dossier-groups">
                    {ORDERED_CATEGORIES.map((category) => {
                      const groupSkills = skills.filter((s) => s.category === category);
                      const label = CATEGORY_LABELS[category] || category;

                      return (
                        <div key={category} className="skills-dossier-group">
                          <span className="skills-dossier-group-label">{label}</span>
                          <div className="skills-dossier-chips" role="list">
                            {groupSkills.map((skill) => {
                              const isActive = focusedSkill?.name === skill.name;
                              const brandColor = getBrandColor(skill.icon);

                              return (
                                <button
                                  key={skill.name}
                                  type="button"
                                  role="listitem"
                                  className={`skills-chip ${isActive ? 'is-active' : ''}`}
                                  style={{ '--brand-color': brandColor }}
                                  aria-pressed={isActive}
                                  onClick={() => handleFocusSkill(skill.name)}
                                  onMouseEnter={() => handleFocusSkill(skill.name)}
                                >
                                  <span className="skills-chip-dot" aria-hidden="true" />
                                  <span>{skill.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="skills-dossier-cat-grid" role="list">
                    {filteredSkills.map((skill) => {
                      const isActive = focusedSkill?.name === skill.name;
                      const brandColor = getBrandColor(skill.icon);

                      return (
                        <button
                          key={skill.name}
                          type="button"
                          role="listitem"
                          className={`skills-cat-selector ${isActive ? 'is-active' : ''}`}
                          style={{ '--brand-color': brandColor }}
                          aria-pressed={isActive}
                          onClick={() => handleFocusSkill(skill.name)}
                          onMouseEnter={() => handleFocusSkill(skill.name)}
                        >
                          <span className="skills-chip-dot" aria-hidden="true" />
                          <span className="skills-cat-selector-name">{skill.name}</span>
                          <span className="skills-cat-selector-badge">{skill.badge}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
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
                    <Tech3DIcon iconKey={skill.icon} size={38} />
                    <div className="skills-spec-row-title-wrap">
                      <h3 className="skills-spec-row-name">{skill.name}</h3>
                      <span className="skills-spec-row-meta">{skill.badge}</span>
                    </div>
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
