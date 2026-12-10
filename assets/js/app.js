(function () {
  'use strict';

  var state = { site: null, games: [] };

  function escapeHTML(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeURL(value) {
    if (!value) return '';
    try {
      var url = new URL(value, location.href);
      return (url.protocol === 'http:' || url.protocol === 'https:') ? url.href : '';
    } catch (e) { return ''; }
  }

  function loadJSON(path) {
    return fetch(path, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' HTTP ' + r.status);
      return r.json();
    });
  }

  function scrollToHash() {
    var hash = location.hash;
    if (!hash || hash.length < 2) return;
    try {
      var target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) target.scrollIntoView({ block: 'start', behavior: 'auto' });
    } catch (e) { /* 忽略非法 hash */ }
  }

  function setContact(id, value, isEmail) {
    var el = document.getElementById(id);
    if (!el) return;
    var url = safeURL(value);
    if (isEmail && value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      el.innerHTML = '<a href="mailto:' + escapeHTML(value) + '">' + escapeHTML(value) + '</a>';
    } else if (!isEmail && url) {
      el.innerHTML = '<a href="' + escapeHTML(url) + '" rel="noopener noreferrer">打开厂商页</a>';
    } else {
      el.textContent = '尚未公开';
    }
  }

  function renderNews() {
    var items = [];
    var site = state.site || {};
    var games = state.games || [];

    (site.news || []).forEach(function (item) {
      items.push({
        date: item.date, tag: item.tag,
        title: item.version + ' · ' + item.title, text: item.text
      });
    });

    games.forEach(function (g) {
      var detail = g.detail || {};
      if (detail.updatedAt && detail.changelog) {
        items.push({
          date: detail.updatedAt,
          tag: g.name,
          title: (detail.version ? detail.version + ' · ' : '') + '版本更新',
          text: detail.changelog
        });
      }
    });

    items.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

    var news = document.getElementById('newsList');
    if (!news) return;
    news.innerHTML = items.length ? items.map(function (item) {
      return '<article class="news-item">' +
        '<time class="news-item__date" datetime="' + escapeHTML(item.date) + '">' + escapeHTML(item.date) + '</time>' +
        '<span class="news-item__tag">' + escapeHTML(item.tag) + '</span>' +
        '<div><h3>' + escapeHTML(item.title) + '</h3><p>' + escapeHTML(item.text) + '</p></div>' +
        '</article>';
    }).join('') : '<p class="news-empty">暂无版本更新公告。</p>';
  }

  function renderSite(site) {
    state.site = site;
    document.title = site.name + '：独立游戏工作室官方网站';
    document.getElementById('year').textContent = new Date().getFullYear();

    var about = document.getElementById('aboutText');
    about.innerHTML = (site.intro || []).map(function (p) {
      return '<p>' + escapeHTML(p) + '</p>';
    }).join('');

    var principles = document.getElementById('principlesList');
    principles.innerHTML = (site.principles || []).map(function (item) {
      return '<div class="principle"><h3>' + escapeHTML(item.title) + '</h3><p>' + escapeHTML(item.text) + '</p></div>';
    }).join('');

    setContact('contactEmail', site.links && site.links.email, true);
    setContact('contactTapTap', site.links && site.links.taptap, false);
    renderNews();
  }

  function renderGames(config) {
    state.games = Array.isArray(config.games) ? config.games : [];
    var list = document.getElementById('gameList');
    var empty = document.getElementById('gameEmpty');

    var cards = state.games.filter(function (g) {
      return g && g.name && g.status === 'published';
    }).map(function (g) {
      var url = safeURL(g.url);
      return '<article class="game-card">' +
        (g.cover ? '<img class="game-card__cover" src="' + escapeHTML(safeURL(g.cover) || '') + '" alt="">' : '') +
        '<div class="game-card__content">' +
          '<span class="game-card__status">' + escapeHTML(g.statusLabel || '已公开发布') + '</span>' +
          '<h3>' + escapeHTML(g.name) + '</h3>' +
          '<p>' + escapeHTML(g.summary || '') + '</p>' +
        '</div>' +
        '<div class="game-card__meta">' +
          '<span>平台：' + escapeHTML((g.platforms || []).join('、') || '未填写') + '</span>' +
          '<span>发布：' + escapeHTML(g.releaseDate || '未填写') + '</span>' +
        '</div>' +
        '<div class="game-card__actions">' +
          '<button class="text-link game-card__cta" type="button" data-game-id="' + escapeHTML(g.id || '') + '">查看详情</button>' +
          (url ? '<a class="text-link" href="' + escapeHTML(url) + '" rel="noopener noreferrer">在 TapTap 查看</a>' : '') +
        '</div>' +
        '</article>';
    }).join('');

    list.innerHTML = cards;
    list.setAttribute('aria-busy', 'false');
    empty.hidden = cards.length !== 0;
    renderNews();
  }

  function openGameDetail(id) {
    var game = state.games.find(function (g) { return g && g.id === id; });
    if (!game) return;
    var detail = game.detail || {};
    var dlg = document.getElementById('gameDialog');
    if (!dlg) return;

    document.getElementById('dlgTitle').textContent = game.name;
    document.getElementById('dlgStatus').textContent = game.statusLabel || '已公开发布';
    document.getElementById('dlgSummary').textContent = game.summary || '';
    document.getElementById('dlgDescription').textContent = detail.description || game.summary || '';

    var features = document.getElementById('dlgFeatures');
    features.innerHTML = (detail.features || []).map(function (f) {
      return '<li>' + escapeHTML(f) + '</li>';
    }).join('');
    features.parentElement.hidden = !(detail.features || []).length;

    document.getElementById('dlgMeta').innerHTML =
      '<div><dt>平台</dt><dd>' + escapeHTML((game.platforms || []).join('、') || '未填写') + '</dd></div>' +
      '<div><dt>发布日期</dt><dd>' + escapeHTML(game.releaseDate || '未填写') + '</dd></div>' +
      '<div><dt>当前版本</dt><dd>' + escapeHTML(detail.version || '未填写') + '</dd></div>' +
      '<div><dt>最后更新</dt><dd>' + escapeHTML(detail.updatedAt || '未填写') + '</dd></div>';

    var url = safeURL(game.url);
    var link = document.getElementById('dlgLink');
    if (url) {
      link.href = url;
      link.hidden = false;
    } else {
      link.removeAttribute('href');
      link.hidden = true;
    }

    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  function initGameDialog() {
    var list = document.getElementById('gameList');
    var dlg = document.getElementById('gameDialog');
    if (!list || !dlg) return;

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-game-id]');
      if (btn) openGameDetail(btn.getAttribute('data-game-id'));
    });

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) dlg.close();
    });
    var closeBtn = dlg.querySelector('[data-close-dialog]');
    if (closeBtn) closeBtn.addEventListener('click', function () { dlg.close(); });
  }

  function initNav() {
    var toggle = document.getElementById('navToggle');
    var nav = document.getElementById('primaryNav');
    if (!toggle || !nav) return;
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', '打开导航菜单');
      }
    });
  }

  function initForm() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    var field = document.getElementById('message');
    var error = document.getElementById('messageError');
    var status = document.getElementById('formStatus');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = field.value.trim().length > 0;
      error.hidden = ok;
      field.setAttribute('aria-invalid', String(!ok));
      status.textContent = '';
      status.className = 'form-status';
      if (!ok) {
        field.focus();
        return;
      }
      status.textContent = '当前未配置收件邮箱，留言尚未发送。';
    });
  }

  function init() {
    initNav();
    initForm();
    initGameDialog();

    Promise.all([loadJSON('config/site.json'), loadJSON('config/games.json')])
      .then(function (results) {
        renderSite(results[0]);
        renderGames(results[1]);
        scrollToHash();
      })
      .catch(function (err) {
        console.error('配置加载失败：', err);
        var list = document.getElementById('gameList');
        var empty = document.getElementById('gameEmpty');
        if (list) list.innerHTML = '';
        if (empty) empty.hidden = false;
        scrollToHash();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
