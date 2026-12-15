/* Card star rating element (snippets/wave-card-rating.liquid). Loaded once from layout/theme.liquid, not per card. */
if (!customElements.get('wave-card-rating')) {
  const wcrRequests = new Map();
  const wcrStats = (store, skus) => {
    const key = 'wcr:' + store + ':' + skus;
    if (wcrRequests.has(key)) return wcrRequests.get(key);
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem(key)); } catch (e) {}
    const url = new URL('https://api.reviews.io/product/review');
    url.searchParams.set('store', store);
    url.searchParams.set('sku', skus);
    url.searchParams.set('per_page', 1);
    url.searchParams.set('page', 0);
    const request = cached ? Promise.resolve(cached) : fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data) => {
        const stats = { count: Number(data && data.stats && data.stats.count) || 0, average: Number(data && data.stats && data.stats.average) || 0 };
        try { sessionStorage.setItem(key, JSON.stringify(stats)); } catch (e) {}
        return stats;
      });
    wcrRequests.set(key, request);
    return request;
  };
  customElements.define('wave-card-rating', class extends HTMLElement {
    connectedCallback() {
      if (this.dataset.started) return;
      this.dataset.started = '1';
      const start = () => wcrStats(this.dataset.store, this.dataset.skus).then((s) => this.render(s)).catch(() => { this.hidden = true; });
      // Only fetch once the card is near the screen, so long collections don't fire every request up front.
      if (!('IntersectionObserver' in window)) return start();
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
      }, { rootMargin: '400px' });
      io.observe(this);
    }
    render(stats) {
      const count = stats.count;
      const average = Math.min(5, Math.max(0, stats.average));
      if (!count) { this.hidden = true; return; }
      this.querySelector('[data-wcr-average]').textContent = average.toFixed(1);
      const countEl = this.querySelector('[data-wcr-count]');
      if (countEl) countEl.textContent = '(' + count.toLocaleString('en-GB') + ')';
      this.setAttribute('role', 'img');
      this.setAttribute('aria-label', 'Rated ' + average.toFixed(1) + ' out of 5 from ' + count + (count === 1 ? ' review' : ' reviews'));
      this.classList.add('is-ready');
    }
  });
}
