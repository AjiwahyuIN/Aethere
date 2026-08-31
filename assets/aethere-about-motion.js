(() => {
  const SECTION_SELECTOR = '[data-aethere-about]';
  const desktopPointer = window.matchMedia('(min-width: 990px) and (hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const linkPositions = [
    [-8, 4],
    [6, -5],
    [-5, 7],
    [8, -4],
    [-7, -6],
    [5, 6],
    [9, -4],
  ];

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
        word.className = 'aethere-about__motion-word';
        word.setAttribute('aria-hidden', 'true');
        word.style.setProperty('--about-word-index', wordIndex);
        word.textContent = part;
        fragment.appendChild(word);
        wordIndex += 1;
      });
      textNode.replaceWith(fragment);
    });

    if (accessibleLabel) heading.setAttribute('aria-label', accessibleLabel);
    heading.dataset.aethereMotionReady = 'true';
  };

  const prepareLink = (link) => {
    if (!link || link.dataset.aethereMotionReady === 'true') return;
    const label = link.textContent.trim();
    if (!label) return;

    const visibleLabel = document.createElement('span');
    visibleLabel.className = 'aethere-about__link-label';
    visibleLabel.textContent = label;

    const motionLabel = document.createElement('span');
    motionLabel.className = 'aethere-about__link-motion';
    motionLabel.setAttribute('aria-hidden', 'true');

    Array.from(label).forEach((letter, index) => {
      const span = document.createElement('span');
      const position = linkPositions[index % linkPositions.length];
      span.textContent = letter === ' ' ? '\u00a0' : letter;
      span.style.setProperty('--about-link-index', index);
      span.style.setProperty('--about-link-x', `${position[0]}px`);
      span.style.setProperty('--about-link-y', `${position[1]}px`);
      motionLabel.appendChild(span);
    });

    link.replaceChildren(visibleLabel, motionLabel);
    link.dataset.aethereMotionReady = 'true';
  };

  const initializeAbout = (root = document) => {
    const sections = root.matches?.(SECTION_SELECTOR)
      ? [root]
      : Array.from(root.querySelectorAll?.(SECTION_SELECTOR) || []);

    sections.forEach((section) => {
      section._aethereAboutCleanup?.();
      prepareHeading(section.querySelector('.aethere-about__heading'));
      prepareLink(section.querySelector('a.aethere-about__link'));
      section.classList.add('is-motion-ready');

      const art = section.querySelector('.aethere-about__art');
      const image = section.querySelector('.aethere-about__image');
      const orbit = section.querySelector('.aethere-about__orbit');
      const cleanups = [];
      let revealTimer;
      const reveal = (immediate = false) => {
        window.clearTimeout(revealTimer);
        if (immediate) {
          section.classList.add('is-revealed');
          return;
        }
        revealTimer = window.setTimeout(() => section.classList.add('is-revealed'), 160);
      };

      if (reduceMotion.matches || !('IntersectionObserver' in window)) {
        reveal(true);
      } else {
        const observer = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            reveal();
            observer.disconnect();
          },
          { rootMargin: '0px 0px -12% 0px', threshold: 0.16 },
        );
        observer.observe(section);
        cleanups.push(() => observer.disconnect());
      }

      const resetPointer = () => {
        image?.style.removeProperty('--about-image-x');
        image?.style.removeProperty('--about-image-y');
        orbit?.style.removeProperty('--about-orbit-x');
        orbit?.style.removeProperty('--about-orbit-y');
      };

      const handlePointerMove = (event) => {
        if (!desktopPointer.matches || !art) return;
        const bounds = art.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        image?.style.setProperty('--about-image-x', `${(x * 10).toFixed(2)}px`);
        image?.style.setProperty('--about-image-y', `${(y * 10).toFixed(2)}px`);
        orbit?.style.setProperty('--about-orbit-x', `${(x * -6).toFixed(2)}px`);
        orbit?.style.setProperty('--about-orbit-y', `${(y * -6).toFixed(2)}px`);
      };

      art?.addEventListener('pointermove', handlePointerMove);
      art?.addEventListener('pointerleave', resetPointer);
      desktopPointer.addEventListener('change', resetPointer);
      cleanups.push(() => {
        art?.removeEventListener('pointermove', handlePointerMove);
        art?.removeEventListener('pointerleave', resetPointer);
        desktopPointer.removeEventListener('change', resetPointer);
        resetPointer();
      });

      section._aethereAboutCleanup = () => {
        window.clearTimeout(revealTimer);
        cleanups.forEach((cleanup) => cleanup());
        delete section._aethereAboutCleanup;
      };
    });
  };

  initializeAbout();

  document.addEventListener('shopify:section:load', (event) => initializeAbout(event.target));
  document.addEventListener('shopify:section:unload', (event) => {
    const section = event.target.matches?.(SECTION_SELECTOR)
      ? event.target
      : event.target.querySelector?.(SECTION_SELECTOR);
    section?._aethereAboutCleanup?.();
  });
})();
