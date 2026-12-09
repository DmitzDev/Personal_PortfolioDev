import React, { useState } from 'react';
import {
  ExternalLink,
  Code2,
  Server,
  Mail,
  ArrowUpRight,
  ChevronDown,
  Wrench,
} from 'lucide-react';
import { projects, projectCategories } from '../../data/projects';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import './Projects.css';

const GithubIcon = ({ size = 15 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.02c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A4.8 4.8 0 0 0 8 18v4" />
  </svg>
);

const getTechIconInfo = (tech) => {
  const t = tech.toLowerCase();
  if (t.includes('react')) return { type: 'devicon', src: '/icons/react.svg' };
  if (t.includes('typescript')) return { type: 'devicon', src: '/icons/typescript.svg' };
  if (t.includes('node')) return { type: 'devicon', src: '/icons/nodejs.svg' };
  if (t.includes('vite')) return { type: 'devicon', src: '/icons/vitejs.svg' };
  if (t.includes('javascript') || t.includes('js')) {
    if (t.includes('email')) return { type: 'lucide', icon: 'mail' };
    return { type: 'devicon', src: '/icons/javascript.svg' };
  }
  if (t.includes('css')) return { type: 'devicon', src: '/icons/css3.svg' };
  if (t.includes('html')) return { type: 'devicon', src: '/icons/html5.svg' };
  if (t.includes('firebase')) return { type: 'devicon', src: '/icons/firebase.svg' };
  if (t.includes('flutter')) return { type: 'devicon', src: '/icons/flutter.svg' };
  if (t.includes('dart')) return { type: 'devicon', src: '/icons/dart.svg' };
  if (t.includes('state') || t.includes('redux')) return { type: 'devicon', src: '/icons/redux.svg' };
  if (t.includes('api') || t.includes('rest')) return { type: 'lucide', icon: 'server' };
  if (t.includes('email')) return { type: 'lucide', icon: 'mail' };
  return { type: 'lucide', icon: 'code' };
};

const renderDevicePreview = (project, onMove, onLeave) => {
  const isMobileApp = project.category.includes('Mobile App');

  return (
    <div
      className={`project-device-frame ${isMobileApp ? 'is-mobile-device' : 'is-laptop-device'}`}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {isMobileApp ? (
        <div className="device-phone">
          <span className="device-phone-btn-vol-up" aria-hidden="true" />
          <span className="device-phone-btn-vol-down" aria-hidden="true" />
          <span className="device-phone-btn-power" aria-hidden="true" />
          <div className="device-phone-body">
            <div className="device-phone-island" aria-hidden="true">
              <span className="device-phone-lens" />
            </div>
            <div className="device-phone-screen">
              <div className="device-phone-glare" aria-hidden="true" />
              <div className="device-phone-statusbar" aria-hidden="true">
                <span>9:41</span>
                <span className="device-phone-icons">
                  <svg width="13" height="9" viewBox="0 0 13 9" fill="currentColor">
                    <rect x="0" y="5" width="2" height="4" rx="0.5" />
                    <rect x="3.5" y="3.5" width="2" height="5.5" rx="0.5" />
                    <rect x="7" y="2" width="2" height="7" rx="0.5" />
                    <rect x="10.5" y="0" width="2" height="9" rx="0.5" />
                  </svg>
                  <svg width="16" height="9" viewBox="0 0 16 9" fill="none">
                    <rect x="0.5" y="0.5" width="13" height="8" rx="2" stroke="currentColor" strokeOpacity="0.6" />
                    <rect x="2" y="2" width="9" height="5" rx="1" fill="currentColor" />
                    <rect x="14.5" y="2.8" width="1.5" height="3.4" rx="0.7" fill="currentColor" fillOpacity="0.6" />
                  </svg>
                </span>
              </div>
              <div className="device-phone-media-wrap">
                <img
                  src={project.image}
                  alt={project.title}
                  className="device-phone-img"
                  width="640"
                  height="360"
                />
              </div>
              <div className="device-phone-app-meta" aria-hidden="true">
                <span className="device-phone-app-name">{project.title}</span>
                <span className="device-phone-app-tag">Mobile App</span>
              </div>
              <div className="device-phone-homebar" aria-hidden="true" />
            </div>
          </div>
        </div>
      ) : (
        <div className="device-laptop">
          <div className="device-laptop-lid">
            <div className="device-laptop-notch-top" aria-hidden="true">
              <span className="device-laptop-cam" />
            </div>
            <div className="device-laptop-screen">
              <div className="device-laptop-glare" aria-hidden="true" />
              <img
                src={project.image}
                alt={project.title}
                className="device-laptop-img"
                width="800"
                height="450"
              />
            </div>
          </div>
          <div className="device-laptop-base" aria-hidden="true">
            <div className="device-laptop-groove" />
          </div>
          <div className="device-laptop-shadow" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};

const renderProjectActions = (project) => {
  const hasLive = project.liveDemo && project.liveDemo !== '#';
  const hasGithub = project.github && project.github !== '#';
  const isUnderDevelopment = !hasLive && project.status === 'In Progress';

  if (!hasLive && !hasGithub && !isUnderDevelopment) return null;

  return (
    <div className="project-z-actions">
      {hasLive ? (
        <a
          href={project.liveDemo}
          target="_blank"
          rel="noopener noreferrer"
          className="project-z-btn-primary"
        >
          <span>Live Demo</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        isUnderDevelopment && (
          <button
            type="button"
            disabled
            className="project-z-btn-disabled"
            aria-label="Project is currently under development"
          >
            <Wrench size={14} aria-hidden="true" />
            <span>Under Development</span>
          </button>
        )
      )}
      {hasGithub && (
        <a
          href={project.github}
          target="_blank"
          rel="noopener noreferrer"
          className="project-z-btn-secondary"
        >
          <GithubIcon size={14} />
          <span>GitHub</span>
        </a>
      )}
    </div>
  );
};

const renderTechRow = (technologies) => (
  <div className="proj-opt1-tech" aria-label="Tech stack">
    {technologies.map((tech, idx) => {
      const info = getTechIconInfo(tech);
      return (
        <React.Fragment key={tech}>
          <span className="proj-opt1-tech-item">
            {info.type === 'devicon' ? (
              <img
                src={info.src}
                alt=""
                width="14"
                height="14"
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : info.icon === 'server' ? (
              <Server size={13} aria-hidden="true" />
            ) : info.icon === 'mail' ? (
              <Mail size={13} aria-hidden="true" />
            ) : (
              <Code2 size={13} aria-hidden="true" />
            )}
            <span>{tech}</span>
          </span>
          {idx < technologies.length - 1 && (
            <span className="proj-opt1-tech-sep" aria-hidden="true">/</span>
          )}
        </React.Fragment>
      );
    })}
  </div>
);

/**
 * Projects Section — Option 1: Split Architectural Index + Live Sticky Preview.
 * Desktop: All projects visible in a clean numbered index on the left; hovering
 * or clicking any row updates the sticky live device preview + details on the right.
 * Mobile: Clean expandable accordion rows so every project is scannable at a glance.
 */
export function Projects() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeIndex, setActiveIndex] = useState(0);

  const filteredProjects = projects.filter(
    (project) => activeCategory === 'All' || project.category.includes(activeCategory)
  );

  const safeIndex =
    filteredProjects.length > 0 ? Math.min(activeIndex, filteredProjects.length - 1) : 0;
  const currentProject = filteredProjects[safeIndex] || null;

  const getCategoryCount = (category) =>
    category === 'All'
      ? projects.length
      : projects.filter((p) => p.category.includes(category)).length;

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setActiveIndex(0);
  };

  const handleDeviceMouseMove = (e) => {
    if (window.matchMedia('(hover: none)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--dev-ry', `${(nx * 6.5).toFixed(2)}deg`);
    el.style.setProperty('--dev-rx', `${(-ny * 5.5).toFixed(2)}deg`);
  };

  const handleDeviceMouseLeave = (e) => {
    const el = e.currentTarget;
    el.style.setProperty('--dev-ry', '0deg');
    el.style.setProperty('--dev-rx', '0deg');
  };

  return (
    <section id="projects" className="section projects-section" aria-labelledby="projects-heading">
      <div className="container">
        <header className="section-header projects-header">
          <h2 id="projects-heading" className="section-title">
            Projects
          </h2>
          <p className="section-subtitle">
            Featured web, mobile, and engineering systems built for production.
          </p>
        </header>

        {/* Minimalist Underline Filter Tabs */}
        <div className="proj-tabs-bar" role="tablist" aria-label="Filter projects by category">
          {projectCategories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`proj-tab-link ${isActive ? 'is-active' : ''}`}
                onClick={() => handleCategoryChange(category)}
              >
                <span>{category}</span>
                <sup className="proj-tab-sup">{getCategoryCount(category)}</sup>
              </button>
            );
          })}
        </div>

        {/* Option 1: Split Architectural Index + Sticky Live Preview */}
        {currentProject ? (
          <AnimateOnScroll animation="fade-up" delay={40}>
            <div className="proj-opt1-layout" role="tabpanel">
              {/* Left: Full Numbered Project Index */}
              <div className="proj-index-list" role="list" aria-label="Project list">
                {filteredProjects.map((project, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <div
                      key={project.id}
                      role="listitem"
                      className={`proj-index-item ${isActive ? 'is-active' : ''}`}
                    >
                      <button
                        type="button"
                        className="proj-index-trigger"
                        aria-expanded={isActive}
                        onMouseEnter={() => {
                          if (!window.matchMedia('(hover: none)').matches) {
                            setActiveIndex(idx);
                          }
                        }}
                        onFocus={() => setActiveIndex(idx)}
                        onClick={() => setActiveIndex(idx)}
                      >
                        <span className="proj-index-num">
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <span className="proj-index-main">
                          <span className="proj-index-title">{project.title}</span>
                          <span className="proj-index-sub">
                            {project.category[0]}
                            {project.timeline ? ` · ${project.timeline}` : ''}
                          </span>
                        </span>

                        <span className="proj-index-right">
                          <span className="proj-index-status">{project.status}</span>
                          <ArrowUpRight className="proj-index-arrow" size={16} aria-hidden="true" />
                          <ChevronDown className="proj-index-chevron" size={16} aria-hidden="true" />
                        </span>
                      </button>

                      {/* Mobile-only inline accordion preview */}
                      {isActive && (
                        <div className="proj-mobile-panel">
                          <div className="proj-mobile-device">
                            {renderDevicePreview(project, handleDeviceMouseMove, handleDeviceMouseLeave)}
                          </div>
                          <p className="proj-opt1-desc">{project.description}</p>
                          {renderTechRow(project.technologies)}
                          {renderProjectActions(project)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Right: Desktop Sticky Live Preview Stage */}
              <aside className="proj-preview-stage" aria-live="polite">
                <article key={currentProject.id} className="proj-preview-content">
                  <div className="proj-preview-device">
                    {renderDevicePreview(currentProject, handleDeviceMouseMove, handleDeviceMouseLeave)}
                  </div>

                  <div className="proj-preview-body">
                    <div className="proj-preview-meta">
                      <span>
                        {String(safeIndex + 1).padStart(2, '0')} /{' '}
                        {String(filteredProjects.length).padStart(2, '0')}
                      </span>
                      {currentProject.role && (
                        <>
                          <span className="proj-preview-sep" aria-hidden="true">/</span>
                          <span>{currentProject.role}</span>
                        </>
                      )}
                    </div>

                    <h3 className="proj-preview-title">{currentProject.title}</h3>
                    <p className="proj-opt1-desc">{currentProject.description}</p>
                    {renderTechRow(currentProject.technologies)}
                    {renderProjectActions(currentProject)}
                  </div>
                </article>
              </aside>
            </div>
          </AnimateOnScroll>
        ) : (
          <div className="no-projects">
            <p>No projects matched this category.</p>
          </div>
        )}
      </div>
    </section>
  );
}
