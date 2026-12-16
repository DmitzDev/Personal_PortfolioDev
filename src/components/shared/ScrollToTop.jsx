import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import './Shared.css';

export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      const next = window.scrollY > 300;
      setIsVisible((prev) => (prev === next ? prev : next));
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    if (window.lenis) {
      window.lenis.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (!isVisible) {
    return null;
  }

  return (
    <button onClick={scrollToTop} className="scroll-to-top" aria-label="Scroll to top">
      <ArrowUp size={20} />
    </button>
  );
}
