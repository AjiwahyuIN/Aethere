if (!customElements.get('aethere-product-catalog')) {
  class AethereProductCatalog extends HTMLElement {
    connectedCallback() {
      this.cards = Array.from(this.querySelectorAll('[data-product-card]'));
      this.filterButtons = Array.from(this.querySelectorAll('[data-product-filter]'));
      this.searchInput = this.querySelector('[data-product-search]');
      this.searchForm = this.querySelector('[data-product-search-form]');
      this.emptyState = this.querySelector('[data-product-empty]');
      this.status = this.querySelector('[data-product-status]');
      this.loader = this.querySelector('[data-product-loader]');
      this.grid = this.querySelector('.aethere-products__grid');
      this.activeFilter = 'all';
      this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

      this.cards.forEach((card, index) => card.style.setProperty('--product-index', index));

      this.onInput = this.handleInput.bind(this);
      this.onSubmit = this.handleSubmit.bind(this);
      this.onClick = this.handleClick.bind(this);

      this.searchInput?.addEventListener('input', this.onInput);
      this.searchForm?.addEventListener('submit', this.onSubmit);
      this.addEventListener('click', this.onClick);

      this.setupEntrance();
      this.applyFilters();
    }

    disconnectedCallback() {
      window.clearTimeout(this.inputTimer);
      window.clearTimeout(this.updateTimer);
      this.entranceObserver?.disconnect();
      this.searchInput?.removeEventListener('input', this.onInput);
      this.searchForm?.removeEventListener('submit', this.onSubmit);
      this.removeEventListener('click', this.onClick);
    }

    normalize(value) {
      return value.toLocaleLowerCase().trim();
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
          this.classList.add('is-revealed');
          this.entranceObserver.disconnect();
        },
        { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
      );
      this.entranceObserver.observe(this);
    }

    handleInput() {
      window.clearTimeout(this.inputTimer);
      window.clearTimeout(this.updateTimer);
      this.inputTimer = window.setTimeout(() => this.requestUpdate(), 220);
    }

    handleSubmit(event) {
      event.preventDefault();
      window.clearTimeout(this.inputTimer);
      this.requestUpdate();
    }

    handleClick(event) {
      const filterButton = event.target.closest('[data-product-filter]');
      if (!filterButton) return;

      window.clearTimeout(this.inputTimer);
      this.activeFilter = this.normalize(filterButton.dataset.productFilter || 'all');
      this.updateFilterButtons();
      this.requestUpdate();
    }

    requestUpdate() {
      window.clearTimeout(this.updateTimer);
      this.startLoading();
      this.updateTimer = window.setTimeout(
        () => {
          this.applyFilters();
          this.finishLoading();
        },
        this.reduceMotion.matches ? 240 : 560,
      );
    }

    startLoading() {
      this.setAttribute('aria-busy', 'true');
      this.grid?.classList.add('is-loading');
      if (this.loader) this.loader.hidden = false;
    }

    finishLoading() {
      this.removeAttribute('aria-busy');
      this.grid?.classList.remove('is-loading');
      if (this.loader) this.loader.hidden = true;
      if (this.reduceMotion.matches) return;

      this.visibleCards.forEach((card, index) => {
        card.classList.remove('is-result-entering');
        card.style.setProperty('--result-index', index);
      });

      window.requestAnimationFrame(() => {
        this.visibleCards.forEach((card) => card.classList.add('is-result-entering'));
      });
    }

    updateFilterButtons() {
      this.filterButtons.forEach((button) => {
        const isActive = this.normalize(button.dataset.productFilter || '') === this.activeFilter;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });
    }

    applyFilters() {
      const query = this.normalize(this.searchInput?.value || '');
      this.visibleCards = [];

      this.cards.forEach((card) => {
        const categoryMatches =
          this.activeFilter === 'all' || this.normalize(card.dataset.productCategory || '') === this.activeFilter;
        const searchMatches = !query || this.normalize(card.dataset.productSearch || '').includes(query);
        const isVisible = categoryMatches && searchMatches;

        card.hidden = !isVisible;
        card.classList.remove('is-result-entering');
        if (isVisible) this.visibleCards.push(card);
      });

      this.updateFilterButtons();
      if (this.emptyState) this.emptyState.hidden = this.visibleCards.length !== 0;
      if (this.status) this.status.textContent = `${this.visibleCards.length} products shown`;
    }
  }

  customElements.define('aethere-product-catalog', AethereProductCatalog);
}
