class InfiniteScroll {
  constructor(container, fetcher, options = {}) {
    this.container = container;
    this.fetcher = fetcher;
    this.itemHeight = options.itemHeight || 50;
    this.bufferSize = options.bufferSize || 10;
    this.pageSize = options.pageSize || 20;
    this.totalItems = 0;
    this.items = [];
    this.cache = new Map();
    this.loading = false;
    this.currentPage = 0;
    this.allLoaded = false;

    this.container.style.position = 'relative';
    this.container.style.overflowY = 'auto';
    this.container.style.height = '400px';

    this.contentWrapper = document.createElement('div');
    this.contentWrapper.style.position = 'relative';
    this.contentWrapper.style.width = '100%';
    this.container.appendChild(this.contentWrapper);

    this.sentinel = document.createElement('div');
    this.sentinel.style.height = '1px';
    this.contentWrapper.appendChild(this.sentinel);

    this.observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !this.loading && !this.allLoaded) {
        this.loadNextPage();
      }
    }, { threshold: 0.1, root: this.container });
    this.observer.observe(this.sentinel);

    this.onScroll = this.onScroll.bind(this);
    this.container.addEventListener('scroll', this.onScroll);
    this.onScroll();
  }

  onScroll() {
    this.render();
  }

  async loadNextPage() {
    if (this.loading || this.allLoaded) return;
    this.loading = true;
    const page = this.currentPage + 1;
    if (this.cache.has(page)) {
      const data = this.cache.get(page);
      this.appendItems(data, page);
      this.loading = false;
      this.render();
      return;
    }
    try {
      const data = await this.fetcher(page, this.pageSize);
      if (data.length < this.pageSize) this.allLoaded = true;
      this.cache.set(page, data);
      this.appendItems(data, page);
    } catch (err) {
      console.error('Failed to load page', err);
    } finally {
      this.loading = false;
      this.render();
    }
  }

  appendItems(data, page) {
    this.currentPage = page;
    this.items = [...this.items, ...data];
    this.totalItems = this.items.length;
    this.contentWrapper.style.height = `${this.totalItems * this.itemHeight}px`;
    this.sentinel.style.position = 'absolute';
    this.sentinel.style.bottom = '0';
    this.sentinel.style.left = '0';
    this.sentinel.style.width = '1px';
    this.sentinel.style.height = '1px';
  }

  render() {
    const scrollTop = this.container.scrollTop;
    const containerHeight = this.container.clientHeight;
    const startIdx = Math.max(0, Math.floor(scrollTop / this.itemHeight) - this.bufferSize);
    const endIdx = Math.min(this.totalItems, Math.ceil((scrollTop + containerHeight) / this.itemHeight) + this.bufferSize);

    const fragment = document.createDocumentFragment();
    for (let i = startIdx; i < endIdx; i++) {
      const item = this.items[i];
      if (!item) continue;
      const div = document.createElement('div');
      div.className = 'list-item';
      div.style.position = 'absolute';
      div.style.top = `${i * this.itemHeight}px`;
      div.style.height = `${this.itemHeight}px`;
      div.style.left = '0';
      div.style.right = '0';
      div.textContent = item;
      div.dataset.index = i;
      fragment.appendChild(div);
    }

    while (this.contentWrapper.firstChild !== this.sentinel) {
      this.contentWrapper.removeChild(this.contentWrapper.firstChild);
    }
    this.contentWrapper.insertBefore(fragment, this.sentinel);
  }

  destroy() {
    this.container.removeEventListener('scroll', this.onScroll);
    this.observer.disconnect();
  }
}