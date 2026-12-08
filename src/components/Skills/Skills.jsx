import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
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

export function Skills() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [hoveredSkillName, setHoveredSkillName] = useState(null);
  const [selectedSkillName, setSelectedSkillName] = useState(skills[0]?.name || '');
  const [highlightedLinkName, setHighlightedLinkName] = useState(null);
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

  const focusedSkill =
    filteredSkills.find((s) => s.name === (hoveredSkillName || selectedSkillName)) ||
    filteredSkills[0] ||
    null;
  const focusedBrandColor = focusedSkill ? getBrandColor(focusedSkill.icon) : 'var(--text-primary)';

  const connectedPartners = useMemo(() => {
    if (!focusedSkill) return [];
    const names = skillConnections[focusedSkill.name] || [];
    return names
      .map((name) => skills.find((s) => s.name === name))
      .filter(Boolean);
  }, [focusedSkill]);

  const visibleConnectionCount = useMemo(() => {
    if (!focusedSkill) return 0;
    const visibleNames = new Set(filteredSkills.map((s) => s.name));
    return connectedPartners.filter((p) => visibleNames.has(p.name)).length;
  }, [focusedSkill, filteredSkills, connectedPartners]);

  const shippedProjects = useMemo(() => {
    if (!focusedSkill) return [];
    const matcher = SKILL_PROJECT_MATCHERS[focusedSkill.name];
    if (!matcher) return [];
    return projects
      .filter((project) =>
        (project.technologies || []).some((tech) => matcher(String(tech).toLowerCase()))
      )
      .map((project) => project.title);
  }, [focusedSkill]);

  const getCategoryCount = (category) =>
    category === 'All'
      ? skills.length
      : skills.filter((s) => s.category === category).length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setHoveredSkillName(null);
    setHighlightedLinkName(null);
    const nextList =
      category === 'All'
        ? skills
        : skills.filter((skill) => skill.category === category);
    if (nextList[0]) setSelectedSkillName(nextList[0].name);
  };

  const handleFocusSkill = (name) => {
    setHighlightedLinkName(null);
    setHoveredSkillName(name);
    if (name) setSelectedSkillName(name);
  };

  const handleSelectSkill = (name) => {
    if (!name) return;
    setHighlightedLinkName(null);
    setSelectedSkillName(name);
    if (isCompactOrbit) {
      setHoveredSkillName(name);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      tapTimerRef.current = setTimeout(() => {
        setHoveredSkillName(null);
      }, 2200);
    }
  };

  const handleJumpToPartner = (partner) => {
    if (!partner) return;
    setHighlightedLinkName(null);
    if (activeCategory !== 'All' && partner.category !== activeCategory) {
      setActiveCategory('All');
    }
    setSelectedSkillName(partner.name);
    setHoveredSkillName(partner.name);
    if (isCompactOrbit) {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      tapTimerRef.current = setTimeout(() => {
        setHoveredSkillName(null);
      }, 2200);
    }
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

        {/* Live Connected Full-Stack System Diagram + Interactive Architectural Readout */}
        {!prefersReducedMotion ? (
          <div className="skills-canvas has-desktop-3d" role="tabpanel">
            <TechSystemDiagram
              key={`${activeCategory}-${isCompactOrbit ? 'm' : 'd'}`}
              items={filteredSkills}
              activeName={focusedSkill?.name || null}
              highlightedTarget={highlightedLinkName}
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
                <div className="skills-minimal-top">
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
                  {visibleConnectionCount > 0 && (
                    <span className="skills-minimal-links-count">
                      {visibleConnectionCount} {visibleConnectionCount === 1 ? 'LINK' : 'LINKS'}
                    </span>
                  )}
                </div>

                <div className="skills-minimal-head">
                  <Tech3DIcon iconKey={focusedSkill.icon} size={40} />
                  <div className="skills-minimal-title-group">
                    <h3 className="skills-minimal-title">{focusedSkill.name}</h3>
                    {focusedSkill.level && (
                      <span className="skills-minimal-level">{focusedSkill.level}</span>
                    )}
                  </div>
                </div>

                <p className="skills-minimal-desc">{focusedSkill.description}</p>

                {connectedPartners.length > 0 && (
                  <div className="skills-connected-block">
                    <span className="skills-connected-label">Connected Stack</span>
                    <div className="skills-connected-list" role="list">
                      {connectedPartners.map((partner) => {
                        const partnerColor = getBrandColor(partner.icon);
                        const isHighlighted = highlightedLinkName === partner.name;
                        return (
                          <button
                            key={partner.name}
                            type="button"
                            role="listitem"
                            className={`skills-partner-chip ${isHighlighted ? 'is-highlighted' : ''}`}
                            style={{ '--partner-color': partnerColor }}
                            onMouseEnter={!isCompactOrbit ? () => setHighlightedLinkName(partner.name) : undefined}
                            onMouseLeave={!isCompactOrbit ? () => setHighlightedLinkName(null) : undefined}
                            onFocus={() => setHighlightedLinkName(partner.name)}
                            onBlur={() => setHighlightedLinkName(null)}
                            onClick={() => handleJumpToPartner(partner)}
                          >
                            <span className="skills-partner-dot" aria-hidden="true" />
                            <span>{getShortName(partner.name)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {visibleShipped.length > 0 && (
                  <div className="skills-shipped-row">
                    <span className="skills-shipped-label">Shipped in</span>
                    <span className="skills-shipped-items">
                      {visibleShipped.join(' · ')}
                      {extraShippedCount > 0 ? ` · +${extraShippedCount}` : ''}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : activeCategory === 'All' ? (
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
        ) : (
          /* Reduced-motion lightweight 2D Filtered view */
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
