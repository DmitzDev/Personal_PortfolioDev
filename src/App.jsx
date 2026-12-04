import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { IntroLoader } from './components/IntroLoader/IntroLoader';
import { Navbar } from './components/Navbar/Navbar';
import { Hero } from './components/Hero/Hero';

const Projects = lazy(() => import('./components/Projects/Projects').then(m => ({ default: m.Projects })));
const Skills = lazy(() => import('./components/Skills/Skills').then(m => ({ default: m.Skills })));
const Services = lazy(() => import('./components/Services/Services').then(m => ({ default: m.Services })));
const Experience = lazy(() => import('./components/Experience/Experience').then(m => ({ default: m.Experience })));
const Certificates = lazy(() => import('./components/Certificates/Certificates').then(m => ({ default: m.Certificates })));
const Contact = lazy(() => import('./components/Contact/Contact').then(m => ({ default: m.Contact })));
const Footer = lazy(() => import('./components/Footer/Footer').then(m => ({ default: m.Footer })));
const CommandPalette = lazy(() =>
  import('./components/CommandPalette/CommandPalette').then(m => ({ default: m.CommandPalette }))
);
const ResumeModal = lazy(() =>
  import('./components/ResumeModal/ResumeModal').then(m => ({ default: m.ResumeModal }))
);
const ArchTerminalModal = lazy(() =>
  import('./components/ArchTerminal/ArchTerminalModal').then(m => ({ default: m.ArchTerminalModal }))
);
import { ScrollToTop } from './components/shared/ScrollToTop';
import { Toaster } from 'sonner';
import { useLenis } from './hooks/useLenis';
import { useTheme } from './hooks/useTheme';
import './index.css';

function App() {
  const [introFinished, setIntroFinished] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const { theme, changeTheme, toggleTheme } = useTheme();

  useLenis();

  // Global Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleReveal = useCallback(() => {
    changeTheme('light');
  }, [changeTheme]);

  const handleFinish = useCallback(() => {
    setIntroFinished(true);
    changeTheme('light');
  }, [changeTheme]);

  const openResume = useCallback(() => setIsResumeOpen(true), []);
  const openTerminal = useCallback(() => setIsTerminalOpen(true), []);
  const openCommand = useCallback(() => setIsCommandOpen(true), []);

  return (
    <div className="app-container">
      <Toaster
        theme={theme}
        position="top-right"
        richColors
        closeButton
        toastOptions={{
          style: {
            fontFamily: "'Plus Jakarta Sans', sans-serif",
          },
        }}
      />

      {!introFinished && (
        <IntroLoader onReveal={handleReveal} onFinish={handleFinish} />
      )}
      <Navbar onOpenResume={openResume} onOpenCommand={openCommand} />
      <main>
        <Hero onOpenTerminal={openTerminal} />
        {introFinished && (
          <Suspense fallback={null}>
            <Projects />
            <Skills />
            <Certificates />
            <Experience />
            <Services />
            <Contact />
          </Suspense>
        )}
      </main>
      {introFinished && (
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      )}
      <ScrollToTop />

      {/* Lazy-Loaded Global Overlays (0 KB initial load until opened) */}
      {isCommandOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            isOpen={isCommandOpen}
            onClose={() => setIsCommandOpen(false)}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenResume={openResume}
            onOpenTerminal={openTerminal}
          />
        </Suspense>
      )}
      {isResumeOpen && (
        <Suspense fallback={null}>
          <ResumeModal isOpen={isResumeOpen} onClose={() => setIsResumeOpen(false)} />
        </Suspense>
      )}
      {isTerminalOpen && (
        <Suspense fallback={null}>
          <ArchTerminalModal isOpen={isTerminalOpen} onClose={() => setIsTerminalOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

export default App;
