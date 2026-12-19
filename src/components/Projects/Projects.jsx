import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  Server,
  Mail,
  Lock,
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

/* Visual art direction per project asset so every thumbnail fits its natural ratio */
const PROJECT_STAGE_META = {
  1: { kind: 'brand' },
  2: { kind: 'browser', route: 'mitch-dev-blog.web.app' },
  3: { kind: 'browser', route: 'naruto-monopoly-mitchdev.web.app' },
  4: { kind: 'emblem', accent: 'cobalt', caption: 'Social Platform' },
  5: { kind: 'browser', route: 'mitchdevportfolio.vercel.app' },
  6: { kind: 'appicon', accent: 'gasgo', caption: 'React Native · LPG Delivery' },
  7: { kind: 'browser', route: 'inventech // thesis-kiosk' },
};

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

const getUniqueTechItems = (technologies, dedupeIcons = true, limit = 4) => {
  if (!dedupeIcons) return technologies.slice(0, limit);
  const seen = new Set();
  const out = [];
  for (const tech of technologies) {
    const info = getTechIconInfo(tech);
    const key = info.type === 'devicon' ? info.src : `lucide:${info.icon}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tech);
    if (out.length >= limit) break;
  }
  return out;
};
const getShortTechName = (tech) => {
  const t = tech.toLowerCase();
  if (t.includes('react native')) return 'React Native';
  if (t.includes('javascript')) return 'JavaScript';
  if (t.includes('firebase firestore')) return 'Firestore';
  if (t.includes('firebase auth')) return 'Firebase Auth';
  if (t.includes('html5 print')) return 'Print API';
  if (t.includes('css3') || t.includes('modern css') || t.includes('custom css')) return 'CSS';
  if (t.includes('state management')) return 'State Engine';
  return tech;
};

const getPrimaryTag = (project) => {
  if (project.category.includes('Mobile App')) return 'Mobile App';
  if (project.category.includes('Web Applications')) return 'Web App';
  return project.category[0] || 'Project';
};

const getStatusInfo = (project, hasLive) => {
  if (hasLive) return { label: 'Live', tone: 'live' };
  if (project.status === 'In Progress') return { label: 'In Dev', tone: 'dev' };
  if (project.status === 'Maintenance') return { label: 'Active', tone: 'active' };
  return { label: 'Shipped', tone: 'live' };
};

const getCleanHost = (url, fallback) => {
  if (!url || url === '#') return fallback || '';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return fallback || '';
  }
};

const parseHighlights = (metrics) => {
  if (!metrics) return [];
  return metrics
    .split('•')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
};

const renderTechIcon = (tech, size = 14) => {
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

/**
 * Ensures zero trailing orphans ("zero bungi") for EVERY category count:
 * - 1 item: centered flagship split showcase
 * - 2 items: balanced 2-column row
 * - 3 items: 1 flagship split + 2-column row
 * - 4 items: balanced 2x2 grid
 * - 5 items: 1 flagship split + 2x2 grid
 * - 6 items: balanced 2x3 grid
 * - 7 items: 1 flagship split + 2x3 grid
 */
const isSpotlightCard = (idx, total) => {
  if (idx !== 0) return false;
  return total === 1 || (total >= 3 && total % 2 === 1);
};

function ProjectStage({ project, isSpotlight, priorityLoad }) {
  const meta = PROJECT_STAGE_META[project.id] || { kind: 'browser' };
  const hasLive = Boolean(project.liveDemo && project.liveDemo !== '#');
  const hasGithub = Boolean(project.github && project.github !== '#');
  const primaryHref = hasLive ? project.liveDemo : hasGithub ? project.github : null;
  const hostLabel = getCleanHost(project.liveDemo, meta.route);

  const stageContent =
    meta.kind === 'brand' ? (
      <div className="proj-brand-stage">
        <img
          src={project.image}
          alt={project.title}
          width="1280"
          height="720"
          loading={priorityLoad ? 'eager' : 'lazy'}
        />
      </div>
    ) : meta.kind === 'emblem' ? (
      <div className={`proj-pedestal proj-pedestal-${meta.accent}`}>
        <div className="proj-pedestal-grid" aria-hidden="true" />
        <div className="proj-pedestal-disc">
          <img
            src={project.image}
            alt={project.title}
            width="480"
            height="300"
            loading={priorityLoad ? 'eager' : 'lazy'}
          />
        </div>
        {meta.caption && <span className="proj-pedestal-caption">{meta.caption}</span>}
      </div>
    ) : meta.kind === 'appicon' ? (
      <div className={`proj-pedestal proj-pedestal-${meta.accent}`}>
        <div className="proj-pedestal-glow" aria-hidden="true" />
        <div className="proj-pedestal-appicon">
          <img
            src={project.image}
            alt={project.title}
            width="336"
            height="336"
            loading={priorityLoad ? 'eager' : 'lazy'}
          />
        </div>
        {meta.caption && <span className="proj-pedestal-caption">{meta.caption}</span>}
      </div>
    ) : (
      <div className="proj-browser">
        <div className="proj-browser-bar" aria-hidden="true">
          <div className="proj-browser-dots">
            <span />
            <span />
            <span />
          </div>
          <div className="proj-browser-address">
            {hasLive && <Lock size={9} className="proj-browser-lock" />}
            <span>{hostLabel || project.title.toLowerCase()}</span>
          </div>
          <div className="proj-browser-spacer" />
        </div>
        <div className="proj-browser-viewport">
          <img
            src={project.image}
            alt={project.title}
            width="800"
            height="368"
            loading={priorityLoad ? 'eager' : 'lazy'}
          />
        </div>
      </div>
    );

  const hoverPill = primaryHref && (
    <span className="proj-stage-pill" aria-hidden="true">
      <span>{hasLive ? 'Open Live' : 'View Code'}</span>
      <ArrowUpRight size={13} />
    </span>
  );

  if (primaryHref) {
    return (
      <a
        href={primaryHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`proj-stage-link ${isSpotlight ? 'is-spotlight' : ''}`}
        aria-label={hasLive ? `Open ${project.title} live site` : `Open ${project.title} source code`}
      >
        {stageContent}
        <span className="proj-stage-glint" aria-hidden="true" />
        {hoverPill}
      </a>
    );
  }

  return (
    <div className={`proj-stage-link is-static ${isSpotlight ? 'is-spotlight' : ''}`}>
      {stageContent}
    </div>
  );
}

/**
 * Projects Section: Precision Editorial Showroom
 * - Flagship horizontal split card + mathematically balanced 2-column matrix (zero orphans)
 * - Authentic aspect-matched browser frames for screenshots + custom studio pedestals for logo/app icons
 * - GPU-sliding category tabs, cursor-tracked surface sheen (desktop), and strict 1-card mobile carousel
 */
export function Projects() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeSlide, setActiveSlide] = useState(0);
  const tabsTrackRef = useRef(null);
  const tabButtonRefs = useRef({});
  const gridRef = useRef(null);
  const spotlightRafRef = useRef(null);
  const [tabSlider, setTabSlider] = useState({ x: 0, y: 0, width: 0, height: 0, ready: false });

  const filteredProjects = useMemo(
    () =>
      projects.filter(
        (project) => activeCategory === 'All' || project.category.includes(activeCategory)
      ),
    [activeCategory]
  );

  const liveCount = useMemo(
    () => filteredProjects.filter((p) => Boolean(p.liveDemo && p.liveDemo !== '#')).length,
    [filteredProjects]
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
      document.fonts.ready.then(updateTabSlider).catch(() => { });
    }
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [updateTabSlider]);

  useEffect(() => {
    return () => {
      if (spotlightRafRef.current) cancelAnimationFrame(spotlightRafRef.current);
    };
  }, []);

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setActiveSlide(0);

    if (gridRef.current) {
      gridRef.current.scrollLeft = 0;
    }

    const btn = tabButtonRefs.current[category];
    if (btn && typeof btn.scrollIntoView === 'function' && window.innerWidth <= 900) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleGridScroll = useCallback(() => {
    const grid = gridRef.current;
    if (!grid || !grid.clientWidth) return;
    const firstSlot = grid.children[0];
    const step = firstSlot ? firstSlot.getBoundingClientRect().width + 16 : grid.clientWidth;
    const idx = Math.round(grid.scrollLeft / Math.max(1, step));
    const clamped = Math.max(0, Math.min(filteredProjects.length - 1, idx));
    setActiveSlide((prev) => (prev === clamped ? prev : clamped));
  }, [filteredProjects.length]);

  const scrollToSlide = (idx) => {
    const grid = gridRef.current;
    if (!grid) return;
    const clamped = Math.max(0, Math.min(filteredProjects.length - 1, idx));
    const slot = grid.children[clamped];
    if (slot && typeof slot.scrollIntoView === 'function') {
      slot.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
    setActiveSlide(clamped);
  };

  const handleCardPointerMove = useCallback((e) => {
    if (window.matchMedia && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return;
    }
    const card = e.currentTarget;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (spotlightRafRef.current) return;
    spotlightRafRef.current = requestAnimationFrame(() => {
      spotlightRafRef.current = null;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(clientY - rect.top).toFixed(1)}px`);
    });
  }, []);

  const handleCardPointerLeave = useCallback((e) => {
    e.currentTarget.style.removeProperty('--mx');
    e.currentTarget.style.removeProperty('--my');
  }, []);

  const getCategoryCount = (category) =>
    category === 'All'
      ? projects.length
      : projects.filter((p) => p.category.includes(category)).length;

  return (
    <section id="projects" className="section projects-section" aria-labelledby="projects-heading">
      <div className="container">
        {/* Clean Editorial Header */}
        <header className="section-header projects-header">
          <h2 id="projects-heading" className="section-title">
            Projects
          </h2>
          <p className="section-subtitle">
            Selected web, mobile, and engineering systems built for production.
          </p>
        </header>

        {/* Control Toolbar: Segmented Filter Tabs + Live Counter */}
        <div className="proj-toolbar">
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

          <div className="proj-summary" aria-live="polite">
            <span className="proj-summary-item">
              <strong>{String(filteredProjects.length).padStart(2, '0')}</strong>
              <span>{filteredProjects.length === 1 ? 'Work' : 'Works'}</span>
            </span>
            <span className="proj-summary-sep" aria-hidden="true" />
            <span className="proj-summary-item">
              <span className="proj-status-dot is-live" aria-hidden="true" />
              <strong>{String(liveCount).padStart(2, '0')}</strong>
              <span>Live</span>
            </span>
          </div>
        </div>

        {/* Zero-Orphan Showcase Grid */}
        {filteredProjects.length > 0 ? (
          <div
            ref={gridRef}
            key={activeCategory}
            onScroll={handleGridScroll}
            className={`proj-grid ${filteredProjects.length === 1 ? 'is-single' : ''}`}
            role="tabpanel"
          >
            {filteredProjects.map((project, idx) => {
              const hasLive = Boolean(project.liveDemo && project.liveDemo !== '#');
              const hasGithub = Boolean(project.github && project.github !== '#');
              const spotlight = isSpotlightCard(idx, filteredProjects.length);
              const status = getStatusInfo(project, hasLive);
              const highlights = spotlight ? parseHighlights(project.metrics) : [];
              const displayIndex = String(idx + 1).padStart(2, '0');

              return (
                <AnimateOnScroll
                  key={project.id}
                  animation="fade-up"
                  delay={Math.min(idx * 45, 180)}
                  className={`proj-grid-slot ${spotlight ? 'is-spotlight' : ''}`}
                >
                  <article
                    className={`proj-card ${spotlight ? 'is-spotlight' : ''}`}
                    onMouseMove={handleCardPointerMove}
                    onMouseLeave={handleCardPointerLeave}
                  >
                    {/* Visual Showcase Stage */}
                    <div className="proj-card-media-wrap">
                      <ProjectStage
                        project={project}
                        isSpotlight={spotlight}
                        priorityLoad={idx < 3}
                      />
                    </div>

                    {/* Precision Editorial Body */}
                    <div className="proj-card-body">
                      <div className="proj-card-meta">
                        <div className="proj-card-meta-left">
                          <span className="proj-card-index">{displayIndex}</span>
                          <span className="proj-meta-dot" aria-hidden="true" />
                          <span className="proj-card-category">{getPrimaryTag(project)}</span>
                        </div>

                        <div className="proj-card-meta-right">
                          <span className={`proj-status-badge is-${status.tone}`}>
                            <span className={`proj-status-dot is-${status.tone}`} aria-hidden="true" />
                            <span>{status.label}</span>
                          </span>
                          {project.timeline && (
                            <span className="proj-card-year">{project.timeline}</span>
                          )}
                        </div>
                      </div>

                      <div className="proj-card-copy">
                        <h3 className="proj-card-title">{project.title}</h3>
                        <p className="proj-card-sub">{project.subtitle}</p>
                        {spotlight && project.description && (
                          <p className="proj-card-desc">{project.description}</p>
                        )}
                      </div>

                      {spotlight && highlights.length > 0 && (
                        <ul className="proj-highlights" aria-label="Key technical highlights">
                          {highlights.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      )}

                      <div className="proj-card-foot">
                        <div className="proj-card-icons" aria-label="Technologies used">
                          {getUniqueTechItems(project.technologies, !spotlight, 4).map((tech) => (
                            <span
                              key={tech}
                              className={spotlight ? 'proj-tech-chip' : 'proj-card-tech-icon'}
                              title={tech}
                            >
                              {renderTechIcon(tech, spotlight ? 13 : 15)}
                              {spotlight && <span className="proj-tech-chip-label">{getShortTechName(tech)}</span>}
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

        {/* Mobile Single-Card Carousel Controls */}
        {filteredProjects.length > 1 && (
          <div className="proj-mobile-pager" aria-label="Project carousel navigation">
            <div className="proj-mobile-nav-group">
              <button
                type="button"
                className="proj-mobile-arrow"
                aria-label="Previous project"
                disabled={activeSlide === 0}
                onClick={() => scrollToSlide(activeSlide - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="proj-mobile-arrow"
                aria-label="Next project"
                disabled={activeSlide >= filteredProjects.length - 1}
                onClick={() => scrollToSlide(activeSlide + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="proj-mobile-dots" role="tablist" aria-label="Choose project slide">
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

            <span className="proj-mobile-counter" aria-live="polite">
              <strong>{String(activeSlide + 1).padStart(2, '0')}</strong>
              <span className="proj-counter-slash">/</span>
              {String(filteredProjects.length).padStart(2, '0')}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
