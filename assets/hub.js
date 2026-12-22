/* 하루놀이터 허브 — games.json을 읽어 카드 목록을 렌더링 */
(function () {
  'use strict';

  var grid = document.getElementById('card-grid');
  var errorBox = document.getElementById('load-error');
  var retryBtn = document.getElementById('retry-btn');
  var countEl = document.getElementById('item-count');
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));

  var state = { items: [], filter: 'all' };

  function categoryOf(item) {
    return item.category === 'test' ? 'test' : 'game';
  }

  function createCard(item) {
    var cat = categoryOf(item);
    var card = document.createElement('a');
    card.className = 'card card--' + cat;
    card.href = item.path;
    card.setAttribute('aria-label', item.title + ' — ' + (item.subtitle || ''));

    var top = document.createElement('div');
    top.className = 'card-top';

    var emoji = document.createElement('span');
    emoji.className = 'card-emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = item.emoji || '🎮';
    top.appendChild(emoji);

    var badges = document.createElement('div');
    badges.className = 'card-badges';
    if (item.isNew) {
      var newBadge = document.createElement('span');
      newBadge.className = 'badge-new';
      newBadge.textContent = '신작';
      badges.appendChild(newBadge);
    }
    var chip = document.createElement('span');
    chip.className = 'chip chip--' + cat;
    chip.textContent = item.categoryLabel || (cat === 'test' ? '테스트' : '미니게임');
    badges.appendChild(chip);
    top.appendChild(badges);
    card.appendChild(top);

    var title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = item.title;
    card.appendChild(title);

    var desc = document.createElement('p');
    desc.className = 'card-desc';
    desc.textContent = item.subtitle || item.description || '';
    card.appendChild(desc);

    var meta = document.createElement('div');
    meta.className = 'card-meta';

    var time = document.createElement('span');
    time.className = 'card-time';
    time.textContent = '⏱ ' + (item.minutes || 1) + '분';
    meta.appendChild(time);

    var go = document.createElement('span');
    go.className = 'card-go';
    go.textContent = '해보기 →';
    meta.appendChild(go);

    card.appendChild(meta);
    return card;
  }

  function sortedItems() {
    return state.items.slice().sort(function (a, b) {
      var da = a.date || '';
      var db = b.date || '';
      if (da === db) return 0;
      return da < db ? 1 : -1;
    });
  }

  function render() {
    var items = sortedItems().filter(function (item) {
      return state.filter === 'all' || categoryOf(item) === state.filter;
    });

    grid.textContent = '';
    items.forEach(function (item) {
      grid.appendChild(createCard(item));
    });
    countEl.textContent = items.length + '개';

    tabs.forEach(function (tab) {
      var active = tab.getAttribute('data-filter') === state.filter;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function showError() {
    grid.textContent = '';
    grid.hidden = true;
    errorBox.hidden = false;
    countEl.textContent = '';
  }

  function load() {
    errorBox.hidden = true;
    grid.hidden = false;

    fetch('games.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var list = Array.isArray(data) ? data : (data && data.items) || [];
        state.items = list.filter(function (item) {
          return item && typeof item.path === 'string' && typeof item.title === 'string';
        });
        render();
      })
      .catch(function () {
        showError();
      });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      if (!errorBox.hidden) return;
      state.filter = tab.getAttribute('data-filter') || 'all';
      render();
    });
  });

  if (retryBtn) {
    retryBtn.addEventListener('click', load);
  }

  load();
})();
