import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Terminal as TerminalIcon } from 'lucide-react';
import { personalInfo } from '../../data/personalInfo';
import { skills, skillCategories } from '../../data/skills';
import { projects } from '../../data/projects';
import { useModalLock } from '../../hooks/useModalLock';
import './ArchTerminalModal.css';

const ARCH_ASCII = [
  '       /\\',
  '      /  \\',
  '     /\\   \\',
  '    /      \\',
  '   /   ,,   \\',
  '  /   |  |  -\\',
  ' /_-""    ""-_\\',
];

const QUICK_COMMANDS = ['neofetch', 'whoami', 'stack', 'projects', 'contact', 'help'];

function NeofetchBlock() {
  return (
    <div className="term-neofetch">
      <pre className="term-ascii" aria-hidden="true">
        {ARCH_ASCII.join('\n')}
      </pre>
      <div className="term-specs">
        <div className="term-spec-host">
          <span>mitch</span>@<span>archlinux</span>
        </div>
        <div className="term-spec-divider">---------------</div>
        <div><span className="term-k">OS</span>: Arch Linux x86_64</div>
        <div><span className="term-k">Role</span>: {personalInfo.title}</div>
        <div><span className="term-k">Education</span>: B.S. Computer Engineering</div>
        <div><span className="term-k">Location</span>: {personalInfo.location}</div>
        <div><span className="term-k">Stack</span>: React · TypeScript · Vite · Node · Firebase</div>
        <div><span className="term-k">Status</span>: {personalInfo.freelanceStatus}</div>
      </div>
    </div>
  );
}

