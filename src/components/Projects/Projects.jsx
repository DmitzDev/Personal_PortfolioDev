import React, { useState, useEffect, useRef } from 'react';
import {
  ExternalLink,
  Wrench,
  X,
  Code2,
  Server,
  Mail,
  ChevronLeft,
  ChevronRight,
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
 * Projects Section: Open-Canvas Hardware Stage + Interactive Project Rail.
 * Zero vertical bloat, keeps the custom MacBook Pro / iPhone hardware mockups,
 * exposes all project names visibly in a clean bottom rail, and includes a
 * monochrome slide-over Case Study drawer.
 */
export function Projects() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDir, setSlideDir] = useState('next');
  const [selectedProject, setSelectedProject] = useState(null);
  const touchStartX = useRef(null);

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
    setSlideDir('next');
  };

  const handleJumpTo = (idx) => {
    if (idx === safeIndex) return;
    setSlideDir(idx > safeIndex ? 'next' : 'prev');
    setActiveIndex(idx);
  };

  const handlePrev = () => {
    if (filteredProjects.length <= 1) return;
    setSlideDir('prev');
    setActiveIndex((prev) => (prev - 1 + filteredProjects.length) % filteredProjects.length);
  };

  const handleNext = () => {
    if (filteredProjects.length <= 1) return;
    setSlideDir('next');
    setActiveIndex((prev) => (prev + 1) % filteredProjects.length);
  };

  const handleDeviceMouseMove = (e) => {
    if (window.matchMedia('(hover: none)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--dev-ry', `${(nx * 7).toFixed(2)}deg`);
    el.style.setProperty('--dev-rx', `${(-ny * 5.5).toFixed(2)}deg`);
  };

  const handleDeviceMouseLeave = (e) => {
    const el = e.currentTarget;
    el.style.setProperty('--dev-ry', '0deg');
    el.style.setProperty('--dev-rx', '0deg');
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  const renderPrimaryAction = (project) => {
    const hasLive = project.liveDemo && project.liveDemo !== '#';
    const isUnderDev = !hasLive && project.status === 'In Progress';

    if (hasLive) {
      return (
        <a
          href={project.liveDemo}
          target="_blank"
          rel="noopener noreferrer"
          className="project-z-btn-primary"
        >
          <span>Live Demo</span>
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      );
    }

    if (isUnderDev) {
      return (
        <button
          type="button"
          disabled
          className="project-z-btn-disabled"
          aria-label="Project is currently under development"
        >
          <Wrench size={14} aria-hidden="true" />
          <span>Under Development</span>
        </button>
      );
    }

    return null;
  };

  const isMobileApp = currentProject?.category.includes('Mobile App');
  const hasGithub = currentProject?.github && currentProject.github !== '#';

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

        {/* Open-Canvas Hardware Stage + Interactive Project Rail */}
        {currentProject ? (
          <AnimateOnScroll animation="fade-up" delay={30}>
            <div
              className="projects-stage-wrap"
              role="tabpanel"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <article
                key={currentProject.id}
                className={`project-z-row project-stage-card is-dir-${slideDir}`}
              >
                {/* Left: Custom MacBook Pro / iPhone Hardware Mockup */}
                <div
                  className={`project-device-frame ${isMobileApp ? 'is-mobile-device' : 'is-laptop-device'}`}
                  onMouseMove={handleDeviceMouseMove}
                  onMouseLeave={handleDeviceMouseLeave}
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
                              src={currentProject.image}
                              alt={currentProject.title}
                              className="device-phone-img"
                              width="336"
                              height="336"
                            />
                          </div>
                          <div className="device-phone-app-meta" aria-hidden="true">
                            <span className="device-phone-app-name">{currentProject.title}</span>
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
                            src={currentProject.image}
                            alt={currentProject.title}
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

                {/* Right: Open-Canvas Editorial Details */}
                <div className="proj-stage-details">
                  <div className="proj-stage-meta">
                    <span className="proj-stage-count">
                      {String(safeIndex + 1).padStart(2, '0')} / {String(filteredProjects.length).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentProject.category[0]}</span>
                    {currentProject.timeline && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{currentProject.timeline}</span>
                      </>
                    )}
                  </div>

                  <h3 className="proj-stage-title">{currentProject.title}</h3>
                  <p className="proj-stage-sub">{currentProject.subtitle}</p>
                  <p className="proj-opt1-desc">{currentProject.description}</p>

                  {renderTechInline(currentProject.technologies)}

                  <div className="project-z-actions">
                    {renderPrimaryAction(currentProject)}
                    {hasGithub && (
                      <a
                        href={currentProject.github}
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
                      onClick={() => setSelectedProject(currentProject)}
                    >
                      Case Study →
                    </button>
                  </div>
                </div>
              </article>

              {/* Interactive Named Project Rail (All project names visible at a glance) */}
              {filteredProjects.length > 1 && (
                <nav className="proj-rail-wrap" aria-label="Select project">
                  <button
                    type="button"
                    className="proj-rail-arrow"
                    onClick={handlePrev}
                    aria-label="Previous project"
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>

                  <div className="proj-rail-track" role="tablist">
                    {filteredProjects.map((project, idx) => {
                      const isActive = idx === safeIndex;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`proj-rail-item ${isActive ? 'is-active' : ''}`}
                          onClick={() => handleJumpTo(idx)}
                        >
                          <span className="proj-rail-num">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="proj-rail-name">{project.title}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="proj-rail-arrow"
                    onClick={handleNext}
                    aria-label="Next project"
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </nav>
              )}
            </div>
          </AnimateOnScroll>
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
                  className={selectedProject.category.includes('Mobile App') ? 'is-contain' : ''}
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
                {renderPrimaryAction(selectedProject)}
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
