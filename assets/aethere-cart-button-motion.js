(() => {
  const connectedButtons = new WeakSet();
  const startTimes = new WeakMap();
  const resetTimers = new WeakMap();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const wait = (duration) => new Promise((resolve) => window.setTimeout(resolve, duration));

  const letterPositions = [
    [-12, 6],
    [7, -7],
    [-6, 9],
    [10, -5],
    [-8, -8],
    [6, 8],
    [11, -6],
  ];

  const buildLoadingLabel = (button) => {
    const label = button.querySelector('[data-aethere-loading-label]');
    if (!label || label.childElementCount) return;

    Array.from(label.dataset.aethereLoadingLabel || 'WAIT').forEach((letter, index) => {
      const span = document.createElement('span');
      const position = letterPositions[index % letterPositions.length];
      span.textContent = letter === ' ' ? '\u00a0' : letter;
      span.style.setProperty('--cart-letter-index', index);
      span.style.setProperty('--cart-letter-x', `${position[0]}px`);
      span.style.setProperty('--cart-letter-y', `${position[1]}px`);
      label.appendChild(span);
    });
  };

  const connect = (button) => {
    if (!button || connectedButtons.has(button)) return;
    buildLoadingLabel(button);
    connectedButtons.add(button);
  };

  const start = (button) => {
    if (!button) return;
    window.clearTimeout(resetTimers.get(button));
    button.classList.remove('is-added', 'is-motion-error', 'is-transferring');
    button.classList.add('is-aethere-loading');
    startTimes.set(button, performance.now());
  };

  const animateTransferDot = async (button) => {
    if (reduceMotion.matches || !button?.animate) return;

    const sourceBounds = button.getBoundingClientRect();
    const cartTarget = document.querySelector('#cart-icon-bubble');
    const targetBounds = cartTarget?.getBoundingClientRect();
    if (!targetBounds?.width) return;

    const sourceX = sourceBounds.left + sourceBounds.width / 2;
    const sourceY = sourceBounds.top + sourceBounds.height / 2;
    const distanceX = targetBounds.left + targetBounds.width / 2 - sourceX;
    const distanceY = targetBounds.top + targetBounds.height / 2 - sourceY;
    const dot = document.createElement('span');
    dot.className = 'aethere-cart-transfer-dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.left = `${sourceX}px`;
    dot.style.top = `${sourceY}px`;
    document.body.appendChild(dot);

    const animation = dot.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.2)' },
        { opacity: 1, offset: 0.18, transform: 'translate(-50%, -50%) scale(1.15)' },
        {
          opacity: 1,
          offset: 0.58,
          transform: `translate(calc(-50% + ${distanceX * 0.58}px), calc(-50% + ${distanceY * 0.42 - 54}px)) scale(0.82)`,
        },
        {
          opacity: 0.35,
          transform: `translate(calc(-50% + ${distanceX}px), calc(-50% + ${distanceY}px)) scale(0.25)`,
        },
      ],
      { duration: 560, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' },
    );

    await animation.finished.catch(() => {});
    dot.remove();
  };

  const complete = async (button) => {
    if (!button) return;
    const startedAt = startTimes.get(button) || performance.now();
    const minimumDuration = reduceMotion.matches ? 160 : 680;
    await wait(Math.max(0, minimumDuration - (performance.now() - startedAt)));

    button.classList.add('is-transferring');
    await animateTransferDot(button);
    button.classList.remove('is-aethere-loading', 'is-transferring');
    button.classList.add('is-added');

    const resetTimer = window.setTimeout(() => button.classList.remove('is-added'), 1200);
    resetTimers.set(button, resetTimer);
  };

  const fail = (button) => {
    if (!button) return;
    button.classList.remove('is-aethere-loading', 'is-transferring');
    button.classList.add('is-motion-error');
    const resetTimer = window.setTimeout(() => button.classList.remove('is-motion-error'), 650);
    resetTimers.set(button, resetTimer);
  };

  const reset = (button) => {
    if (!button || button.classList.contains('is-added')) return;
    button.classList.remove('is-aethere-loading', 'is-transferring');
  };

  window.AethereCartMotion = { complete, connect, fail, reset, start };
})();
