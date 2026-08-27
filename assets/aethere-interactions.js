(() => {
  const interactionRootSelector = 'aethere-product-catalog';
  const interactiveSelector = 'a[href], button, summary, [role="button"]';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const activeAnimations = new WeakMap();
  const letterPositions = [
    [-10, 5],
    [7, -6],
    [-5, 8],
    [9, -4],
    [-7, -7],
    [6, 7],
    [10, -5],
  ];
  let activeElement = null;
  let frame = 0;

  const isUnavailable = (element) =>
    !element ||
    element.matches(':disabled, [aria-disabled="true"], [data-no-aethere-hover]') ||
    Boolean(element.closest('[data-shopify-editor-section], .shopify-section-selector'));

  const hasVisibleText = (element) => {
    const clone = element.cloneNode(true);
    clone.querySelectorAll('.visually-hidden, script, style').forEach((node) => node.remove());
    return clone.textContent.trim().length > 0;
  };

  const setupLetterHover = (element) => {
    if (!element || element.dataset.aethereLetterHoverReady === 'true') return;
    const label = element.textContent.trim();
    if (!label) return;

    const visibleLabel = document.createElement('span');
    visibleLabel.className = 'aethere-letter-hover__label';
    visibleLabel.textContent = label;

    const motionLabel = document.createElement('span');
    motionLabel.className = 'aethere-letter-hover__motion';
    motionLabel.setAttribute('aria-hidden', 'true');

    Array.from(label).forEach((letter, index) => {
      const span = document.createElement('span');
      const position = letterPositions[index % letterPositions.length];
      span.textContent = letter === ' ' ? '\u00a0' : letter;
      span.style.setProperty('--cart-letter-index', index);
      span.style.setProperty('--cart-letter-x', `${position[0]}px`);
      span.style.setProperty('--cart-letter-y', `${position[1]}px`);
      motionLabel.appendChild(span);
    });

    element.replaceChildren(visibleLabel, motionLabel);
    element.dataset.aethereLetterHoverReady = 'true';
  };

  const enhanceRoot = (root) => {
    root.querySelectorAll('[data-aethere-letter-hover]').forEach(setupLetterHover);
    root.querySelectorAll(interactiveSelector).forEach(classify);
  };

  const classify = (element) => {
    if (!element?.closest(interactionRootSelector)) return null;
    if (element.matches('[data-no-aethere-hover]')) {
      element.classList.remove(
        'aethere-interactive',
        'aethere-interactive--button',
        'aethere-interactive--icon',
        'aethere-interactive--link',
        'is-aethere-hovering',
        'is-aethere-pressing',
      );
      element.style.removeProperty('--aethere-interaction-x');
      element.style.removeProperty('--aethere-interaction-y');
      return null;
    }
    if (element.classList.contains('aethere-interactive')) return element;

    element.classList.add('aethere-interactive');

    const isButton =
      element.matches('button, summary, [role="button"], .button, .shopify-payment-button__button') ||
      element.classList.contains('aethere-products__button');
    const isIcon =
      element.matches(
        '.header__icon, .drawer__close, .slider-button, .modal__close-button, [class*="icon-button"]',
      ) || !hasVisibleText(element);

    if (isButton) element.classList.add('aethere-interactive--button');
    if (isIcon) element.classList.add('aethere-interactive--icon');

    if (
      element.matches('a[href]') &&
      hasVisibleText(element) &&
      !element.querySelector('img, picture, video') &&
      getComputedStyle(element).backgroundImage === 'none' &&
      !element.matches('.header__heading-link, .aethere-wordmark')
    ) {
      element.classList.add('aethere-interactive--link');
    }

    return element;
  };

  const findInteractive = (target) => classify(target.closest?.(interactiveSelector));

  const alphaColor = (element, alpha) => {
    const color = getComputedStyle(element).color;
    const values = color.match(/[\d.]+/g);
    if (!values || values.length < 3) return `rgba(0, 0, 0, ${alpha})`;
    return `rgba(${values[0]}, ${values[1]}, ${values[2]}, ${alpha})`;
  };

  const pulse = (element) => {
    if (reduceMotion.matches || !element.animate || isUnavailable(element)) return;

    activeAnimations.get(element)?.forEach((animation) => animation.cancel());
    const softColor = alphaColor(element, 0.3);
    const faintColor = alphaColor(element, 0.1);
    const animations = [
      element.animate(
        [
          { textShadow: '0 0 0 transparent', offset: 0 },
          { textShadow: `-2px 0 ${faintColor}, 2px 0 ${softColor}`, offset: 0.34 },
          { textShadow: `1px 0 ${faintColor}, -1px 0 ${faintColor}`, offset: 0.68 },
          { textShadow: '0 0 0 transparent', offset: 1 },
        ],
        { duration: 460, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      ),
    ];

    if (element.classList.contains('aethere-interactive--button')) {
      const originalShadow = getComputedStyle(element).boxShadow;
      animations.push(
        element.animate(
          [
            { boxShadow: originalShadow },
            { boxShadow: `inset 7px 0 0 -6px ${softColor}, inset -7px 0 0 -6px ${softColor}` },
            { boxShadow: originalShadow },
          ],
          { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
        ),
      );
    }

    activeAnimations.set(element, animations);
  };

  const reset = (element) => {
    if (!element) return;
    element.classList.remove('is-aethere-hovering', 'is-aethere-pressing');
    element.style.setProperty('--aethere-interaction-x', '0px');
    element.style.setProperty('--aethere-interaction-y', '0px');
    if (activeElement === element) activeElement = null;
  };

  document.addEventListener('pointerover', (event) => {
    if (!finePointer.matches) return;
    const element = findInteractive(event.target);
    if (isUnavailable(element) || element.contains(event.relatedTarget)) return;
    activeElement = element;
    element.classList.add('is-aethere-hovering');
    pulse(element);
  });

  document.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || !activeElement || reduceMotion.matches || frame) return;
    const pointerX = event.clientX;
    const pointerY = event.clientY;

    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!activeElement) return;
      const bounds = activeElement.getBoundingClientRect();
      const relativeX = (pointerX - (bounds.left + bounds.width / 2)) / Math.max(bounds.width / 2, 1);
      const relativeY = (pointerY - (bounds.top + bounds.height / 2)) / Math.max(bounds.height / 2, 1);
      activeElement.style.setProperty('--aethere-interaction-x', `${Math.max(-1, Math.min(1, relativeX)) * 2.6}px`);
      activeElement.style.setProperty('--aethere-interaction-y', `${Math.max(-1, Math.min(1, relativeY)) * 1.8}px`);
    });
  });

  document.addEventListener('pointerout', (event) => {
    const element = event.target.closest?.(interactiveSelector);
    if (!element?.closest(interactionRootSelector) || element.contains(event.relatedTarget)) return;
    reset(element);
  });

  document.addEventListener('pointerdown', (event) => {
    const element = findInteractive(event.target);
    if (isUnavailable(element)) return;
    element.classList.add('is-aethere-pressing');
  });

  ['pointerup', 'pointercancel'].forEach((eventName) => {
    document.addEventListener(eventName, (event) => {
      const element = event.target.closest?.(interactionRootSelector)?.querySelector('.is-aethere-pressing');
      element?.classList.remove('is-aethere-pressing');
      activeElement?.classList.remove('is-aethere-pressing');
    });
  });

  document.addEventListener('focusin', (event) => classify(event.target.closest?.(interactiveSelector)));

  document.querySelectorAll(interactionRootSelector).forEach((root) => {
    enhanceRoot(root);
  });

  document.querySelectorAll('.aethere-interactive').forEach((element) => {
    if (element.closest(interactionRootSelector)) return;
    element.classList.remove(
      'aethere-interactive',
      'aethere-interactive--button',
      'aethere-interactive--icon',
      'aethere-interactive--link',
      'is-aethere-hovering',
      'is-aethere-pressing',
    );
    element.style.removeProperty('--aethere-interaction-x');
    element.style.removeProperty('--aethere-interaction-y');
  });

  document.addEventListener('shopify:section:load', (event) => {
    const roots = event.target.matches?.(interactionRootSelector)
      ? [event.target]
      : event.target.querySelectorAll(interactionRootSelector);
    roots.forEach(enhanceRoot);
  });
})();
