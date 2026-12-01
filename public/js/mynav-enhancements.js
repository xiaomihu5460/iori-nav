(function () {
  'use strict';

  const STORAGE_KEYS = {
    favorites: 'mynav:favorites:v1',
    pinned: 'mynav:pinned:v1',
    filter: 'mynav:home-filter:v1'
  };

  function readSet(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return new Set(Array.isArray(value) ? value.map(String) : []);
    } catch (_) {
      return new Set();
    }
  }

  function writeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(Array.from(value))); } catch (_) {}
  }

  function init() {
    const grid = document.getElementById('sitesGrid');
    if (!grid) return;

    const favorites = readSet(STORAGE_KEYS.favorites);
    const pinned = readSet(STORAGE_KEYS.pinned);
    function readPreference(key, fallback) {
      try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; }
    }

    let activeFilter = ['all', 'favorites', 'pinned'].includes(readPreference(STORAGE_KEYS.filter, 'all'))
      ? readPreference(STORAGE_KEYS.filter, 'all') : 'all';

    const toolbar = document.createElement('nav');
    toolbar.className = 'mynav-toolbar';
    toolbar.setAttribute('aria-label', '书签筛选');
    toolbar.innerHTML = [
      '<div class="mynav-toolbar-heading"><span class="mynav-toolbar-title">我的书签</span><span class="mynav-toolbar-subtitle">快速访问常用网站</span></div>',
      '<div class="mynav-filter-group" role="group" aria-label="筛选书签">',
      '<button type="button" class="mynav-filter-btn" data-filter="all">全部</button>',
      '<button type="button" class="mynav-filter-btn" data-filter="favorites">★ 收藏</button>',
      '<button type="button" class="mynav-filter-btn" data-filter="pinned">📌 置顶</button>',
      '</div>',
      '<span class="mynav-toolbar-count" aria-live="polite"></span>'
    ].join('');

    if (grid.parentElement) grid.parentElement.insertBefore(toolbar, grid);

    function ensureCardActions(card) {
      const id = String(card.getAttribute('data-id') || '');
      if (!id || card.querySelector('.mynav-card-actions')) return;
      const actions = document.createElement('div');
      actions.className = 'mynav-card-actions';
      actions.innerHTML =
        '<button type="button" class="mynav-card-action mynav-favorite-action" data-action="favorite" aria-label="收藏网站" title="收藏网站"><span aria-hidden="true">☆</span></button>' +
        '<button type="button" class="mynav-card-action mynav-pin-action" data-action="pin" aria-label="置顶网站" title="置顶网站"><span aria-hidden="true">＋</span></button>';
      card.appendChild(actions);
    }

    function refresh() {
      const cards = Array.from(grid.querySelectorAll('.site-card[data-id]'));
      cards.forEach((card, index) => {
        ensureCardActions(card);
        const id = String(card.getAttribute('data-id'));
        const isFavorite = favorites.has(id);
        const isPinned = pinned.has(id);
        const fav = card.querySelector('[data-action="favorite"]');
        const pin = card.querySelector('[data-action="pin"]');

        card.classList.toggle('mynav-is-favorite', isFavorite);
        card.classList.toggle('mynav-is-pinned', isPinned);
        card.classList.toggle('mynav-filter-hidden',
          (activeFilter === 'favorites' && !isFavorite) ||
          (activeFilter === 'pinned' && !isPinned));
        card.style.order = isPinned ? '-1' : String(index);

        if (fav) {
          fav.classList.toggle('is-active', isFavorite);
          fav.setAttribute('aria-pressed', String(isFavorite));
          fav.setAttribute('aria-label', isFavorite ? '取消收藏' : '收藏网站');
          fav.title = isFavorite ? '取消收藏' : '收藏网站';
          const favoriteLabel = isFavorite ? '★' : '☆';
          if (fav.firstElementChild.textContent !== favoriteLabel) {
            fav.firstElementChild.textContent = favoriteLabel;
          }
        }
        if (pin) {
          pin.classList.toggle('is-active', isPinned);
          pin.setAttribute('aria-pressed', String(isPinned));
          pin.setAttribute('aria-label', isPinned ? '取消置顶' : '置顶网站');
          pin.title = isPinned ? '取消置顶' : '置顶网站';
          const pinLabel = isPinned ? '📌' : '⌖';
          if (pin.firstElementChild.textContent !== pinLabel) {
            pin.firstElementChild.textContent = pinLabel;
          }
        }
      });

      toolbar.querySelectorAll('[data-filter]').forEach(button => {
        const selected = button.dataset.filter === activeFilter;
        button.classList.toggle('is-active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });

      const visible = cards.filter(card => !card.classList.contains('mynav-filter-hidden'));
      const count = toolbar.querySelector('.mynav-toolbar-count');
      if (count) count.textContent = activeFilter === 'favorites'
        ? visible.length + ' 个收藏'
        : activeFilter === 'pinned' ? visible.length + ' 个置顶' : cards.length + ' 个网站';
      toolbar.classList.toggle('mynav-toolbar-empty', visible.length === 0 && cards.length > 0);
    }

    toolbar.addEventListener('click', event => {
      const button = event.target.closest('[data-filter]');
      if (!button) return;
      activeFilter = button.dataset.filter;
      try { localStorage.setItem(STORAGE_KEYS.filter, activeFilter); } catch (_) {}
      refresh();
    });

    grid.addEventListener('click', event => {
      const button = event.target.closest('[data-action]');
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      const card = button.closest('.site-card[data-id]');
      if (!card) return;
      const id = String(card.getAttribute('data-id'));
      const set = button.dataset.action === 'favorite' ? favorites : pinned;
      const key = button.dataset.action === 'favorite' ? STORAGE_KEYS.favorites : STORAGE_KEYS.pinned;
      if (set.has(id)) set.delete(id);
      else set.add(id);
      writeSet(key, set);
      refresh();
    });

    const observer = new MutationObserver(() => refresh());
    observer.observe(grid, { childList: true, subtree: true });
    refresh();
    window.addEventListener('storage', event => {
      if (event.key === STORAGE_KEYS.favorites || event.key === STORAGE_KEYS.pinned) {
        const nextFavorites = readSet(STORAGE_KEYS.favorites);
        const nextPinned = readSet(STORAGE_KEYS.pinned);
        favorites.clear(); nextFavorites.forEach(value => favorites.add(value));
        pinned.clear(); nextPinned.forEach(value => pinned.add(value));
        refresh();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
