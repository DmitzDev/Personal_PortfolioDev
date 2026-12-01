import { useState, useEffect } from 'react';

export function useScrollSpy(sectionIds, offset = 110) {
  const [activeSection, setActiveSection] = useState(sectionIds[0] || '');

  const idsKey = sectionIds.join(',');

  useEffect(() => {
    const ids = idsKey ? idsKey.split(',') : [];
    if (ids.length === 0) return undefined;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(() => {
        ticking = false;
        const scrollHeight = document.documentElement.scrollHeight;
        const clientHeight = window.innerHeight;
        const scrollY = window.scrollY;

        // 1. Top of the page check always takes precedence (Hero / first section)
        if (scrollY < 80) {
          setActiveSection(ids[0]);
          return;
        }

        // 2. Bottom of the page check (only when actually scrolled down)
        if (scrollHeight > clientHeight + 90 && scrollHeight - scrollY - clientHeight <= 90) {
          setActiveSection(ids[ids.length - 1]);
          return;
        }

        // 3. Find current section by bounding client rect
        let currentSection = ids[0];
        for (const id of ids) {
          const element = document.getElementById(id);
          if (element) {
            const rect = element.getBoundingClientRect();
            // If the element's top has reached or passed the offset line
            if (rect.top <= offset) {
              currentSection = id;
            }
          }
        }

        setActiveSection(currentSection);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check

    return () => window.removeEventListener('scroll', handleScroll);
  }, [idsKey, offset]);

  return [activeSection, setActiveSection];
}
