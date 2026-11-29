import React, { useState, lazy, Suspense } from 'react';
import { skills, skillCategories } from '../../data/skills';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import './Skills.css';

const GitHubTelemetry = lazy(() =>
  import('../GitHubTelemetry/GitHubTelemetry').then(m => ({ default: m.GitHubTelemetry }))
);

const CATEGORY_META = {
  'Frontend Architecture': {
    index: '01',
    note: 'Interfaces, state & design systems',
  },
  'Backend & APIs': {
    index: '02',
    note: 'Services, routing & server logic',
  },
  'Databases & Cloud': {
    index: '03',
    note: 'Realtime storage & relational schemas',
  },
  'Tooling & Workflow': {
    index: '04',
    note: 'Build pipelines, AI IDE & QA',
  },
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

        {/* ALL VIEW: Open-Canvas Architectural Index (Hairline Dividers, Zero Cards) */}
        {activeCategory === 'All' ? (
          <div className="skills-canvas">
            {/* Unboxed Active Focus Strip */}
            {activeSkill && (
              <div
                key={activeSkill.name}
                className="skills-readout-strip"
                role="region"
                aria-live="polite"
                aria-label="Selected technology details"
              >
                <div className="skills-readout-identity">
                  <Tech3DIcon iconKey={activeSkill.icon} size={38} />
                  <div className="skills-readout-titles">
                    <div className="skills-readout-name-row">
                      <h3 className="skills-readout-name">{activeSkill.name}</h3>
                      <span className="skills-readout-tag">{activeSkill.level}</span>
                    </div>
                    <span className="skills-readout-cat">
                      {activeSkill.category} · {activeSkill.badge}
                    </span>
                  </div>
                </div>
                <p className="skills-readout-desc">{activeSkill.description}</p>
              </div>
            )}

            {/* Open Horizontal Category Bands */}
            <div className="skills-bands">
              {ORDERED_CATEGORIES.map((category) => {
                const groupSkills = skills.filter((s) => s.category === category);
                const meta = CATEGORY_META[category] || { index: '00', note: '' };

                return (
                  <div key={category} className="skills-band">
                    <div className="skills-band-label">
                      <span className="skills-band-index">{meta.index}</span>
                      <div>
                        <h3 className="skills-band-title">{category}</h3>
                        <p className="skills-band-note">{meta.note}</p>
                      </div>
                    </div>

                    <div className="skills-band-items" role="list">
                      {groupSkills.map((skill) => {
                        const isSelected = activeSkill?.name === skill.name;
                        return (
                          <button
                            key={skill.name}
                            type="button"
                            role="listitem"
                            className={`skill-token-item ${isSelected ? 'is-active' : ''}`}
                            aria-pressed={isSelected}
                            onClick={() => setSelectedSkillName(skill.name)}
                            onMouseEnter={() => setSelectedSkillName(skill.name)}
                          >
                            <span className="skill-token-icon">
                              <Tech3DIcon iconKey={skill.icon} size={36} />
                            </span>
                            <span className="skill-token-copy">
                              <span className="skill-token-name">{skill.name}</span>
                              <span className="skill-token-level">{skill.level}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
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
