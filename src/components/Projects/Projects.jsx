import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ArrowUpRight,
  Wrench,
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

const getPrimaryTag = (project) => {
  if (project.category.includes('Mobile App')) return 'Mobile App';
  if (project.category.includes('Web Applications')) return 'Web App';
  return project.category[0] || 'Project';
};

const getCleanHost = (url) => {
  if (!url || url === '#') return '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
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
 * Projects Section: Editorial Gallery Showcase with GPU-Sliding Segmented Tabs,
 * Balanced Zero-Orphan Grid (2-3-2 for 7 items), Framed Full-Bleed Previews,
 * and Interactive Mobile Snap Pagination.
 */
export function Projects() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeSlide, setActiveSlide] = useState(0);
  const tabsTrackRef = useRef(null);
  const tabButtonRefs = useRef({});
  const gridRef = useRef(null);
  const [tabSlider, setTabSlider] = useState({ x: 0, y: 0, width: 0, height: 0, ready: false });

  const filteredProjects = projects.filter(
    (project) => activeCategory === 'All' || project.category.includes(activeCategory)
  );

  const updateTabSlider = useCallback(() => {
    const track = tabsTrackRef.current;
    const activeBtn = tabButtonRefs.current[activeCategory];
    if (!track || !activeBtn) return;

    const trackRect = track.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    setTabSlider({
      x: btnRect.left - trackRect.left + track.scrollLeft,
      y: btnRect.top - trackRect.top + track.scrollTop,
      width: btnRect.width,
      height: btnRect.height,
      ready: true,
    });
  }, [activeCategory]);

  useEffect(() => {
    updateTabSlider();
    const raf = requestAnimationFrame(updateTabSlider);
    const onResize = () => updateTabSlider();
    window.addEventListener('resize', onResize, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateTabSlider).catch(() => {});
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [updateTabSlider]);

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setActiveSlide(0);

    const btn = tabButtonRefs.current[category];
    if (btn && typeof btn.scrollIntoView === 'function' && window.innerWidth <= 900) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleGridScroll = useCallback(() => {
    const grid = gridRef.current;
    if (!grid || !grid.clientWidth) return;
    const idx = Math.round(grid.scrollLeft / grid.clientWidth);
    const clamped = Math.max(0, Math.min(filteredProjects.length - 1, idx));
    setActiveSlide((prev) => (prev === clamped ? prev : clamped));
  }, [filteredProjects.length]);

  const scrollToSlide = (idx) => {
    const grid = gridRef.current;
    if (!grid) return;
    const slot = grid.children[idx];
    if (slot && typeof slot.scrollIntoView === 'function') {
      slot.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    setActiveSlide(idx);
  };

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

        {/* Segmented Category Filter Bar with GPU-Sliding Active Pill */}
        <div className="proj-tabs-bar">
          <div
            ref={tabsTrackRef}
            className="proj-tabs-track"
            role="tablist"
            aria-label="Filter projects by category"
          >
            <span
              className={`proj-tab-slider ${tabSlider.ready ? 'is-ready' : ''}`}
              aria-hidden="true"
              style={{
                width: `${tabSlider.width}px`,
                height: `${tabSlider.height}px`,
                transform: `translate3d(${tabSlider.x}px, ${tabSlider.y}px, 0)`,
              }}
            />
            {projectCategories.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  ref={(el) => {
                    if (el) tabButtonRefs.current[category] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`proj-tab-link ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleCategoryChange(category)}
                >
                  <span>{category}</span>
                  <span className="proj-tab-count">{getCategoryCount(category)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Balanced Zero-Orphan Editorial Showcase Grid (2-3-2 for 7 items) */}
        {filteredProjects.length > 0 ? (
          <div
            ref={gridRef}
            key={activeCategory}
            onScroll={handleGridScroll}
            className={`proj-grid ${filteredProjects.length === 1 ? 'is-single' : ''} ${filteredProjects.length % 2 === 1 && filteredProjects.length > 1 ? 'is-odd-total' : ''}`}
            role="tabpanel"
          >
            {filteredProjects.map((project, idx) => {
              const isMobileApp = project.category.includes('Mobile App');
              const hasLive = Boolean(project.liveDemo && project.liveDemo !== '#');
              const hasGithub = Boolean(project.github && project.github !== '#');
              const isUnderDev = !hasLive && project.status === 'In Progress';
              const spanClass = getCardSpanClass(idx, filteredProjects.length);
              const primaryHref = hasLive ? project.liveDemo : hasGithub ? project.github : null;
              const hostLabel = getCleanHost(project.liveDemo);

              const PreviewMedia = (
                <>
                  <img
                    src={project.image}
                    alt={project.title}
                    width="640"
                    height="400"
                    loading={idx < 3 ? 'eager' : 'lazy'}
                  />
                  {primaryHref && (
                    <span className="proj-preview-cta" aria-hidden="true">
                      <span>{hasLive ? hostLabel || 'Visit Live' : 'View Source'}</span>
                      <ArrowUpRight size={13} />
                    </span>
                  )}
                </>
              );

              return (
                <AnimateOnScroll
                  key={project.id}
                  animation="fade-up"
                  delay={Math.min(idx * 45, 180)}
                  className={`proj-grid-slot ${spanClass}`}
                >
                  <article className="proj-card">
                    {/* Framed Full-Bleed Visual Showcase */}
                    <div className="proj-card-media-wrap">
                      {primaryHref ? (
                        <a
                          href={primaryHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`proj-card-media ${isMobileApp ? 'is-contain' : ''}`}
                          aria-label={hasLive ? `Open ${project.title} live site` : `Open ${project.title} repository`}
                        >
                          {PreviewMedia}
                        </a>
                      ) : (
                        <div className={`proj-card-media ${isMobileApp ? 'is-contain' : ''}`}>
                          {PreviewMedia}
                        </div>
                      )}
                    </div>

                    {/* Clean Editorial Card Body */}
                    <div className="proj-card-body">
                      <div className="proj-card-meta">
                        <span className="proj-card-category">
                          <span>{getPrimaryTag(project)}</span>
                          {isUnderDev && (
                            <span className="proj-card-dev-pill">
                              <Wrench size={10} aria-hidden="true" />
                              <span>In Dev</span>
                            </span>
                          )}
                        </span>
                        {project.timeline && (
                          <span className="proj-card-year">{project.timeline}</span>
                        )}
                      </div>

                      <h3 className="proj-card-title">{project.title}</h3>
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
                          {hasGithub && (
                            <a
                              href={project.github}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="proj-btn-ghost"
                              title="View GitHub Repository"
                              aria-label={`View ${project.title} source code on GitHub`}
                            >
                              <GithubIcon size={13} />
                              <span>Code</span>
                            </a>
                          )}

                          {hasLive && (
                            <a
                              href={project.liveDemo}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="proj-btn-primary"
                              title="Open Live Demo"
                              aria-label={`Open ${project.title} Live Demo`}
                            >
                              <span>Live</span>
                              <ArrowUpRight size={13} className="proj-btn-arrow" aria-hidden="true" />
                            </a>
                          )}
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

        {/* Mobile Interactive Carousel Pagination */}
        {filteredProjects.length > 1 && (
          <div className="proj-mobile-pager" aria-label="Project carousel pagination">
            <div className="proj-mobile-dots" role="tablist">
              {filteredProjects.map((project, idx) => (
                <button
                  key={project.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  aria-label={`Go to ${project.title}`}
                  className={`proj-mobile-dot ${activeSlide === idx ? 'is-active' : ''}`}
                  onClick={() => scrollToSlide(idx)}
                />
              ))}
            </div>
            <span className="proj-mobile-counter" aria-hidden="true">
              {String(activeSlide + 1).padStart(2, '0')} / {String(filteredProjects.length).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
