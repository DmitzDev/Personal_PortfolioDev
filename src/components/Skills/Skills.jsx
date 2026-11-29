import React, { useState, lazy, Suspense } from 'react';
import { skills, skillCategories } from '../../data/skills';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import { Tech3DIcon } from '../shared/Tech3DIcon';
import { Layout, Server, Database, Wrench, Sparkles } from 'lucide-react';
import './Skills.css';

const GitHubTelemetry = lazy(() =>
  import('../GitHubTelemetry/GitHubTelemetry').then(m => ({ default: m.GitHubTelemetry }))
);

const CATEGORY_META = {
  'Frontend Architecture': { index: '01', Icon: Layout },
  'Backend & APIs': { index: '02', Icon: Server },
  'Databases & Cloud': { index: '03', Icon: Database },
  'Tooling & Workflow': { index: '04', Icon: Wrench },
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

        {/* Recessed Hardware Category Filter Rail */}
        <div className="skills-filter-wrap">
          <div
            className="skills-filter-rail"
            role="tablist"
            aria-label="Filter technologies by category"
          >
            {skillCategories.map((category) => {
              const isActive = activeCategory === category;
              const count = getCategoryCount(category);
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`skill-tab-btn ${isActive ? 'active' : ''}`}
                  onClick={() => handleCategoryChange(category)}
                >
                  <span>{category}</span>
                  <span className="skill-tab-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ALL VIEW: Live Spec Inspector Bar + 2x2 Hardware Bento Matrix */}
        {activeCategory === 'All' ? (
          <div className="skills-matrix-wrap">
            {activeSkill && (
              <div
                key={activeSkill.name}
                className="skill-inspector-bar"
                role="region"
                aria-live="polite"
                aria-label="Selected technology details"
              >
                <div className="skill-inspector-lead">
                  <div className="skill-inspector-icon">
                    <Tech3DIcon iconKey={activeSkill.icon} size={46} />
                  </div>
                  <div className="skill-inspector-meta">
                    <div className="skill-inspector-eyebrow">
                      <Sparkles size={12} aria-hidden="true" />
                      <span>SPEC INSPECTOR // {activeSkill.category.toUpperCase()}</span>
                    </div>
                    <div className="skill-inspector-title-row">
                      <h3 className="skill-inspector-title">{activeSkill.name}</h3>
                      {activeSkill.level && (
                        <span className="skill-pill skill-pill-level">{activeSkill.level}</span>
                      )}
                      {activeSkill.badge && (
                        <span className="skill-pill skill-pill-badge">{activeSkill.badge}</span>
                      )}
                    </div>
                  </div>
                </div>
                <p className="skill-inspector-desc">{activeSkill.description}</p>
              </div>
            )}

            <div className="skills-bento-grid">
              {ORDERED_CATEGORIES.map((category) => {
                const groupSkills = skills.filter((s) => s.category === category);
                const meta = CATEGORY_META[category] || { index: '00', Icon: Wrench };
                const CategoryIcon = meta.Icon;

                return (
                  <article key={category} className="skill-bento-chassis">
                    <div className="skill-chassis-header">
                      <div className="skill-chassis-title-group">
                        <span className="skill-chassis-index">{meta.index}</span>
                        <span className="skill-chassis-icon" aria-hidden="true">
                          <CategoryIcon size={15} />
                        </span>
                        <h3 className="skill-chassis-title">{category}</h3>
                      </div>
                      <span className="skill-chassis-count">
                        {String(groupSkills.length).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="skill-keycap-grid" role="list">
                      {groupSkills.map((skill) => {
                        const isSelected = activeSkill?.name === skill.name;
                        return (
                          <button
                            key={skill.name}
                            type="button"
                            role="listitem"
                            className={`skill-keycap ${isSelected ? 'is-selected' : ''}`}
                            aria-pressed={isSelected}
                            onClick={() => setSelectedSkillName(skill.name)}
                            onMouseEnter={() => setSelectedSkillName(skill.name)}
                          >
                            <span className="skill-keycap-icon">
                              <Tech3DIcon iconKey={skill.icon} size={34} />
                            </span>
                            <span className="skill-keycap-text">
                              <span className="skill-keycap-name">{skill.name}</span>
                              <span className="skill-keycap-level">{skill.level}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          /* FILTERED VIEW: Focused Spec Card Grid with full descriptions */
          <div className="skills-detail-grid" role="tabpanel">
            {filteredSkills.map((skill) => (
              <article key={skill.name} className="skill-spec-card">
                <div className="skill-spec-card-head">
                  <div className="skill-spec-card-icon">
                    <Tech3DIcon iconKey={skill.icon} size={44} />
                  </div>
                  <div className="skill-spec-card-heading">
                    <h3 className="skill-spec-card-name">{skill.name}</h3>
                    <div className="skill-spec-card-pills">
                      {skill.level && (
                        <span className="skill-pill skill-pill-level">{skill.level}</span>
                      )}
                      {skill.badge && (
                        <span className="skill-pill skill-pill-badge">{skill.badge}</span>
                      )}
                    </div>
                  </div>
                </div>
                <p className="skill-spec-card-desc">{skill.description}</p>
              </article>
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
