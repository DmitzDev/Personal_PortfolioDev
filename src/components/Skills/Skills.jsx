import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { skills, skillCategories, skillConnections } from '../../data/skills';
import { projects } from '../../data/projects';
import { tech3DConfig } from '../shared/tech3DData';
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

const SKILL_PROJECT_MATCHERS = {
  React: (tech) => tech === 'react',
  TypeScript: (tech) => tech.includes('typescript'),
  'JavaScript (ES6+)': (tech) => tech.includes('javascript'),
  'HTML5 / Semantic': (tech) => tech.includes('html5'),
  'CSS3 / Modern Styling': (tech) => tech.includes('css'),
  'Node.js': (tech) => tech.includes('node.js'),
  Firebase: (tech) => tech.includes('firebase'),
  Vite: (tech) => tech === 'vite',
};

const ORDERED_CATEGORIES = skillCategories.filter((cat) => cat !== 'All');

const getShortName = (name) => SHORT_NAMES[name] || name;

const getBrandColor = (iconKey) => {
  const clean = String(iconKey || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return tech3DConfig[clean]?.color || 'var(--text-primary)';
};

const getShippedProjectsForSkill = (skillName) => {
  const matcher = SKILL_PROJECT_MATCHERS[skillName];
  if (!matcher) return [];
  return projects
    .filter((project) =>
      (project.technologies || []).some((tech) => matcher(String(tech).toLowerCase()))
    )
    .map((project) => project.title);
};

export function Skills() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [hoveredSkillName, setHoveredSkillName] = useState(null);
  const [pinnedSkillName, setPinnedSkillName] = useState(null);
  const [highlightedLinkName, setHighlightedLinkName] = useState(null);
  const [categoryActiveName, setCategoryActiveName] = useState(null);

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
        setHighlightedLinkName(null);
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
  const isPinnedActive = Boolean(focusedSkill && pinnedSkillName === focusedSkill.name);

  const categorySpotlightSkill =
    activeCategory !== 'All'
      ? filteredSkills.find((s) => s.name === categoryActiveName) || filteredSkills[0] || null
      : null;

  const connectedPartners = useMemo(() => {
    if (!focusedSkill) return [];
    const names = skillConnections[focusedSkill.name] || [];
    return names
      .map((name) => skills.find((s) => s.name === name))
      .filter(Boolean);
  }, [focusedSkill]);

  const shippedProjects = useMemo(
    () => (focusedSkill ? getShippedProjectsForSkill(focusedSkill.name) : []),
    [focusedSkill]
  );

  const categorySpotlightProjects = useMemo(
    () => (categorySpotlightSkill ? getShippedProjectsForSkill(categorySpotlightSkill.name) : []),
    [categorySpotlightSkill]
  );

  const categorySpotlightPartners = useMemo(() => {
    if (!categorySpotlightSkill) return [];
    return (skillConnections[categorySpotlightSkill.name] || [])
      .map((name) => skills.find((s) => s.name === name))
      .filter(Boolean);
  }, [categorySpotlightSkill]);

  const getCategoryCount = (category) =>
    category === 'All'
      ? skills.length
      : skills.filter((s) => s.category === category).length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setHoveredSkillName(null);
    setPinnedSkillName(null);
    setHighlightedLinkName(null);
    if (category !== 'All') {
      const firstInCat = skills.find((s) => s.category === category);
      setCategoryActiveName(firstInCat?.name || null);
    } else {
      setCategoryActiveName(null);
    }
  };

  const handleHoverSkill = (name) => {
    setHighlightedLinkName(null);
    setHoveredSkillName(name);
  };

  const handleSelectSkill = (name) => {
    if (!name) return;
    setHighlightedLinkName(null);
    setPinnedSkillName((prev) => {
      const next = prev === name ? null : name;
      if (next === null) setHoveredSkillName(null);
      return next;
    });
  };

  const handleClearSelection = () => {
    setPinnedSkillName(null);
    setHoveredSkillName(null);
    setHighlightedLinkName(null);
  };

  const handleJumpToPartner = (partner) => {
    if (!partner) return;
    setHighlightedLinkName(null);
    if (activeCategory !== 'All' && partner.category !== activeCategory) {
      setActiveCategory('All');
    }
    setPinnedSkillName(partner.name);
    setHoveredSkillName(null);
  };

  const handleJumpToDiagramSkill = (skillName) => {
    setActiveCategory('All');
    setPinnedSkillName(skillName);
    setHoveredSkillName(null);
    setHighlightedLinkName(null);
  };

  const visibleShipped = shippedProjects.slice(0, 3);
  const extraShippedCount = Math.max(0, shippedProjects.length - visibleShipped.length);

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

        {/* All: Connected System Diagram + Open-Canvas Editorial Spec | Filtered: Monochrome Dock + Editorial Spec */}
        {!prefersReducedMotion && activeCategory === 'All' ? (
          <div className="skills-canvas has-desktop-3d" role="tabpanel">
            <TechSystemDiagram
              key={`all-${isCompactOrbit ? 'm' : 'd'}`}
              items={filteredSkills}
              activeName={focusedSkill?.name || null}
              pinnedName={pinnedSkillName}
              highlightedTarget={highlightedLinkName}
              showConnections
              onHoverItem={handleHoverSkill}
              onSelectItem={handleSelectSkill}
              onClearSelection={handleClearSelection}
              isMobile={isCompactOrbit}
            />

            <div className="skills-detail-stage" aria-live="polite">
              {focusedSkill ? (
                <div key={focusedSkill.name} className="skills-detail-active">
                  <div className="skills-detail-meta">
                    <span className="skills-detail-tag">
                      <span>{CATEGORY_LABELS[focusedSkill.category] || focusedSkill.category}</span>
                      {focusedSkill.badge && (
                        <>
                          <span className="skills-detail-sep" aria-hidden="true">/</span>
                          <span>{focusedSkill.badge}</span>
                        </>
                      )}
                    </span>

                    {isPinnedActive && (
                      <button
                        type="button"
                        className="skills-detail-reset"
                        onClick={handleClearSelection}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="skills-detail-head">
                    <Tech3DIcon iconKey={focusedSkill.icon} size={44} />
                    <h3 className="skills-detail-title">{focusedSkill.name}</h3>
                  </div>

                  <p className="skills-detail-desc">{focusedSkill.description}</p>

                  {connectedPartners.length > 0 && (
                    <div className="skills-detail-links">
                      <span className="skills-detail-sublabel">Used with</span>
                      <div className="skills-detail-link-row" role="list">
                        {connectedPartners.map((partner, idx) => {
                          const isHighlighted = highlightedLinkName === partner.name;
                          return (
                            <React.Fragment key={partner.name}>
                              <button
                                type="button"
                                role="listitem"
                                className={`skills-link-inline ${isHighlighted ? 'is-highlighted' : ''}`}
                                onMouseEnter={!isCompactOrbit ? () => setHighlightedLinkName(partner.name) : undefined}
                                onMouseLeave={!isCompactOrbit ? () => setHighlightedLinkName(null) : undefined}
                                onFocus={() => setHighlightedLinkName(partner.name)}
                                onBlur={() => setHighlightedLinkName(null)}
                                onClick={() => handleJumpToPartner(partner)}
                              >
                                {getShortName(partner.name)}
                              </button>
                              {idx < connectedPartners.length - 1 && (
                                <span className="skills-link-sep" aria-hidden="true">/</span>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {visibleShipped.length > 0 && (
                    <div className="skills-detail-shipped">
                      <span className="skills-detail-sublabel">Projects</span>
                      <span className="skills-detail-shipped-text">
                        {visibleShipped.join(', ')}
                        {extraShippedCount > 0 ? ` +${extraShippedCount}` : ''}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div key="idle-all" className="skills-detail-idle">
                  <span className="skills-idle-eyebrow">Architecture</span>
                  <h3 className="skills-idle-title">{skills.length} Technologies</h3>
                  <p className="skills-idle-desc">
                    {isCompactOrbit
                      ? 'Tap a node to inspect its role and trace stack connections.'
                      : 'Hover any node to trace connections, or click to pin.'}
                  </p>

                  <div className="skills-idle-layers">
                    {ORDERED_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className="skills-idle-layer-item"
                        onClick={() => handleCategoryChange(cat)}
                      >
                        <span className="skills-idle-layer-count">
                          {String(getCategoryCount(cat)).padStart(2, '0')}
                        </span>
                        <span className="skills-idle-layer-name">
                          {CATEGORY_LABELS[cat] || cat}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : activeCategory !== 'All' ? (
          /* Clean Monochrome Selector Bar + Open-Canvas Editorial Spec */
          <div key={activeCategory} className="skills-deck-wrap" role="tabpanel">
            <div className="skills-deck-dock" role="list" aria-label={`${activeCategory} technologies`}>
              {filteredSkills.map((skill) => {
                const isSelected = categorySpotlightSkill?.name === skill.name;
                return (
                  <button
                    key={skill.name}
                    type="button"
                    role="listitem"
                    className={`skills-deck-key ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onMouseEnter={!isCompactOrbit ? () => setCategoryActiveName(skill.name) : undefined}
                    onFocus={() => setCategoryActiveName(skill.name)}
                    onClick={() => setCategoryActiveName(skill.name)}
                  >
                    <Tech3DIcon iconKey={skill.icon} size={36} />
                    <span className="skills-deck-key-name">{getShortName(skill.name)}</span>
                  </button>
                );
              })}
            </div>

            {categorySpotlightSkill && (
              <div
                key={categorySpotlightSkill.name}
                className="skills-deck-spec"
                aria-live="polite"
              >
                <div className="skills-deck-spec-main">
                  <div className="skills-deck-spec-head">
                    <Tech3DIcon iconKey={categorySpotlightSkill.icon} size={48} />
                    <div className="skills-deck-spec-heading">
                      <h3 className="skills-deck-spec-title">{categorySpotlightSkill.name}</h3>
                      <span className="skills-deck-spec-sub">
                        {CATEGORY_LABELS[categorySpotlightSkill.category] || categorySpotlightSkill.category}
                        {categorySpotlightSkill.badge ? ` / ${categorySpotlightSkill.badge}` : ''}
                      </span>
                    </div>
                  </div>

                  <p className="skills-deck-spec-desc">{categorySpotlightSkill.description}</p>
                </div>

                <div className="skills-deck-spec-aside">
                  {categorySpotlightPartners.length > 0 && (
                    <div className="skills-deck-aside-group">
                      <span className="skills-detail-sublabel">Used with</span>
                      <div className="skills-detail-link-row" role="list">
                        {categorySpotlightPartners.map((partner, idx) => (
                          <React.Fragment key={partner.name}>
                            <button
                              type="button"
                              role="listitem"
                              className="skills-link-inline"
                              onClick={() => handleJumpToDiagramSkill(partner.name)}
                            >
                              {getShortName(partner.name)}
                            </button>
                            {idx < categorySpotlightPartners.length - 1 && (
                              <span className="skills-link-sep" aria-hidden="true">/</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}

                  {categorySpotlightProjects.length > 0 && (
                    <div className="skills-deck-aside-group">
                      <span className="skills-detail-sublabel">Projects</span>
                      <span className="skills-detail-shipped-text">
                        {categorySpotlightProjects.slice(0, 3).join(', ')}
                        {categorySpotlightProjects.length > 3
                          ? ` +${categorySpotlightProjects.length - 3}`
                          : ''}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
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
