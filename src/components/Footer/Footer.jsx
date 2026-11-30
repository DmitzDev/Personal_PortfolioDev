import React, { useState } from 'react';
import {
  ArrowUp,
  Mail,
  Check,
  Copy,
  Link as LinkIcon,
} from 'lucide-react';
import { personalInfo } from '../../data/personalInfo';
import { socialLinks } from '../../data/socialLinks';
import './Footer.css';

const SocialIconSVG = ({ name, size = 16 }) => {
  switch (name) {
    case 'Github':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.02c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A4.8 4.8 0 0 0 8 18v4" />
        </svg>
      );
    case 'Linkedin':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case 'Facebook':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'Instagram':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    default:
      return <LinkIcon size={size} aria-hidden="true" />;
  }
};

const NAV_LINKS = [
  { href: '#projects', label: 'Projects' },
  { href: '#skills', label: 'Tech Stack' },
  { href: '#certificates', label: 'Certificates' },
  { href: '#experience', label: 'Experience' },
  { href: '#services', label: 'Services' },
  { href: '#contact', label: 'Contact' },
];

export function Footer() {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const currentYear = new Date().getFullYear();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personalInfo.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      window.location.href = `mailto:${personalInfo.email}`;
    }
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-main">
          {/* Brand */}
          <div className="footer-brand">
            <a href="#hero" className="logo-container">
              <img
                src={personalInfo.logoImage}
                alt="MitchDev Logo"
                className="footer-logo-img"
                width="28"
                height="28"
                loading="lazy"
              />
              <span className="logo">
                Mitch<span className="logo-accent">Dev.</span>
              </span>
            </a>
            <p className="footer-bio">{personalInfo.valueProposition}</p>
            <div className="footer-status-line">
              <span className="footer-status-led" aria-hidden="true" />
              <span>{personalInfo.statusBadge}</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="footer-col footer-links" aria-label="Footer navigation">
            <h4>Navigation</h4>
            <ul>
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Connect & Email */}
          <div className="footer-col footer-connect">
            <h4>Connect</h4>
            <button
              type="button"
              className={`footer-email-btn ${copiedEmail ? 'is-copied' : ''}`}
              onClick={handleCopyEmail}
              aria-label={`Copy email address ${personalInfo.email}`}
            >
              <Mail size={14} aria-hidden="true" />
              <span>{personalInfo.email}</span>
              <span className="footer-email-action">
                {copiedEmail ? (
                  <>
                    <Check size={12} aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <Copy size={12} aria-hidden="true" />
                )}
              </span>
            </button>

            <div className="footer-socials">
              {socialLinks.map((link) => (
                <a
                  key={link.id || link.name}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  aria-label={link.name}
                  title={link.name}
                >
                  <SocialIconSVG name={link.icon} size={17} />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Hairline Bar */}
        <div className="footer-bottom">
          <p className="footer-copyright">
            &copy; {currentYear} {personalInfo.fullName} · MitchDev. All rights reserved.
          </p>
          <button
            type="button"
            className="footer-top-btn"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
          >
            <span>Back to top</span>
            <ArrowUp size={13} aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
