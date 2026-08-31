(() => {
  const footerSelector = '[data-aethere-footer-motion]';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const initializeFooter = (root = document) => {
    const footers = root.matches?.(footerSelector)
      ? [root]
      : Array.from(root.querySelectorAll?.(footerSelector) || []);

    footers.forEach((footer) => {
      footer._aethereFooterCleanup?.();
      let animationFrame = 0;

      const getRestPadding = () => {
        const value = Number.parseFloat(getComputedStyle(footer).getPropertyValue('--footer-rest-padding'));
        return Number.isFinite(value) ? value : 14;
      };

      const resetPadding = () => {
        footer.style.setProperty('--footer-edge-padding', `${getRestPadding()}px`);
      };

      const updatePadding = () => {
        animationFrame = 0;
        if (reduceMotion.matches) {
          resetPadding();
          return;
        }

        const bounds = footer.getBoundingClientRect();
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        const transitionDistance = Math.max(180, viewportHeight * 0.45);
        const rawProgress = Math.max(0, Math.min(1, (viewportHeight - bounds.top) / transitionDistance));
        const easedProgress = rawProgress * rawProgress * (3 - 2 * rawProgress);
        const currentPadding = getRestPadding() * (1 - easedProgress);

        footer.style.setProperty('--footer-edge-padding', `${currentPadding.toFixed(2)}px`);
        footer.classList.toggle('is-footer-full-width', rawProgress >= 0.995);
      };

      const requestUpdate = () => {
        if (animationFrame) return;
        animationFrame = window.requestAnimationFrame(updatePadding);
      };

      window.addEventListener('scroll', requestUpdate, { passive: true });
      window.addEventListener('resize', requestUpdate);
      reduceMotion.addEventListener('change', requestUpdate);
      requestUpdate();

      footer._aethereFooterCleanup = () => {
        window.removeEventListener('scroll', requestUpdate);
        window.removeEventListener('resize', requestUpdate);
        reduceMotion.removeEventListener('change', requestUpdate);
        window.cancelAnimationFrame(animationFrame);
        footer.classList.remove('is-footer-full-width');
        footer.style.removeProperty('--footer-edge-padding');
        delete footer._aethereFooterCleanup;
      };
    });
  };

  initializeFooter();

  document.addEventListener('shopify:section:load', (event) => initializeFooter(event.target));
  document.addEventListener('shopify:section:unload', (event) => {
    const footer = event.target.matches?.(footerSelector)
      ? event.target
      : event.target.querySelector?.(footerSelector);
    footer?._aethereFooterCleanup?.();
  });
})();
