if (!customElements.get('aethere-testimonials')) {
  class AethereTestimonials extends HTMLElement {
    connectedCallback() {
      this.slides = Array.from(this.querySelectorAll('[data-testimonial-slide]'));
      this.previews = Array.from(this.querySelectorAll('[data-testimonial-preview]'));
      this.dots = Array.from(this.querySelectorAll('[data-testimonial-dot]'));
      this.status = this.querySelector('[data-testimonial-status]');

      if (!this.slides.length) return;

      this.currentIndex = Math.max(
        0,
        this.slides.findIndex((slide) => slide.classList.contains('is-active'))
      );

      this.onClick = this.handleClick.bind(this);
      this.onKeydown = this.handleKeydown.bind(this);
      this.onBlockSelect = this.handleBlockSelect.bind(this);

      this.addEventListener('click', this.onClick);
      this.addEventListener('keydown', this.onKeydown);
      document.addEventListener('shopify:block:select', this.onBlockSelect);
      this.update(false);
    }

    disconnectedCallback() {
      this.removeEventListener('click', this.onClick);
      this.removeEventListener('keydown', this.onKeydown);
      document.removeEventListener('shopify:block:select', this.onBlockSelect);
    }

    handleClick(event) {
      const control = event.target.closest('[data-testimonial-action]');
      if (!control) return;

      const action = control.dataset.testimonialAction;

      if (action === 'next' || action === 'preview') {
        this.goTo(this.currentIndex + 1);
      } else if (action === 'previous') {
        this.goTo(this.currentIndex - 1);
      } else if (action === 'select') {
        this.goTo(Number(control.dataset.slideIndex));
      }
    }

    handleKeydown(event) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

      event.preventDefault();
      this.goTo(this.currentIndex + (event.key === 'ArrowRight' ? 1 : -1));
    }

    handleBlockSelect(event) {
      if (!window.Shopify?.designMode) return;

      const selectedSlide = this.slides.find((slide) => slide.dataset.blockId === event.detail.blockId);
      if (selectedSlide) this.goTo(this.slides.indexOf(selectedSlide), false);
    }

    goTo(index, announce = true) {
      this.currentIndex = (index + this.slides.length) % this.slides.length;
      this.update(announce);
    }

    update(announce = true) {
      this.slides.forEach((slide, index) => {
        const isActive = index === this.currentIndex;
        slide.classList.toggle('is-active', isActive);
        slide.setAttribute('aria-hidden', String(!isActive));
      });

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

      if (announce && this.status) {
        this.status.textContent = `Slide ${this.currentIndex + 1} of ${this.slides.length}`;
      }
    }
  }

  customElements.define('aethere-testimonials', AethereTestimonials);
}
