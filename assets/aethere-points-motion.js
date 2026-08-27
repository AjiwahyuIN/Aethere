(() => {
  const SECTION_SELECTOR = '[data-aethere-points]';
  const ITEM_SELECTOR = '.aethere-points__item';
  const desktopPointer = window.matchMedia('(min-width: 990px) and (hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const initializePoints = (root = document) => {
    const sections = root.matches?.(SECTION_SELECTOR)
      ? [root]
      : Array.from(root.querySelectorAll?.(SECTION_SELECTOR) || []);

    sections.forEach((section) => {
      section._aetherePointsCleanup?.();
      const items = Array.from(section.querySelectorAll(ITEM_SELECTOR));
      const cleanups = [];

      const reveal = () => section.classList.add('is-revealed');
      if (reduceMotion.matches || !('IntersectionObserver' in window)) {
        reveal();
      } else {
        const observer = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            reveal();
            observer.disconnect();
          },
          { rootMargin: '0px 0px -8% 0px', threshold: 0.2 },
        );
        observer.observe(section);
        cleanups.push(() => observer.disconnect());
      }

      const clearDesktopInteraction = () => {
        section.classList.remove('is-interacting');
        items.forEach((item) => item.classList.remove('is-active'));
      };

      items.forEach((item) => {
        const handlePointerEnter = () => {
          if (!desktopPointer.matches) return;
          clearDesktopInteraction();
          section.classList.add('is-interacting');
          item.classList.add('is-active');
        };

        let tapTimer;
        const handlePointerDown = () => {
          if (desktopPointer.matches) return;
          window.clearTimeout(tapTimer);
          item.classList.add('is-tapped');
          tapTimer = window.setTimeout(() => item.classList.remove('is-tapped'), 420);
        };

        item.addEventListener('pointerenter', handlePointerEnter);
        item.addEventListener('pointerdown', handlePointerDown);
        cleanups.push(() => {
          window.clearTimeout(tapTimer);
          item.removeEventListener('pointerenter', handlePointerEnter);
          item.removeEventListener('pointerdown', handlePointerDown);
          item.classList.remove('is-active', 'is-tapped');
        });
      });

      section.addEventListener('pointerleave', clearDesktopInteraction);
      cleanups.push(() => section.removeEventListener('pointerleave', clearDesktopInteraction));

      section._aetherePointsCleanup = () => {
        cleanups.forEach((cleanup) => cleanup());
        section.classList.remove('is-interacting');
        delete section._aetherePointsCleanup;
      };
    });
  };

  initializePoints();

  document.addEventListener('shopify:section:load', (event) => initializePoints(event.target));
  document.addEventListener('shopify:section:unload', (event) => {
    const section = event.target.matches?.(SECTION_SELECTOR)
      ? event.target
      : event.target.querySelector?.(SECTION_SELECTOR);
    section?._aetherePointsCleanup?.();
  });
})();
