import React from 'react';
import { createPortal } from 'react-dom';
import { X, Download, ExternalLink, FileText } from 'lucide-react';
import { personalInfo } from '../../data/personalInfo';
import { useModalLock } from '../../hooks/useModalLock';
import './ResumeModal.css';

export function ResumeModal({ isOpen, onClose }) {
  useModalLock(isOpen, onClose);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="rm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rm-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rm-dialog" data-lenis-prevent>
        <header className="rm-header">
          <div className="rm-title-group">
            <FileText size={16} className="rm-file-icon" aria-hidden="true" />
            <h2 id="rm-modal-title" className="rm-filename">
              Mitchelle_Salazar_Resume.pdf
            </h2>
          </div>

          <div className="rm-actions">
            <a
              href={personalInfo.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rm-btn-secondary"
              aria-label="Open resume in new tab"
            >
              <ExternalLink size={14} aria-hidden="true" />
              <span className="rm-btn-label">New Tab</span>
            </a>
            <a
              href={personalInfo.resumeUrl}
              download="Mitchelle_Salazar_Resume.pdf"
              className="rm-btn-primary"
            >
              <Download size={14} aria-hidden="true" />
              <span>Download PDF</span>
            </a>
            <button
              type="button"
              className="rm-close-btn"
              onClick={onClose}
              aria-label="Close resume viewer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="rm-body">
          <iframe
            src={`${personalInfo.resumeUrl}#view=FitH`}
            title="Mitchelle Salazar Resume PDF"
            className="rm-iframe"
          />

          <div className="rm-mobile-fallback">
            <FileText size={36} className="rm-fallback-icon" aria-hidden="true" />
            <h3>Curriculum Vitae — Mitchelle Salazar</h3>
            <p>
              Open the full PDF directly in your mobile viewer or save a local copy to your device.
            </p>
            <div className="rm-fallback-actions">
              <a
                href={personalInfo.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rm-btn-secondary"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>Open PDF</span>
              </a>
              <a
                href={personalInfo.resumeUrl}
                download="Mitchelle_Salazar_Resume.pdf"
                className="rm-btn-primary"
              >
                <Download size={14} aria-hidden="true" />
                <span>Download</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
