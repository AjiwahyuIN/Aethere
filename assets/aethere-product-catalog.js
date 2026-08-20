if (!customElements.get('aethere-product-catalog')) {
  class AethereProductCatalog extends HTMLElement {
    connectedCallback() {
      this.cards = Array.from(this.querySelectorAll('[data-product-card]'));
      this.filterButtons = Array.from(this.querySelectorAll('[data-product-filter]'));
      this.searchInput = this.querySelector('[data-product-search]');
      this.searchForm = this.querySelector('[data-product-search-form]');
      this.emptyState = this.querySelector('[data-product-empty]');
      this.status = this.querySelector('[data-product-status]');
      this.activeFilter = 'all';

      this.onInput = this.update.bind(this);
      this.onSubmit = this.handleSubmit.bind(this);
      this.onClick = this.handleClick.bind(this);

      this.searchInput?.addEventListener('input', this.onInput);
      this.searchForm?.addEventListener('submit', this.onSubmit);
      this.addEventListener('click', this.onClick);
      this.update();
    }

    disconnectedCallback() {
      this.searchInput?.removeEventListener('input', this.onInput);
      this.searchForm?.removeEventListener('submit', this.onSubmit);
      this.removeEventListener('click', this.onClick);
    }

    normalize(value) {
      return value.toLocaleLowerCase().trim();
    }

    handleSubmit(event) {
      event.preventDefault();
      this.update();
    }

    handleClick(event) {
      const filterButton = event.target.closest('[data-product-filter]');
      if (!filterButton) return;

      this.activeFilter = this.normalize(filterButton.dataset.productFilter || 'all');
      this.update();
    }

    update() {
      const query = this.normalize(this.searchInput?.value || '');
      let visibleCount = 0;

      this.cards.forEach((card) => {
        const categoryMatches =
          this.activeFilter === 'all' || this.normalize(card.dataset.productCategory || '') === this.activeFilter;
        const searchMatches = !query || this.normalize(card.dataset.productSearch || '').includes(query);
        const isVisible = categoryMatches && searchMatches;

        card.hidden = !isVisible;
        if (isVisible) visibleCount += 1;
      });

      this.filterButtons.forEach((button) => {
        const isActive = this.normalize(button.dataset.productFilter || '') === this.activeFilter;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });

      if (this.emptyState) this.emptyState.hidden = visibleCount !== 0;
      if (this.status) this.status.textContent = `${visibleCount} products shown`;
    }
  }

  customElements.define('aethere-product-catalog', AethereProductCatalog);
}