export function ArchTerminalModal({ isOpen, onClose }) {
  const [history, setHistory] = useState([
    { id: 'init', cmd: 'neofetch', output: 'neofetch' },
  ]);
  const [input, setInput] = useState('');
  const [cmdLog, setCmdLog] = useState(['neofetch']);
  const [logCursor, setLogCursor] = useState(-1);

  const inputRef = useRef(null);
  const bodyRef = useRef(null);

  useModalLock(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [history, isOpen]);

  const executeCommand = (raw) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    setCmdLog((prev) => [...prev, cmd]);
    setLogCursor(-1);
    setInput('');

    if (cmd === 'clear') {
      setHistory([]);
      return;
    }

    if (cmd === 'exit' || cmd === 'quit') {
      onClose();
      return;
    }

    const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let output;

    switch (cmd) {
      case 'neofetch':
        output = 'neofetch';
        break;
      case 'help':
        output = (
          <div className="term-lines">
            <div><span className="term-cmd-name">neofetch</span> — system &amp; developer summary</div>
            <div><span className="term-cmd-name">whoami</span>   — bio, objective &amp; core values</div>
            <div><span className="term-cmd-name">stack</span>    — full engineering capabilities</div>
            <div><span className="term-cmd-name">projects</span> — shipped &amp; in-progress builds</div>
            <div><span className="term-cmd-name">contact</span>  — direct email &amp; links</div>
            <div><span className="term-cmd-name">clear</span>    — clear terminal buffer</div>
            <div><span className="term-cmd-name">exit</span>     — close terminal</div>
          </div>
        );
        break;
      case 'whoami':
        output = (
          <div className="term-lines">
            <div className="term-strong">{personalInfo.fullName} ({personalInfo.logoText})</div>
            <div>{personalInfo.bio}</div>
            <div className="term-spacer" />
            <div className="term-muted">{personalInfo.careerObjective}</div>
            <div className="term-spacer" />
            {personalInfo.values.map((v) => (
              <div key={v.title}>
                <span className="term-k">• {v.title}:</span> {v.description}
              </div>
            ))}
          </div>
        );
        break;
      case 'stack':
        output = (
          <div className="term-lines">
            {skillCategories
              .filter((c) => c !== 'All')
              .map((cat) => {
                const names = skills
                  .filter((s) => s.category === cat)
                  .map((s) => s.name)
                  .join(', ');
                return (
                  <div key={cat}>
                    <span className="term-k">{cat}:</span> {names}
                  </div>
                );
              })}
          </div>
        );
        break;
      case 'projects':
        output = (
          <div className="term-lines">
            {projects.map((p, i) => (
              <div key={p.id}>
                <span className="term-k">{String(i + 1).padStart(2, '0')} {p.title}</span>{' '}
                <span className="term-muted">[{p.status}]</span> — {p.technologies.slice(0, 3).join(', ')}
              </div>
            ))}
          </div>
        );
        break;
      case 'contact':
        output = (
          <div className="term-lines">
            <div>
              <span className="term-k">Email:</span>{' '}
              <a href={`mailto:${personalInfo.email}`} className="term-link">
                {personalInfo.email}
              </a>
            </div>
            <div>
              <span className="term-k">GitHub:</span>{' '}
              <a href={personalInfo.github} target="_blank" rel="noopener noreferrer" className="term-link">
                {personalInfo.github}
              </a>
            </div>
            <div>
              <span className="term-k">Location:</span> {personalInfo.location}
            </div>
          </div>
        );
        break;
      default:
        output = (
          <div className="term-error">
            zsh: command not found: {cmd}. Type <span className="term-cmd-name">help</span> for available commands.
          </div>
        );
    }

    setHistory((prev) => [...prev, { id: entryId, cmd, output }]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeCommand(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdLog.length === 0) return;
      const next = logCursor === -1 ? cmdLog.length - 1 : Math.max(0, logCursor - 1);
      setLogCursor(next);
      setInput(cmdLog[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (logCursor === -1) return;
      if (logCursor >= cmdLog.length - 1) {
        setLogCursor(-1);
        setInput('');
      } else {
        const next = logCursor + 1;
        setLogCursor(next);
        setInput(cmdLog[next]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const q = input.trim().toLowerCase();
      if (!q) return;
      const match = [...QUICK_COMMANDS, 'clear', 'exit'].find((c) => c.startsWith(q));
      if (match) setInput(match);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="term-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Arch Linux Interactive Terminal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="term-window"
        data-lenis-prevent
        onClick={() => inputRef.current?.focus()}
      >
        <header className="term-titlebar">
          <div className="term-titlebar-left">
            <TerminalIcon size={14} className="term-icon" aria-hidden="true" />
            <span className="term-title">mitch@archlinux: ~</span>
          </div>
          <button
            type="button"
            className="term-close-btn"
            onClick={onClose}
            aria-label="Close terminal"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </header>

        <div ref={bodyRef} className="term-body">
          {history.map((item) => (
            <div key={item.id} className="term-entry">
              <div className="term-prompt-line">
                <span className="term-prompt">mitch@archlinux</span>
                <span className="term-prompt-sep">:</span>
                <span className="term-prompt-dir">~</span>
                <span className="term-prompt-sym">$</span>
                <span className="term-prompt-cmd">{item.cmd}</span>
              </div>
              <div className="term-output">
                {item.output === 'neofetch' ? <NeofetchBlock /> : item.output}
              </div>
            </div>
          ))}

          {/* Live Input Prompt */}
          <div className="term-prompt-line term-live-line">
            <span className="term-prompt">mitch@archlinux</span>
            <span className="term-prompt-sep">:</span>
            <span className="term-prompt-dir">~</span>
            <span className="term-prompt-sym">$</span>
            <input
              ref={inputRef}
              type="text"
              className="term-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="type 'help'..."
              spellCheck={false}
              autoComplete="off"
              aria-label="Terminal command input"
            />
          </div>
        </div>

        <footer className="term-quickbar">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              className="term-chip"
              onClick={(e) => {
                e.stopPropagation();
                executeCommand(cmd);
              }}
            >
              {cmd}
            </button>
          ))}
        </footer>
      </div>
    </div>,
    document.body
  );
}
