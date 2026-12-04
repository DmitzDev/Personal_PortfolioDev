import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Compass,
  FolderGit2,
  Terminal,
  FileText,
  Mail,
  Sun,
  Moon,
  ExternalLink,
  CornerDownLeft,
} from 'lucide-react';
import { toast } from 'sonner';
import { projects } from '../../data/projects';
import { personalInfo } from '../../data/personalInfo';
import { useModalLock } from '../../hooks/useModalLock';
import './CommandPalette.css';

const SECTION_COMMANDS = [
  { id: 'nav-hero', group: 'Navigation', label: 'Home', hint: '#hero', target: 'hero' },
  { id: 'nav-projects', group: 'Navigation', label: 'Projects', hint: '#projects', target: 'projects' },
  { id: 'nav-skills', group: 'Navigation', label: 'Tech Stack & Telemetry', hint: '#skills', target: 'skills' },
  { id: 'nav-certificates', group: 'Navigation', label: 'Certificates', hint: '#certificates', target: 'certificates' },
  { id: 'nav-experience', group: 'Navigation', label: 'Experience', hint: '#experience', target: 'experience' },
  { id: 'nav-services', group: 'Navigation', label: 'Services', hint: '#services', target: 'services' },
  { id: 'nav-contact', group: 'Navigation', label: 'Contact', hint: '#contact', target: 'contact' },
];

export function CommandPalette({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  onOpenResume,
  onOpenTerminal,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useModalLock(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  const scrollToSection = useCallback((id) => {
    onClose();
    requestAnimationFrame(() => {
      if (id === 'hero') {
        if (window.lenis) window.lenis.scrollTo(0, { duration: 1.0 });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const el = document.getElementById(id);
      if (el) {
        const navOffset = window.innerWidth <= 768 ? 64 : 76;
        const targetTop = el.getBoundingClientRect().top + window.scrollY - navOffset;
        if (window.lenis) window.lenis.scrollTo(targetTop, { duration: 1.0 });
        else window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
    });
  }, [onClose]);

  const allCommands = useMemo(() => {
    const actions = [
      {
        id: 'act-resume',
        group: 'Quick Actions',
        label: 'Preview Resume',
        hint: 'PDF',
        icon: FileText,
        run: () => {
          onClose();
          onOpenResume();
        },
      },
      {
        id: 'act-terminal',
        group: 'Quick Actions',
        label: 'Open Arch Linux Terminal',
        hint: 'mitch@archlinux',
        icon: Terminal,
        run: () => {
          onClose();
          onOpenTerminal();
        },
      },
      {
        id: 'act-email',
        group: 'Quick Actions',
        label: `Copy Email (${personalInfo.email})`,
        hint: 'Clipboard',
        icon: Mail,
        run: async () => {
          try {
            await navigator.clipboard.writeText(personalInfo.email);
            toast.success('Email copied to clipboard');
          } catch {
            window.location.href = `mailto:${personalInfo.email}`;
          }
          onClose();
        },
      },
      {
        id: 'act-theme',
        group: 'Quick Actions',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        hint: 'Theme',
        icon: theme === 'dark' ? Sun : Moon,
        run: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-github',
        group: 'Quick Actions',
        label: 'Open GitHub Profile (@DmitzDev)',
        hint: 'External',
        icon: ExternalLink,
        run: () => {
          window.open(personalInfo.github, '_blank', 'noopener,noreferrer');
          onClose();
        },
      },
    ];

    const navItems = SECTION_COMMANDS.map((sec) => ({
      ...sec,
      icon: Compass,
      run: () => scrollToSection(sec.target),
    }));

    const projectItems = projects.map((proj) => ({
      id: `proj-${proj.id}`,
      group: 'Projects',
      label: proj.title,
      hint: proj.liveDemo ? 'Live Demo' : proj.status,
      keywords: `${proj.subtitle} ${proj.technologies.join(' ')}`,
      icon: FolderGit2,
      run: () => {
        if (proj.liveDemo && proj.liveDemo !== '#') {
          window.open(proj.liveDemo, '_blank', 'noopener,noreferrer');
          onClose();
        } else {
          scrollToSection('projects');
        }
      },
    }));

    return [...actions, ...navItems, ...projectItems];
  }, [theme, onClose, onOpenResume, onOpenTerminal, onToggleTheme, scrollToSection]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCommands;
    return allCommands.filter((cmd) => {
      const hay = `${cmd.label} ${cmd.group} ${cmd.hint || ''} ${cmd.keywords || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allCommands, query]);

  const safeIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  // Group filtered items preserving order
  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((item, flatIdx) => {
      if (!map.has(item.group)) map.set(item.group, []);
      map.get(item.group).push({ ...item, flatIdx });
    });
    return Array.from(map.entries());
  }, [filtered]);

  const handleInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[safeIndex]?.run();
    }
  };

  useEffect(() => {
    const activeEl = listRef.current?.querySelector('.cmd-item.is-active');
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [safeIndex]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-panel" data-lenis-prevent>
        <div className="cmd-input-row">
          <Search size={16} className="cmd-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            placeholder="Type a command or search projects..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            aria-label="Search commands"
          />
          <kbd className="cmd-kbd">ESC</kbd>
        </div>

        <div ref={listRef} className="cmd-list" role="listbox">
          {grouped.length === 0 ? (
            <div className="cmd-empty">No matching commands for &ldquo;{query}&rdquo;</div>
          ) : (
            grouped.map(([groupName, items]) => (
              <div key={groupName} className="cmd-group">
                <div className="cmd-group-label">{groupName}</div>
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.flatIdx === safeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      className={`cmd-item ${isActive ? 'is-active' : ''}`}
                      onMouseEnter={() => setActiveIndex(item.flatIdx)}
                      onClick={item.run}
                    >
                      <span className="cmd-item-left">
                        <Icon size={15} className="cmd-item-icon" aria-hidden="true" />
                        <span className="cmd-item-label">{item.label}</span>
                      </span>
                      <span className="cmd-item-hint">{item.hint}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <footer className="cmd-footer">
          <span className="cmd-footer-tip">
            <kbd className="cmd-kbd">↑↓</kbd> Navigate
          </span>
          <span className="cmd-footer-tip">
            <kbd className="cmd-kbd"><CornerDownLeft size={10} aria-hidden="true" /></kbd> Select
          </span>
          <span className="cmd-footer-tip cmd-footer-right">MitchDev Command</span>
        </footer>
      </div>
    </div>,
    document.body
  );
}
