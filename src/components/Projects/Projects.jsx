import React, { useState, useEffect } from 'react';
import {
  ExternalLink,
  ArrowUpRight,
  Wrench,
  X,
  Code2,
  Server,
  Mail,
} from 'lucide-react';
import { projects, projectCategories } from '../../data/projects';
import { AnimateOnScroll } from '../shared/AnimateOnScroll';
import './Projects.css';

const GithubIcon = ({ size = 14 }) => (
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

const getWindowLabel = (project) => {
  if (project.category.includes('Mobile App')) return 'mobile-app';
  if (project.liveDemo && project.liveDemo !== '#') {
    try {
      return new URL(project.liveDemo).hostname.replace(/^www\./, '');
    } catch {
      return project.category[0].toLowerCase();
    }
  }
  return project.status === 'In Progress' ? 'in-development' : 'web-app';
};

const renderTechIcon = (tech, size = 15) => {
  const info = getTechIconInfo(tech);
  if (info.type === 'devicon') {
    return (
      <img
        src={info.src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }
  if (info.icon === 'server') return <Server size={size - 1} aria-hidden="true" />;
  if (info.icon === 'mail') return <Mail size={size - 1} aria-hidden="true" />;
  return <Code2 size={size - 1} aria-hidden="true" />;
};

const getCardSpanClass = (idx, total) => {
  if (total === 1) return 'is-span-single';
  if (total === 2 || total === 4) return 'is-span-half';
  if (total === 5) return idx < 2 ? 'is-span-half' : 'is-span-third';
  if (total === 7) return idx < 2 || idx >= 5 ? 'is-span-half' : 'is-span-third';
  if (total % 3 === 1 && idx === total - 1) return 'is-span-full';
  if (total % 3 === 2 && idx >= total - 2) return 'is-span-half';
  return 'is-span-third';
};

/**
 * Projects Section: Balanced Visual Card Grid (zero orphan gaps across all
 * category counts) with Minimalist Browser/App Window Frames + Case Study Drawer.
 */
export function Projects() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    if (!selectedProject) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedProject]);

  const filteredProjects = projects.filter(
    (project) => activeCategory === 'All' || project.category.includes(activeCategory)
  );

  const getCategoryCount = (category) =>
    category === 'All'
      ? projects.length
      : projects.filter((p) => p.category.includes(category)).length;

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

        {/* Minimalist Underline Category Filter Bar */}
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
                onClick={() => setActiveCategory(category)}
              >
                <span>{category}</span>
                <sup className="proj-tab-sup">{getCategoryCount(category)}</sup>
              </button>
            );
          })}
        </div>

        {/* Balanced Zero-Orphan Visual Grid (2-3-2 for 7 items, flush for all counts) */}
        {filteredProjects.length > 0 ? (
          <div
            key={activeCategory}
            className={`proj-grid ${filteredProjects.length === 1 ? 'is-single' : ''} ${filteredProjects.length % 2 === 1 && filteredProjects.length > 1 ? 'is-odd-total' : ''}`}
            role="tabpanel"
          >
            {filteredProjects.map((project, idx) => {
              const isMobileApp = project.category.includes('Mobile App');
              const hasLive = project.liveDemo && project.liveDemo !== '#';
              const hasGithub = project.github && project.github !== '#';
              const isUnderDev = !hasLive && project.status === 'In Progress';
              const spanClass = getCardSpanClass(idx, filteredProjects.length);

              return (
                <AnimateOnScroll
                  key={project.id}
                  animation="fade-up"
                  delay={Math.min(idx * 45, 180)}
                  className={`proj-grid-slot ${spanClass}`}
                >
                  <article className="proj-card">
                    {/* Minimalist Browser / App Window Frame */}
                    <button
                      type="button"
                      className="proj-card-window"
                      onClick={() => setSelectedProject(project)}
                      aria-label={`Inspect ${project.title} details`}
                    >
                      <div className="proj-window-bar" aria-hidden="true">
                        <span className="proj-window-dots">
                          <span />
                          <span />
                          <span />
                        </span>
                        <span className="proj-window-url">{getWindowLabel(project)}</span>
                      </div>

                      <div className={`proj-window-viewport ${isMobileApp ? 'is-contain' : ''}`}>
                        <img
                          src={project.image}
                          alt={project.title}
                          width="640"
                          height="400"
                          loading={idx < 3 ? 'eager' : 'lazy'}
                        />
                        <span className="proj-window-hover-tag" aria-hidden="true">
                          <span>Inspect</span>
                          <ArrowUpRight size={13} />
                        </span>
                      </div>
                    </button>

                    {/* Minimal, Scannable Card Body */}
                    <div className="proj-card-body">
                      <div className="proj-card-head">
                        <button
                          type="button"
                          className="proj-card-title-btn"
                          onClick={() => setSelectedProject(project)}
                        >
                          <h3 className="proj-card-title">{project.title}</h3>
                        </button>
                        {project.timeline && (
                          <span className="proj-card-year">{project.timeline}</span>
                        )}
                      </div>

                      <p className="proj-card-sub">{project.subtitle}</p>

                      <div className="proj-card-foot">
                        <div className="proj-card-icons" aria-label="Technologies used">
                          {project.technologies.slice(0, 4).map((tech) => (
                            <span key={tech} className="proj-card-tech-icon" title={tech}>
                              {renderTechIcon(tech, 15)}
                            </span>
                          ))}
                        </div>

                        <div className="proj-card-actions">
                          {hasLive ? (
                            <a
                              href={project.liveDemo}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="proj-card-action-link"
                              title="Open Live Demo"
                              aria-label={`Open ${project.title} Live Demo`}
                            >
                              <span>Live</span>
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          ) : isUnderDev ? (
                            <span
                              className="proj-card-status-tag"
                              title="Currently under development"
                            >
                              <Wrench size={11} aria-hidden="true" />
                              <span>In Dev</span>
                            </span>
                          ) : null}

                          {hasGithub && (
                            <a
                              href={project.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="proj-card-icon-btn"
                              title="View GitHub Repository"
                              aria-label={`View ${project.title} on GitHub`}
                            >
                              <GithubIcon size={14} />
                            </a>
                          )}

                          <button
                            type="button"
                            className="proj-card-icon-btn"
                            onClick={() => setSelectedProject(project)}
                            title="View Case Study"
                            aria-label={`View ${project.title} Case Study`}
                          >
                            <ArrowUpRight size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                </AnimateOnScroll>
              );
            })}
          </div>
        ) : (
          <div className="proj-empty">
            <p>No projects matched this category.</p>
          </div>
        )}
      </div>

      {/* Clean Slide-Over Case Study Drawer */}
      {selectedProject && (
        <div
          className="proj-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="proj-drawer-title"
          onClick={() => setSelectedProject(null)}
        >
          <div className="proj-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="proj-drawer-top">
              <span className="proj-drawer-meta">
                <span>{selectedProject.category[0]}</span>
                <span aria-hidden="true">/</span>
                <span>{selectedProject.status}</span>
                {selectedProject.timeline && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span>{selectedProject.timeline}</span>
                  </>
                )}
              </span>

              <button
                type="button"
                className="proj-drawer-close"
                onClick={() => setSelectedProject(null)}
                aria-label="Close case study"
              >
                <X size={18} />
              </button>
            </div>

            <div className="proj-drawer-scroll">
              <div className="proj-drawer-window">
                <div className="proj-window-bar" aria-hidden="true">
                  <span className="proj-window-dots">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="proj-window-url">{getWindowLabel(selectedProject)}</span>
                </div>
                <div
                  className={`proj-drawer-viewport ${selectedProject.category.includes('Mobile App') ? 'is-contain' : ''}`}
                >
                  <img
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    width="800"
                    height="500"
                  />
                </div>
              </div>

              <div className="proj-drawer-header">
                <h3 id="proj-drawer-title" className="proj-drawer-title">
                  {selectedProject.title}
                </h3>
                <p className="proj-drawer-role">{selectedProject.role}</p>
              </div>

              <p className="proj-drawer-desc">{selectedProject.description}</p>

              <div className="proj-drawer-actions">
                {selectedProject.liveDemo && selectedProject.liveDemo !== '#' ? (
                  <a
                    href={selectedProject.liveDemo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="proj-btn-primary"
                  >
                    <span>Live Demo</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                ) : (
                  selectedProject.status === 'In Progress' && (
                    <button
                      type="button"
                      disabled
                      className="proj-btn-disabled"
                    >
                      <Wrench size={14} aria-hidden="true" />
                      <span>Under Development</span>
                    </button>
                  )
                )}

                {selectedProject.github && selectedProject.github !== '#' && (
                  <a
                    href={selectedProject.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="proj-btn-secondary"
                  >
                    <GithubIcon size={14} />
                    <span>GitHub</span>
                  </a>
                )}
              </div>

              <div className="proj-drawer-section">
                <span className="proj-drawer-label">Tech Stack</span>
                <div className="proj-drawer-tech">
                  {selectedProject.technologies.map((tech, idx) => (
                    <React.Fragment key={tech}>
                      <span className="proj-drawer-tech-item">
                        {renderTechIcon(tech, 14)}
                        <span>{tech}</span>
                      </span>
                      {idx < selectedProject.technologies.length - 1 && (
                        <span className="proj-drawer-tech-sep" aria-hidden="true">/</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {selectedProject.challenge && (
                <div className="proj-drawer-section">
                  <span className="proj-drawer-label">Challenge</span>
                  <p className="proj-drawer-text">{selectedProject.challenge}</p>
                </div>
              )}

              {selectedProject.solution && (
                <div className="proj-drawer-section">
                  <span className="proj-drawer-label">Solution</span>
                  <p className="proj-drawer-text">{selectedProject.solution}</p>
                </div>
              )}

              {selectedProject.features?.length > 0 && (
                <div className="proj-drawer-section">
                  <span className="proj-drawer-label">Key Capabilities</span>
                  <ul className="proj-drawer-list">
                    {selectedProject.features.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
