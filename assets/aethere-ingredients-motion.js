(() => {
  const sectionSelector = '[data-aethere-ingredients]';
  const desktopMotion = window.matchMedia('(min-width: 750px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const prepareHeading = (heading) => {
    if (!heading || heading.dataset.aethereMotionReady === 'true') return;

    const accessibleLabel = heading.textContent.replace(/\s+/g, ' ').trim();
    const textNodes = [];
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let currentNode = walker.nextNode();

    while (currentNode) {
      textNodes.push(currentNode);
      currentNode = walker.nextNode();
    }

    let wordIndex = 0;
    textNodes.forEach((textNode) => {
      const fragment = document.createDocumentFragment();
      textNode.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }

        const word = document.createElement('span');
        word.className = 'aethere-ingredients__motion-word';
        word.setAttribute('aria-hidden', 'true');
        word.style.setProperty('--ingredient-word-index', wordIndex);
        word.textContent = part;
        fragment.appendChild(word);
        wordIndex += 1;
      });
      textNode.replaceWith(fragment);
    });

    if (accessibleLabel) heading.setAttribute('aria-label', accessibleLabel);
    heading.dataset.aethereMotionReady = 'true';
  };

  const initializeIngredients = (root = document) => {
    const sections = root.matches?.(sectionSelector)
      ? [root]
      : Array.from(root.querySelectorAll?.(sectionSelector) || []);

    sections.forEach((section) => {
      section._aethereIngredientsCleanup?.();
      prepareHeading(section.querySelector('.aethere-ingredients__heading'));
      section.classList.add('is-motion-ready');

      const panel = section.querySelector('.aethere-ingredients__panel');
      const background = section.querySelector('.aethere-ingredients__background');
      const visual = section.querySelector('.aethere-ingredients__main-visual');
      const callouts = Array.from(section.querySelectorAll('.aethere-ingredients__callout'));
      const cleanups = [];
      let scrollFrame = 0;
      let revealTimer = 0;
      let settleTimer = 0;

      const reveal = () => {
        section.classList.add('is-revealed');
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => section.classList.add('is-motion-settled'), 1800);
      };
      if (reduceMotion.matches || !('IntersectionObserver' in window)) {
        reveal();
      } else {
        const observer = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            revealTimer = window.setTimeout(reveal, 120);
            observer.disconnect();
          },
          { rootMargin: '0px 0px -10% 0px', threshold: 0.16 },
        );
        observer.observe(section);
        cleanups.push(() => observer.disconnect());
      }

      const resetDepth = () => {
        background?.style.removeProperty('--ingredients-background-x');
        background?.style.removeProperty('--ingredients-background-y');
        visual?.style.removeProperty('--ingredients-visual-x');
        visual?.style.removeProperty('--ingredients-visual-y');
        visual?.style.removeProperty('--ingredients-scroll-y');
        callouts.forEach((callout) => {
          callout.style.removeProperty('--ingredients-callout-x');
          callout.style.removeProperty('--ingredients-callout-y');
        });
      };

      const resetPointerDepth = () => {
        background?.style.removeProperty('--ingredients-background-x');
        visual?.style.removeProperty('--ingredients-visual-x');
        visual?.style.removeProperty('--ingredients-visual-y');
        callouts.forEach((callout) => callout.style.removeProperty('--ingredients-callout-x'));
      };

      const updateScrollDepth = () => {
        scrollFrame = 0;
        if (!desktopMotion.matches || reduceMotion.matches) return;
        const bounds = section.getBoundingClientRect();
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        if (bounds.bottom < 0 || bounds.top > viewportHeight) return;
        const progress = Math.max(0, Math.min(1, (viewportHeight - bounds.top) / (viewportHeight + bounds.height)));
        const centeredProgress = progress - 0.5;

        visual?.style.setProperty('--ingredients-scroll-y', `${(centeredProgress * -42).toFixed(2)}px`);
        background?.style.setProperty('--ingredients-background-y', `${(centeredProgress * 18).toFixed(2)}px`);
        callouts.forEach((callout, index) => {
          const direction = index % 2 === 0 ? 1 : -1;
          callout.style.setProperty(
            '--ingredients-callout-y',
            `${(centeredProgress * direction * (8 + index * 3)).toFixed(2)}px`,
          );
        });
      };

      const requestScrollDepth = () => {
        if (scrollFrame) return;
        scrollFrame = window.requestAnimationFrame(updateScrollDepth);
      };

      const handlePointerMove = (event) => {
        if (!finePointer.matches || reduceMotion.matches || !panel) return;
        const bounds = panel.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
        const y = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
        visual?.style.setProperty('--ingredients-visual-x', `${(x * 16).toFixed(2)}px`);
        visual?.style.setProperty('--ingredients-visual-y', `${(y * 12).toFixed(2)}px`);
        background?.style.setProperty('--ingredients-background-x', `${(x * -7).toFixed(2)}px`);
        callouts.forEach((callout, index) => {
          const strength = 3 + index * 1.5;
          callout.style.setProperty('--ingredients-callout-x', `${(x * strength).toFixed(2)}px`);
        });
      };

      const clearFocus = () => {
        section.classList.remove('is-callout-focused');
        callouts.forEach((callout) => callout.classList.remove('is-active'));
      };

      callouts.forEach((callout) => {
        const focusCallout = () => {
          if (!finePointer.matches) return;
          clearFocus();
          section.classList.add('is-callout-focused');
          callout.classList.add('is-active');
        };
        callout.addEventListener('pointerenter', focusCallout);
        cleanups.push(() => callout.removeEventListener('pointerenter', focusCallout));
      });

      panel?.addEventListener('pointermove', handlePointerMove);
      const handlePointerLeave = () => {
        clearFocus();
        resetPointerDepth();
      };

      panel?.addEventListener('pointerleave', handlePointerLeave);
      window.addEventListener('scroll', requestScrollDepth, { passive: true });
      window.addEventListener('resize', requestScrollDepth);
      desktopMotion.addEventListener('change', resetDepth);
      requestScrollDepth();

      cleanups.push(() => {
        panel?.removeEventListener('pointermove', handlePointerMove);
        panel?.removeEventListener('pointerleave', handlePointerLeave);
        window.removeEventListener('scroll', requestScrollDepth);
        window.removeEventListener('resize', requestScrollDepth);
        desktopMotion.removeEventListener('change', resetDepth);
        window.cancelAnimationFrame(scrollFrame);
        window.clearTimeout(revealTimer);
        window.clearTimeout(settleTimer);
        clearFocus();
        resetDepth();
        section.classList.remove('is-motion-settled');
      });

      section._aethereIngredientsCleanup = () => {
        cleanups.forEach((cleanup) => cleanup());
        delete section._aethereIngredientsCleanup;
      };
    });
  };

  initializeIngredients();

  document.addEventListener('shopify:section:load', (event) => initializeIngredients(event.target));
  document.addEventListener('shopify:section:unload', (event) => {
    const section = event.target.matches?.(sectionSelector)
      ? event.target
      : event.target.querySelector?.(sectionSelector);
    section?._aethereIngredientsCleanup?.();
  });
})();
