if (!customElements.get('aethere-testimonials')) {
  class AethereTestimonials extends HTMLElement {
    connectedCallback() {
      this.slides = Array.from(this.querySelectorAll('[data-testimonial-slide]'));
      this.previews = Array.from(this.querySelectorAll('[data-testimonial-preview]'));
      this.dots = Array.from(this.querySelectorAll('[data-testimonial-dot]'));
      this.status = this.querySelector('[data-testimonial-status]');
      this.stage = this.querySelector('.aethere-testimonials__stage');
      this.orbit = this.querySelector('.aethere-testimonials__orbit');
      this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

      if (!this.slides.length) return;

      this.slides.forEach((slide) => this.prepareQuote(slide.querySelector('.aethere-testimonials__quote')));
      this.currentIndex = Math.max(
        0,
        this.slides.findIndex((slide) => slide.classList.contains('is-active')),
      );

      this.onClick = this.handleClick.bind(this);
      this.onKeydown = this.handleKeydown.bind(this);
      this.onBlockSelect = this.handleBlockSelect.bind(this);
      this.onPointerMove = this.handlePointerMove.bind(this);
      this.onPointerLeave = this.resetPointerDepth.bind(this);

      this.addEventListener('click', this.onClick);
      this.addEventListener('keydown', this.onKeydown);
      this.stage?.addEventListener('pointermove', this.onPointerMove);
      this.stage?.addEventListener('pointerleave', this.onPointerLeave);
      document.addEventListener('shopify:block:select', this.onBlockSelect);

      this.setupEntrance();
      this.update(false, false);
    }

    disconnectedCallback() {
      this.removeEventListener('click', this.onClick);
      this.removeEventListener('keydown', this.onKeydown);
      this.stage?.removeEventListener('pointermove', this.onPointerMove);
      this.stage?.removeEventListener('pointerleave', this.onPointerLeave);
      document.removeEventListener('shopify:block:select', this.onBlockSelect);
      this.entranceObserver?.disconnect();
      window.clearTimeout(this.transitionTimer);
      window.clearTimeout(this.revealTimer);
      window.cancelAnimationFrame(this.entryFrame);
      this.resetPointerDepth();
    }

    prepareQuote(quote) {
      if (!quote || quote.dataset.aethereMotionReady === 'true') return;
      const accessibleLabel = quote.textContent.replace(/\s+/g, ' ').trim();
      const textNodes = [];
      const walker = document.createTreeWalker(quote, NodeFilter.SHOW_TEXT);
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
          word.className = 'aethere-testimonials__motion-word';
          word.setAttribute('aria-hidden', 'true');
          word.style.setProperty('--testimonial-word-index', wordIndex);
          word.textContent = part;
          fragment.appendChild(word);
          wordIndex += 1;
        });
        textNode.replaceWith(fragment);
      });

      if (accessibleLabel) quote.setAttribute('aria-label', accessibleLabel);
      quote.dataset.aethereMotionReady = 'true';
    }

    setupEntrance() {
      this.classList.add('is-motion-ready');
      if (this.reduceMotion.matches || !('IntersectionObserver' in window)) {
        this.classList.add('is-revealed');
        return;
      }

      this.entranceObserver = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          this.revealTimer = window.setTimeout(() => this.classList.add('is-revealed'), 120);
          this.entranceObserver.disconnect();
        },
        { rootMargin: '0px 0px -10% 0px', threshold: 0.14 },
      );
      this.entranceObserver.observe(this);
    }

    handlePointerMove(event) {
      if (!this.finePointer.matches || this.reduceMotion.matches || !this.stage) return;
      const bounds = this.stage.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
      const y = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
      const activeImage = this.slides[this.currentIndex]?.querySelector('.aethere-testimonials__image');

      activeImage?.style.setProperty('--testimonial-image-x', `${(x * 10).toFixed(2)}px`);
      activeImage?.style.setProperty('--testimonial-image-y', `${(y * 8).toFixed(2)}px`);
      this.orbit?.style.setProperty('--testimonial-orbit-x', `${(x * -12).toFixed(2)}px`);
      this.orbit?.style.setProperty('--testimonial-orbit-y', `${(y * -9).toFixed(2)}px`);
      this.orbit?.style.setProperty('--testimonial-orbit-rotate', `${(x * 8).toFixed(2)}deg`);
    }

    resetPointerDepth() {
      this.slides?.forEach((slide) => {
        const image = slide.querySelector('.aethere-testimonials__image');
        image?.style.removeProperty('--testimonial-image-x');
        image?.style.removeProperty('--testimonial-image-y');
      });
      this.orbit?.style.removeProperty('--testimonial-orbit-x');
      this.orbit?.style.removeProperty('--testimonial-orbit-y');
      this.orbit?.style.removeProperty('--testimonial-orbit-rotate');
    }

    handleClick(event) {
      const control = event.target.closest('[data-testimonial-action]');
      if (!control) return;

      const action = control.dataset.testimonialAction;
      if (action === 'next' || action === 'preview') {
        this.goTo(this.currentIndex + 1, true, 'next');
      } else if (action === 'previous') {
        this.goTo(this.currentIndex - 1, true, 'previous');
      } else if (action === 'select') {
        const targetIndex = Number(control.dataset.slideIndex);
        this.goTo(targetIndex, true, targetIndex >= this.currentIndex ? 'next' : 'previous');
      }
    }

    handleKeydown(event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 'next' : 'previous';
      this.goTo(this.currentIndex + (direction === 'next' ? 1 : -1), true, direction);
    }

    handleBlockSelect(event) {
      if (!window.Shopify?.designMode) return;

      const selectedSlide = this.slides.find((slide) => slide.dataset.blockId === event.detail.blockId);
      if (selectedSlide) this.goTo(this.slides.indexOf(selectedSlide), false, 'next', false);
    }

    goTo(index, announce = true, direction = 'next', animate = true) {
      const nextIndex = (index + this.slides.length) % this.slides.length;
      if (nextIndex === this.currentIndex) return;

      const previousIndex = this.currentIndex;
      this.currentIndex = nextIndex;
      this.update(announce, animate, previousIndex, direction);
    }

    update(announce = true, animate = true, previousIndex = this.currentIndex, direction = 'next') {
      const shouldAnimate = animate && !this.reduceMotion.matches && previousIndex !== this.currentIndex;
      window.clearTimeout(this.transitionTimer);
      window.cancelAnimationFrame(this.entryFrame);

      this.slides.forEach((slide) => {
        slide.classList.remove(
          'is-entering--next',
          'is-entering--previous',
          'is-leaving--next',
          'is-leaving--previous',
        );
      });

      this.slides.forEach((slide, index) => {
        const isActive = index === this.currentIndex;
        slide.classList.toggle('is-active', isActive);
        slide.setAttribute('aria-hidden', String(!isActive));
      });

      if (shouldAnimate) {
        const incomingSlide = this.slides[this.currentIndex];
        const outgoingSlide = this.slides[previousIndex];
        incomingSlide?.classList.add(`is-entering--${direction}`);
        outgoingSlide?.classList.add(`is-leaving--${direction}`);

        this.entryFrame = window.requestAnimationFrame(() => {
          this.entryFrame = window.requestAnimationFrame(() => {
            incomingSlide?.classList.remove(`is-entering--${direction}`);
          });
        });
        this.transitionTimer = window.setTimeout(
          () => outgoingSlide?.classList.remove(`is-leaving--${direction}`),
          950,
        );
      }

      this.previews.forEach((preview, index) => {
        const isActive = index === this.currentIndex;
        preview.classList.toggle('is-active', isActive);
        preview.setAttribute('aria-hidden', String(!isActive));
        preview.tabIndex = isActive ? 0 : -1;
      });

      this.dots.forEach((dot, index) => {
        const isActive = index === this.currentIndex;
        dot.classList.toggle('is-active', isActive);
        dot.setAttribute('aria-current', isActive ? 'true' : 'false');
      });

      this.resetPointerDepth();
      if (announce && this.status) {
        this.status.textContent = `Slide ${this.currentIndex + 1} of ${this.slides.length}`;
      }
    }
  }

  customElements.define('aethere-testimonials', AethereTestimonials);
}
