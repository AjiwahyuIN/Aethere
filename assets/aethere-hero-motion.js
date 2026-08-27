(() => {
  const PRELOADER_SELECTOR = '[data-aethere-preloader]';
  const HERO_SELECTOR = '.aethere-hero';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const releasePreloader = () => {
    document.body.classList.remove('aethere-preloader-active');
    document.querySelector(PRELOADER_SELECTOR)?.remove();
    const headerLogo =
      document.querySelector('.aethere-header .aethere-wordmark') ||
      document.querySelector('.aethere-header .header__heading-logo-wrapper');
    headerLogo?.style.removeProperty('opacity');
    headerLogo?.style.removeProperty('visibility');

    document
      .querySelectorAll('.aethere-header header-drawer, .aethere-header .header__icons')
      .forEach((element) => {
        element.style.removeProperty('opacity');
        element.style.removeProperty('visibility');
        element.style.removeProperty('transform');
      });
  };

  const prepareHeroHeading = (heading) => {
    if (!heading || heading.dataset.aethereMotionReady === 'true') return;

    const accessibleLabel = heading.textContent.replace(/\s+/g, ' ').trim();
    const textNodes = [];
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    let currentNode = walker.nextNode();

    while (currentNode) {
      textNodes.push(currentNode);
      currentNode = walker.nextNode();
    }

    textNodes.forEach((textNode) => {
      const fragment = document.createDocumentFragment();
      textNode.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }

        const word = document.createElement('span');
        word.className = 'aethere-hero__motion-word';
        word.setAttribute('aria-hidden', 'true');
        word.textContent = part;
        fragment.appendChild(word);
      });
      textNode.replaceWith(fragment);
    });

    if (accessibleLabel) heading.setAttribute('aria-label', accessibleLabel);
    heading.dataset.aethereMotionReady = 'true';
  };

  const getHeroParts = (hero) => {
    const heading = hero?.querySelector('.aethere-hero__heading');
    prepareHeroHeading(heading);
    const words = heading ? Array.from(heading.querySelectorAll('.aethere-hero__motion-word')) : [];

    return {
      heading,
      words,
      regularWords: words.filter((word) => !word.closest('em')),
      accentWords: words.filter((word) => word.closest('em')),
      copyright: hero?.querySelector('.aethere-hero__copyright'),
      scroll: hero?.querySelector('.aethere-hero__scroll'),
    };
  };

  const setHeroStartState = (parts) => {
    if (!window.gsap) return;

    if (parts.heading) window.gsap.set(parts.heading, { autoAlpha: 1, x: 0, y: 0 });
    window.gsap.set(parts.regularWords, {
      autoAlpha: 0,
      x: (index) => [-28, 18, -14, 24, -20][index % 5],
      y: (index) => [18, -14, 24, -18, 12][index % 5],
    });
    window.gsap.set(parts.accentWords, {
      autoAlpha: 0,
      x: (index) => [24, -20, 16, -26][index % 4],
      y: (index) => [-20, 16, -12, 22][index % 4],
    });
    window.gsap.set([parts.copyright, parts.scroll].filter(Boolean), { autoAlpha: 0, y: 12 });
  };

  const addHeroReveal = (timeline, parts, position = 0) => {
    if (parts.regularWords.length) {
      timeline.to(
        parts.regularWords,
        { autoAlpha: 1, duration: 0.82, ease: 'power3.out', stagger: 0.055, x: 0, y: 0 },
        typeof position === 'number' ? position + 0.18 : position,
      );
    }

    if (parts.accentWords.length) {
      timeline.to(
        parts.accentWords,
        { autoAlpha: 1, duration: 0.86, ease: 'power3.out', stagger: 0.07, x: 0, y: 0 },
        typeof position === 'number' ? position + 0.28 : position,
      );
    }

    timeline.to(
      [parts.copyright, parts.scroll].filter(Boolean),
      { autoAlpha: 1, duration: 0.65, ease: 'power2.out', stagger: 0.08, y: 0 },
      typeof position === 'number' ? position + 0.68 : position,
    );
  };

  const setupStickyDepth = (hero) => {
    hero?._aethereStickyDepthCleanup?.();
    if (!hero) return;

    const section = hero.closest('.shopify-section');
    const frame = hero.querySelector('.aethere-hero__frame');
    const overlay = hero.querySelector('.aethere-hero__depth-overlay');
    const followingSection = section?.nextElementSibling;
    if (!section || !frame || !overlay || !followingSection) return;

    let animationFrame = null;

    const updateDepth = () => {
      animationFrame = null;
      const frameBounds = frame.getBoundingClientRect();
      const followingBounds = followingSection.getBoundingClientRect();
      const overlap = Math.max(0, frameBounds.bottom - followingBounds.top);
      const fadeDistance = Math.min(frameBounds.height * 0.32, 260);
      const progress = fadeDistance > 0 ? Math.min(overlap / fadeDistance, 1) : 0;
      const opacity = reduceMotion.matches && progress > 0 ? 0.24 : progress * 0.24;
      overlay.style.opacity = opacity.toFixed(3);
    };

    const requestDepthUpdate = () => {
      if (animationFrame !== null) return;
      animationFrame = window.requestAnimationFrame(updateDepth);
    };

    window.addEventListener('scroll', requestDepthUpdate, { passive: true });
    window.addEventListener('resize', requestDepthUpdate);
    requestDepthUpdate();

    hero._aethereStickyDepthCleanup = () => {
      window.removeEventListener('scroll', requestDepthUpdate);
      window.removeEventListener('resize', requestDepthUpdate);
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      overlay.style.removeProperty('opacity');
      delete hero._aethereStickyDepthCleanup;
    };
  };

  const setupDirectionalFullscreen = (hero) => {
    hero?._aethereFullscreenCleanup?.();
    if (!hero) return;

    let previousScrollY = window.scrollY;
    let accumulatedDistance = 0;
    let previousDirection = 0;
    let animationFrame = null;

    const setFullscreenState = (isFullscreen) => {
      hero.classList.toggle('aethere-hero--fullscreen', isFullscreen);
      if (isFullscreen) {
        hero.style.setProperty('padding', '0px');
      } else {
        hero.style.removeProperty('padding');
      }
    };

    const updateFullscreen = () => {
      animationFrame = null;
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - previousScrollY;
      const direction = Math.sign(delta);

      if (direction !== 0) {
        accumulatedDistance = direction === previousDirection ? accumulatedDistance + delta : delta;
        previousDirection = direction;
      }

      if (currentScrollY <= 8) {
        setFullscreenState(false);
        accumulatedDistance = 0;
      } else if (accumulatedDistance >= 18) {
        setFullscreenState(true);
        accumulatedDistance = 0;
      } else if (accumulatedDistance <= -18) {
        setFullscreenState(false);
        accumulatedDistance = 0;
      }

      previousScrollY = currentScrollY;
    };

    const requestFullscreenUpdate = () => {
      if (animationFrame !== null) return;
      animationFrame = window.requestAnimationFrame(updateFullscreen);
    };

    window.addEventListener('scroll', requestFullscreenUpdate, { passive: true });
    requestFullscreenUpdate();

    hero._aethereFullscreenCleanup = () => {
      window.removeEventListener('scroll', requestFullscreenUpdate);
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      setFullscreenState(false);
      delete hero._aethereFullscreenCleanup;
    };
  };

  const playHeroOnly = (hero) => {
    if (!hero || !window.gsap || reduceMotion.matches) return;

    hero._aethereHeroMotion?.revert();
    hero._aethereHeroMotion = window.gsap.context(() => {
      const parts = getHeroParts(hero);
      setHeroStartState(parts);
      const timeline = window.gsap.timeline({ defaults: { overwrite: 'auto' } });
      addHeroReveal(timeline, parts);
    }, hero);
  };

  const waitForPage = () => {
    const pageLoaded =
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));

    return Promise.race([pageLoaded, new Promise((resolve) => window.setTimeout(resolve, 3500))]);
  };

  const orbitAndGatherWordmark = (word) =>
    new Promise((resolve) => {
      const letters = word ? Array.from(word.querySelectorAll('.aethere-preloader__letter')) : [];
      if (!letters.length) {
        resolve();
        return;
      }

      const angleOffsets = [3.82, 2.18, 4.76, 0.82, 5.52, 1.42, 0.12];
      const radiusFactors = [1, 0.72, 0.88, 0.78, 0.94, 0.7, 1.04];
      const radiusX = Math.min(window.innerWidth * 0.38, 520);
      const radiusY = Math.min(window.innerHeight * 0.32, 340);
      const orbitSteps = 12;

      const getOrbitPosition = (index, step = 0) => {
        const angle = angleOffsets[index] + (Math.PI * 2 * step) / orbitSteps;
        return {
          x: Math.cos(angle) * radiusX * radiusFactors[index],
          y: Math.sin(angle) * radiusY * radiusFactors[index],
        };
      };

      window.gsap.set(letters, {
        opacity: 0.86,
        rotation: 0,
        x: (index) => getOrbitPosition(index).x,
        y: (index) => getOrbitPosition(index).y,
      });

      const orbitTimeline = window.gsap.timeline({ onComplete: resolve });
      for (let step = 1; step <= orbitSteps; step += 1) {
        orbitTimeline.to(letters, {
          duration: 0.07,
          ease: 'none',
          rotation: 0,
          x: (index) => getOrbitPosition(index, step).x,
          y: (index) => getOrbitPosition(index, step).y,
        });
      }

      orbitTimeline
        .to(letters, {
          duration: 0.72,
          ease: 'power4.inOut',
          opacity: 1,
          rotation: 0,
          stagger: { amount: 0.12, from: 'center' },
          x: 0,
          y: 0,
        })
        .fromTo(word, { scale: 0.985 }, { duration: 0.28, ease: 'power2.out', scale: 1 }, '-=0.1');
    });

  const getHeaderLogo = () =>
    document.querySelector('.aethere-header .aethere-wordmark') ||
    document.querySelector('.aethere-header .header__heading-logo-wrapper');

  const addLogoHandoff = (timeline, preloader, word) => {
    const headerLogo = getHeaderLogo();
    const wordBounds = word?.getBoundingClientRect();
    const targetBounds = headerLogo?.getBoundingClientRect();

    timeline.to(
      preloader,
      { backgroundColor: 'rgba(255, 255, 255, 0)', duration: 1.15, ease: 'power2.inOut' },
      0,
    );

    if (!word || !wordBounds?.width || !targetBounds?.width) {
      if (word) timeline.to(word, { autoAlpha: 0, duration: 0.72, ease: 'power2.in', scale: 0.2 }, 0);
      timeline.to(preloader, { autoAlpha: 0, duration: 0.18, onComplete: releasePreloader }, 0.98);
      return;
    }

    const targetScale = targetBounds.width / wordBounds.width;
    const targetX = targetBounds.left + targetBounds.width / 2 - (wordBounds.left + wordBounds.width / 2);
    const targetY = targetBounds.top + targetBounds.height / 2 - (wordBounds.top + wordBounds.height / 2);

    window.gsap.set(headerLogo, { autoAlpha: 0 });
    timeline
      .to(
        word,
        {
          duration: 1.08,
          ease: 'power4.inOut',
          scale: targetScale,
          transformOrigin: 'center center',
          x: targetX,
          y: targetY,
        },
        0,
      )
      .to(word, { autoAlpha: 0, duration: 0.14, ease: 'none' }, 0.96)
      .to(headerLogo, { autoAlpha: 1, duration: 0.14, ease: 'none' }, 0.96)
      .to(
        preloader,
        {
          autoAlpha: 0,
          duration: 0.18,
          ease: 'none',
          onComplete: releasePreloader,
        },
        1.06,
      );
  };

  const addHeaderControlsReveal = (timeline) => {
    const controls = [
      document.querySelector('.aethere-header header-drawer'),
      document.querySelector('.aethere-header .header__icons'),
    ].filter(Boolean);

    if (!controls.length) return;
    window.gsap.set(controls, {
      autoAlpha: 0,
      x: (index) => (index === 0 ? -12 : 12),
    });
    timeline.to(
      controls,
      {
        autoAlpha: 1,
        duration: 0.4,
        ease: 'power3.out',
        stagger: 0.04,
        x: 0,
      },
      0.55,
    );
  };

  const revealHeroImmediately = (hero) => {
    if (!hero || !window.gsap) return;
    const parts = getHeroParts(hero);
    window.gsap.set(
      [parts.heading, ...parts.words, parts.copyright, parts.scroll].filter(Boolean),
      { clearProps: 'all' },
    );
  };

  const initialize = async () => {
    const preloader = document.querySelector(PRELOADER_SELECTOR);
    const hero = document.querySelector(HERO_SELECTOR);
    setupStickyDepth(hero);
    setupDirectionalFullscreen(hero);

    if (!preloader) {
      playHeroOnly(hero);
      return;
    }

    if (!window.gsap || reduceMotion.matches || window.Shopify?.designMode) {
      releasePreloader();
      playHeroOnly(hero);
      return;
    }

    const word = preloader.querySelector('[data-aethere-preloader-word]');
    const parts = getHeroParts(hero);
    setHeroStartState(parts);

    await Promise.all([waitForPage(), orbitAndGatherWordmark(word)]);

    const exitTimeline = window.gsap.timeline({
      defaults: { overwrite: 'auto' },
    });

    addLogoHandoff(exitTimeline, preloader, word);
    addHeaderControlsReveal(exitTimeline);
    addHeroReveal(exitTimeline, parts, 0.22);
  };

  initialize().catch(() => {
    releasePreloader();
    revealHeroImmediately(document.querySelector(HERO_SELECTOR));
  });

  document.addEventListener('shopify:section:load', (event) => {
    const hero = event.target.matches?.(HERO_SELECTOR) ? event.target : event.target.querySelector?.(HERO_SELECTOR);
    setupStickyDepth(hero);
    setupDirectionalFullscreen(hero);
    playHeroOnly(hero);
  });

  document.addEventListener('shopify:section:unload', (event) => {
    const hero = event.target.matches?.(HERO_SELECTOR) ? event.target : event.target.querySelector?.(HERO_SELECTOR);
    hero?._aethereStickyDepthCleanup?.();
    hero?._aethereFullscreenCleanup?.();
    hero?._aethereHeroMotion?.revert();
  });
})();
