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

const renderTechInline = (technologies) => (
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
 * Projects Section — Option 2: Asymmetric Editorial Bento Showcase.
 * 1 wide flagship project on top + clean 2-column visual gallery below (zero
 * boxy card walls), plus a clean monochrome Case Study slide-over drawer.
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

  const flagshipProject = filteredProjects[0] || null;
  const gridProjects = filteredProjects.slice(1);

  const getCategoryCount = (category) =>
    category === 'All'
      ? projects.length
      : projects.filter((p) => p.category.includes(category)).length;

  const renderPrimaryAction = (project, compact = false) => {
    const hasLive = project.liveDemo && project.liveDemo !== '#';
    const isUnderDev = !hasLive && project.status === 'In Progress';

    if (hasLive) {
      return (
        <a
          href={project.liveDemo}
          target="_blank"
          rel="noopener noreferrer"
          className={compact ? 'proj-bento-link is-primary' : 'project-z-btn-primary'}
        >
          <span>Live Demo</span>
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      );
    }

    if (isUnderDev) {
      return (
        <span className={compact ? 'proj-bento-link is-disabled' : 'project-z-btn-disabled'}>
          <Wrench size={13} aria-hidden="true" />
          <span>Under Development</span>
        </span>
      );
    }

    return null;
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
                onClick={() => setActiveCategory(category)}
              >
                <span>{category}</span>
                <sup className="proj-tab-sup">{getCategoryCount(category)}</sup>
              </button>
            );
          })}
        </div>

        {flagshipProject ? (
          <div key={activeCategory} className="proj-bento-wrap" role="tabpanel">
            {/* 1. Flagship Wide Editorial Feature */}
            <AnimateOnScroll animation="fade-up" delay={30}>
              <article className="proj-flagship">
                <button
                  type="button"
                  className="proj-bento-media proj-flagship-media"
                  onClick={() => setSelectedProject(flagshipProject)}
                  aria-label={`Inspect ${flagshipProject.title} case study`}
                >
                  <img
                    src={flagshipProject.image}
                    alt={flagshipProject.title}
                    width="960"
                    height="600"
                    loading="eager"
                  />
                  <span className="proj-media-cta" aria-hidden="true">
                    <span>Case Study</span>
                    <ArrowUpRight size={14} />
                  </span>
                </button>

                <div className="proj-flagship-body">
                  <div className="proj-bento-meta">
                    <span>Featured</span>
                    <span aria-hidden="true">/</span>
                    <span>{flagshipProject.category[0]}</span>
                    {flagshipProject.timeline && (
                      <>
                        <span aria-hidden="true">/</span>
                        <span>{flagshipProject.timeline}</span>
                      </>
                    )}
                  </div>

                  <h3 className="proj-flagship-title">{flagshipProject.title}</h3>
                  <p className="proj-flagship-sub">{flagshipProject.subtitle}</p>
                  <p className="proj-opt1-desc">{flagshipProject.description}</p>

                  {renderTechInline(flagshipProject.technologies)}

                  <div className="project-z-actions">
                    {renderPrimaryAction(flagshipProject, false)}
                    {flagshipProject.github && flagshipProject.github !== '#' && (
                      <a
                        href={flagshipProject.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-z-btn-secondary"
                      >
                        <GithubIcon size={14} />
                        <span>GitHub</span>
                      </a>
                    )}
                    <button
                      type="button"
                      className="proj-bento-text-btn"
                      onClick={() => setSelectedProject(flagshipProject)}
                    >
                      Details →
                    </button>
                  </div>
                </div>
              </article>
            </AnimateOnScroll>

            {/* 2. Clean 2-Column Editorial Gallery Grid */}
            {gridProjects.length > 0 && (
              <div className="proj-bento-grid">
                {gridProjects.map((project, idx) => {
                  const hasGithub = project.github && project.github !== '#';
                  return (
                    <AnimateOnScroll key={project.id} animation="fade-up" delay={Math.min(idx * 55, 180)}>
                      <article className="proj-bento-item">
                        <button
                          type="button"
                          className="proj-bento-media"
                          onClick={() => setSelectedProject(project)}
                          aria-label={`Inspect ${project.title} case study`}
                        >
                          <img
                            src={project.image}
                            alt={project.title}
                            width="640"
                            height="400"
                            loading="lazy"
                          />
                          <span className="proj-media-cta" aria-hidden="true">
                            <span>Case Study</span>
                            <ArrowUpRight size={14} />
                          </span>
                        </button>

                        <div className="proj-bento-info">
                          <div className="proj-bento-head">
                            <h3 className="proj-bento-title">{project.title}</h3>
                            <span className="proj-bento-year">
                              {project.category[0]}
                              {project.timeline ? ` · ${project.timeline}` : ''}
                            </span>
                          </div>

                          <p className="proj-bento-sub">{project.subtitle}</p>

                          <div className="proj-bento-links">
                            {renderPrimaryAction(project, true)}
                            {hasGithub && (
                              <a
                                href={project.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="proj-bento-link"
                              >
                                <GithubIcon size={13} />
                                <span>GitHub</span>
                              </a>
                            )}
                            <button
                              type="button"
                              className="proj-bento-link"
                              onClick={() => setSelectedProject(project)}
                            >
                              <span>Case Study</span>
                              <ArrowUpRight size={13} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    </AnimateOnScroll>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="no-projects">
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
              <span className="proj-bento-meta">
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
              <div className="proj-drawer-media">
                <img
                  src={selectedProject.image}
                  alt={selectedProject.title}
                  width="800"
                  height="500"
                />
              </div>

              <h3 id="proj-drawer-title" className="proj-drawer-title">
                {selectedProject.title}
              </h3>
              <p className="proj-drawer-role">{selectedProject.role}</p>
              <p className="proj-opt1-desc">{selectedProject.description}</p>

              <div className="project-z-actions">
                {renderPrimaryAction(selectedProject, false)}
                {selectedProject.github && selectedProject.github !== '#' && (
                  <a
                    href={selectedProject.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-z-btn-secondary"
                  >
                    <GithubIcon size={14} />
                    <span>GitHub</span>
                  </a>
                )}
              </div>

              <div className="proj-drawer-section">
                <span className="proj-drawer-label">Tech Stack</span>
                {renderTechInline(selectedProject.technologies)}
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
