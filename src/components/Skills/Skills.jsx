import React, { useState, lazy, Suspense } from 'react';
import { skills, skillCategories } from '../../data/skills';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import './Skills.css';

const GitHubTelemetry = lazy(() =>
  import('../GitHubTelemetry/GitHubTelemetry').then(m => ({ default: m.GitHubTelemetry }))
);

const CATEGORY_META = {
  'Frontend Architecture': { index: '01', shortTitle: 'Frontend' },
  'Backend & APIs': { index: '02', shortTitle: 'Backend & APIs' },
  'Databases & Cloud': { index: '03', shortTitle: 'Databases & Cloud' },
  'Tooling & Workflow': { index: '04', shortTitle: 'Tooling & AI' },
};

const ORDERED_CATEGORIES = skillCategories.filter((cat) => cat !== 'All');

export function Skills() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedSkillName, setSelectedSkillName] = useState(skills[0]?.name || '');

  const filteredSkills =
    activeCategory === 'All'
      ? skills
      : skills.filter((skill) => skill.category === activeCategory);

  const activeSkill =
    skills.find((s) => s.name === selectedSkillName) || skills[0] || null;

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

        {/* Minimalist Hairline Tab Bar (Zero Boxes) */}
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

        {/* ALL VIEW: Symmetrical 4-Column Architectural Index (Zero Boxes) */}
        {activeCategory === 'All' ? (
          <div className="skills-canvas">
            <div className="skills-columns-grid">
              {ORDERED_CATEGORIES.map((category) => {
                const groupSkills = skills.filter((s) => s.category === category);
                const meta = CATEGORY_META[category] || {
                  index: '00',
                  shortTitle: category,
                };

                return (
                  <div key={category} className="skills-column">
                    <div className="skills-col-head">
                      <span className="skills-col-index">{meta.index}</span>
                      <h3 className="skills-col-title">{meta.shortTitle}</h3>
                    </div>

                    <div className="skills-col-list" role="list">
                      {groupSkills.map((skill) => {
                        const isSelected = activeSkill?.name === skill.name;
                        return (
                          <button
                            key={skill.name}
                            type="button"
                            role="listitem"
                            className={`skill-row-item ${isSelected ? 'is-active' : ''}`}
                            aria-pressed={isSelected}
                            onClick={() => setSelectedSkillName(skill.name)}
                            onMouseEnter={() => setSelectedSkillName(skill.name)}
                          >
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

            {/* Sleek 1-Line Bottom Editorial Caption Bar */}
            {activeSkill && (
              <div
                key={activeSkill.name}
                className="skills-caption-bar"
                role="region"
                aria-live="polite"
                aria-label="Selected technology summary"
              >
                <div className="skills-caption-main">
                  <span className="skills-caption-name">{activeSkill.name}</span>
                  <span className="skills-caption-sep" aria-hidden="true">—</span>
                  <span className="skills-caption-desc">{activeSkill.description}</span>
                </div>
                <span className="skills-caption-meta">
                  {activeSkill.level} · {activeSkill.badge}
                </span>
              </div>
            )}
          </div>
        ) : (
          /* FILTERED VIEW: Unboxed Editorial Spec Rows */
          <div className="skills-spec-rows" role="tabpanel">
            {filteredSkills.map((skill, idx) => (
              <div key={skill.name} className="skills-spec-row">
                <div className="skills-spec-row-lead">
                  <span className="skills-spec-row-num">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <Tech3DIcon iconKey={skill.icon} size={38} />
                  <div className="skills-spec-row-title-wrap">
                    <h3 className="skills-spec-row-name">{skill.name}</h3>
                    <span className="skills-spec-row-meta">
                      {skill.level} · {skill.badge}
                    </span>
                  </div>
                </div>
                <p className="skills-spec-row-desc">{skill.description}</p>
              </div>
            ))}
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
