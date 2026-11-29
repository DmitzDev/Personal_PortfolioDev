import React, { useState, lazy, Suspense } from 'react';
import { skills, skillCategories } from '../../data/skills';
import { tech3DConfig } from '../shared/tech3DData';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import './Skills.css';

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
  const [selectedSkillName, setSelectedSkillName] = useState(skills[0]?.name || '');
  const [isGridHovered, setIsGridHovered] = useState(false);

  const filteredSkills =
    activeCategory === 'All'
      ? skills
      : skills.filter((skill) => skill.category === activeCategory);

  const activeSkill =
    skills.find((s) => s.name === selectedSkillName) || skills[0] || null;

  const activeBrandColor = activeSkill ? getBrandColor(activeSkill.icon) : 'var(--text-primary)';

  const getCategoryCount = (category) =>
    category === 'All'
      ? skills.length
      : skills.filter((s) => s.category === category).length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    if (category !== 'All') {
      const firstInCat = skills.find((s) => s.category === category);
      if (firstInCat) setSelectedSkillName(firstInCat.name);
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

        {/* ALL VIEW: Bespoke 4-Column Spotlight Index (Zero Boxes) */}
        {activeCategory === 'All' ? (
          <div className="skills-canvas">
            <div
              className={`skills-columns-grid ${isGridHovered ? 'has-hover' : ''}`}
              onMouseLeave={() => setIsGridHovered(false)}
            >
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
                      {groupSkills.map((skill) => {
                        const isSelected = activeSkill?.name === skill.name;
                        const brandColor = getBrandColor(skill.icon);

                        return (
                          <button
                            key={skill.name}
                            type="button"
                            role="listitem"
                            className={`skill-row-item ${isSelected ? 'is-active' : ''}`}
                            style={{ '--brand-color': brandColor }}
                            aria-pressed={isSelected}
                            onClick={() => setSelectedSkillName(skill.name)}
                            onMouseEnter={() => {
                              setIsGridHovered(true);
                              setSelectedSkillName(skill.name);
                            }}
                            onFocus={() => setSelectedSkillName(skill.name)}
                          >
                            <span className="skill-row-indicator" aria-hidden="true" />
                            <span className="skill-row-icon">
                              <Tech3DIcon iconKey={skill.icon} size={32} />
                            </span>
                            <span className="skill-row-name">{skill.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Editorial Spotlight Readout (Unboxed, Brand-Accented Rule) */}
            {activeSkill && (
              <div
                key={activeSkill.name}
                className="skills-spotlight-bar"
                style={{ '--brand-color': activeBrandColor }}
                role="region"
                aria-live="polite"
                aria-label="Selected technology details"
              >
                <div className="skills-spotlight-identity">
                  <span className="skills-spotlight-rule" aria-hidden="true" />
                  <Tech3DIcon iconKey={activeSkill.icon} size={40} />
                  <div className="skills-spotlight-heading">
                    <h3 className="skills-spotlight-name">{activeSkill.name}</h3>
                    <span className="skills-spotlight-meta">
                      {activeSkill.category} · {activeSkill.badge}
                    </span>
                  </div>
                </div>
                <p className="skills-spotlight-desc">{activeSkill.description}</p>
              </div>
            )}
          </div>
        ) : (
          /* FILTERED VIEW: Unboxed Editorial 2-Column Index */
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
