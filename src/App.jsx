import React, { useState, useCallback, lazy, Suspense } from 'react';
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
import { ScrollToTop } from './components/shared/ScrollToTop';
import { Toaster } from 'sonner';
import { setPortfolioTheme, useTheme } from './hooks/useTheme';
import './index.css';

function ThemedToaster() {
  const { theme } = useTheme();
  return (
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
  );
}

function App() {
  const [introFinished, setIntroFinished] = useState(false);

  const handleReveal = useCallback(() => {
    setPortfolioTheme('light');
  }, []);

  const handleFinish = useCallback(() => {
    setIntroFinished(true);
    setPortfolioTheme('light');
  }, []);

  return (
    <div className="app-container">
      <ThemedToaster />

      {!introFinished && (
        <IntroLoader onReveal={handleReveal} onFinish={handleFinish} />
      )}
      <Navbar />
      <main>
        <Hero />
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
    </div>
  );
}

export default App;
