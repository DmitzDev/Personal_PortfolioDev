import React from 'react';
import { createPortal } from 'react-dom';
import { X, ExternalLink, Wrench, Check } from 'lucide-react';
import { useModalLock } from '../../hooks/useModalLock';
import './ProjectCaseStudyDrawer.css';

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

export function ProjectCaseStudyDrawer({ project, onClose }) {
  const isOpen = Boolean(project);
  useModalLock(isOpen, onClose);

  if (!project || typeof document === 'undefined') return null;

  const hasLive = project.liveDemo && project.liveDemo !== '#';
  const hasGithub = project.github && project.github !== '#';
  const isUnderDevelopment = !hasLive && project.status === 'In Progress';
  const metricsList = project.metrics
    ? project.metrics.split('•').map((m) => m.trim()).filter(Boolean)
    : [];

  return createPortal(
    <div
      className="cs-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cs-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="cs-drawer" data-lenis-prevent>
        {/* Top Sticky Header */}
        <header className="cs-header">
          <div className="cs-header-meta">
            <span className="cs-meta-pill">{project.timeline}</span>
            <span className="cs-meta-dot" aria-hidden="true">·</span>
            <span className="cs-meta-status">{project.status}</span>
          </div>
          <button
            type="button"
            className="cs-close-btn"
            onClick={onClose}
            aria-label="Close case study"
          >
            <span className="cs-esc-hint">ESC</span>
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        {/* Scrollable Editorial Body */}
        <div className="cs-body">
          <div className="cs-title-block">
            <span className="cs-role">{project.role}</span>
            <h2 id="cs-drawer-title" className="cs-title">{project.title}</h2>
            <p className="cs-subtitle">{project.subtitle}</p>
          </div>

          {project.image && (
            <div className="cs-preview-frame">
              <img
                src={project.image}
                alt={`${project.title} preview`}
                className="cs-preview-img"
                loading="lazy"
              />
            </div>
          )}

          {metricsList.length > 0 && (
            <div className="cs-metrics-strip">
              {metricsList.map((metric) => (
                <span key={metric} className="cs-metric-tag">
                  {metric}
                </span>
              ))}
            </div>
          )}

          {/* Overview */}
          <section className="cs-section">
            <h3 className="cs-section-label">Overview</h3>
            <p className="cs-prose">{project.description}</p>
          </section>

          {/* Challenge & Solution */}
          {(project.challenge || project.solution) && (
            <div className="cs-narrative-grid">
              {project.challenge && (
                <section className="cs-section">
                  <h3 className="cs-section-label">The Challenge</h3>
                  <p className="cs-prose">{project.challenge}</p>
                </section>
              )}
              {project.solution && (
                <section className="cs-section">
                  <h3 className="cs-section-label">The Solution</h3>
                  <p className="cs-prose">{project.solution}</p>
                </section>
              )}
            </div>
          )}

          {/* Key Features */}
          {Array.isArray(project.features) && project.features.length > 0 && (
            <section className="cs-section">
              <h3 className="cs-section-label">Key Capabilities</h3>
              <ul className="cs-features-list">
                {project.features.map((feat) => (
                  <li key={feat} className="cs-feature-item">
                    <Check size={14} className="cs-feature-icon" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Stack */}
          {Array.isArray(project.technologies) && project.technologies.length > 0 && (
            <section className="cs-section">
              <h3 className="cs-section-label">Architecture &amp; Stack</h3>
              <div className="cs-tech-list">
                {project.technologies.map((tech) => (
                  <span key={tech} className="cs-tech-pill">
                    {tech}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Footer Actions */}
        {(hasLive || hasGithub || isUnderDevelopment) && (
          <footer className="cs-footer">
            {hasLive ? (
              <a
                href={project.liveDemo}
                target="_blank"
                rel="noopener noreferrer"
                className="cs-btn-primary"
              >
                <span>Open Live Demo</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            ) : (
              isUnderDevelopment && (
                <button type="button" disabled className="cs-btn-disabled">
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
                className="cs-btn-secondary"
              >
                <GithubIcon size={14} />
                <span>View Source</span>
              </a>
            )}
          </footer>
        )}
      </aside>
    </div>,
    document.body
  );
}
