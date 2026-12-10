(function () {
  "use strict";
  function setupDailyHero() {
    var data = document.getElementById('daily-poems');
    var hero = document.querySelector('.hero-art');
    if (!data || !hero) return;
    var poems = JSON.parse(data.textContent);
    if (!poems.length) return;
    var card = hero.querySelector('.paper-card');
    var label = hero.querySelector('.paper-label');
    var verse = card.querySelector('p');
    var seal = hero.querySelector('.paper-seal');
    var caption = hero.querySelector('.art-caption');
    var timer;
    function updateDailyHero() {
      var now = new Date();
      var dateKey = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'),
                     String(now.getDate()).padStart(2, '0')].join('-');
      if (hero.dataset.dailyDate !== dateKey) {
        // UTC normalizes local calendar fields without daylight-saving offsets.
        var day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
        var poem = poems[((day % poems.length) + poems.length) % poems.length];
        label.textContent = poem.label;
        verse.replaceChildren();
        poem.poem.forEach(function (line, index) {
          if (index) verse.appendChild(document.createElement('br'));
          verse.appendChild(document.createTextNode(line));
        });
        seal.textContent = poem.kimariji;
        caption.textContent = poem.caption;
        card.setAttribute('href', poem.href);
        card.setAttribute('aria-label', '阅读' + poem.label);
        hero.dataset.dailyDate = dateKey;
        hero.dataset.dailyPoem = String(poem.number);
      }
      window.clearTimeout(timer);
      var midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(updateDailyHero, midnight.getTime() - now.getTime() + 1000);
    }
    updateDailyHero();
    window.addEventListener('pageshow', updateDailyHero);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) updateDailyHero();
    });
  }
  // The numbered directory has moved; search and poem cards stay on the homepage.
  if (document.getElementById('daily-poems') && window.location.hash === '#catalogue') {
    window.location.replace('catalogue.html');
    return;
  }
  setupDailyHero();
  function setupRandomPoem() {
    var link = document.getElementById('random-poem');
    var data = document.getElementById('daily-poems');
    if (!link || !data) return;
    var poems = JSON.parse(data.textContent);
    if (!poems.length) return;
    function choose() {
      link.setAttribute('href', poems[Math.floor(Math.random() * poems.length)].href);
    }
    choose();
    link.addEventListener('click', choose);
  }
  setupRandomPoem();
  function setupGuideToc() {
    var panel = document.getElementById('guide-sidebar');
    if (!panel) return;
    var toggle = document.querySelector('.guide-toc-toggle');
    var closeButton = panel.querySelector('.guide-toc-close');
    var backdrop = document.querySelector('.guide-toc-backdrop');
    var nav = panel.querySelector('nav');
    var groups = Array.from(panel.querySelectorAll('[data-guide-section]'));
    var links = Array.from(nav.querySelectorAll('a[href^="#"]'));
    var targets = Array.from(document.querySelectorAll('.grammar-guide .guide-group, .grammar-guide .grammar-topic, #conjugation, .grammar-guide #sources'));
    var desktop = window.matchMedia('(min-width:1200px)');
    var opened = false;
    var previousOverflow = '';
    var activeId = null;
    var activeGroup = null;
    var scheduled = false;
    document.documentElement.classList.add('has-guide-toc');

    function close(restoreFocus) {
      if (opened) document.body.style.overflow = previousOverflow;
      opened = false;
      toggle.setAttribute('aria-expanded', 'false');
      panel.hidden = !desktop.matches;
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
      backdrop.hidden = true;
      if (restoreFocus && !desktop.matches) toggle.focus({preventScroll: true});
    }
    function open() {
      previousOverflow = document.body.style.overflow;
      opened = true;
      panel.hidden = false;
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      backdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      toggle.setAttribute('aria-expanded', 'true');
      closeButton.focus({preventScroll: true});
      keepCurrentVisible();
    }
    function keepCurrentVisible() {
      if (panel.hidden) return;
      var current = nav.querySelector('a[aria-current="location"]');
      if (!current) return;
      var item = current.getBoundingClientRect();
      var bounds = nav.getBoundingClientRect();
      if (item.top < bounds.top + 8) nav.scrollTop -= bounds.top + 8 - item.top;
      else if (item.bottom > bounds.bottom - 8) nav.scrollTop += item.bottom - bounds.bottom + 8;
    }
    function update() {
      scheduled = false;
      var current = targets[0];
      targets.forEach(function (target) {
        if (target.getBoundingClientRect().top <= 130) current = target;
      });
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
        current = targets[targets.length - 1];
      }
      if (!current || current.id === activeId) return;
      activeId = current.id;
      var section = current.closest('.guide-group');
      var groupId = section ? section.id : null;
      groups.forEach(function (group) {
        var selected = group.dataset.guideSection === groupId;
        group.classList.toggle('is-current', selected);
        if (groupId !== activeGroup) group.open = selected;
      });
      activeGroup = groupId;
      links.forEach(function (link) {
        if (link.hash === '#' + activeId) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      keepCurrentVisible();
    }
    function scheduleUpdate() {
      if (!scheduled) { scheduled = true; window.requestAnimationFrame(update); }
    }
    function syncLayout() {
      close(false);
      toggle.hidden = desktop.matches;
      scheduleUpdate();
    }
    toggle.addEventListener('click', function () { if (opened) close(true); else open(); });
    closeButton.addEventListener('click', function () { close(true); });
    backdrop.addEventListener('click', function () { close(true); });
    nav.addEventListener('click', function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (!link || desktop.matches) return;
      close(false);
      var target = document.getElementById(link.hash.slice(1));
      if (target) {
        var hadTabindex = target.hasAttribute('tabindex');
        if (!hadTabindex) target.setAttribute('tabindex', '-1');
        target.focus({preventScroll: true});
        if (!hadTabindex) target.addEventListener('blur', function () { target.removeAttribute('tabindex'); }, {once: true});
      }
    });
    document.addEventListener('keydown', function (event) {
      if (!opened) return;
      if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
      if (event.key !== 'Tab') return;
      var focusable = Array.from(panel.querySelectorAll('a[href],button,summary')).filter(function (element) {
        return element.getClientRects().length > 0;
      });
      var first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    if (desktop.addEventListener) desktop.addEventListener('change', syncLayout);
    else desktop.addListener(syncLayout);
    window.addEventListener('scroll', scheduleUpdate, {passive: true});
    window.addEventListener('resize', scheduleUpdate);
    window.addEventListener('load', scheduleUpdate);
    if (document.fonts) document.fonts.ready.then(scheduleUpdate);
    syncLayout();
    update();
  }
  setupGuideToc();
  function setupVerseGlosses() {
    var triggers = Array.from(document.querySelectorAll('.verse-word[data-grammar]'));
    if (!triggers.length) return;
    var active = null;
    var pinned = false;
    var hideTimer;
    function cancelHide() { window.clearTimeout(hideTimer); }
    function close() {
      cancelHide();
      if (active) {
        active.tip.hidden = true;
        active.trigger.setAttribute('aria-expanded', 'false');
        active.trigger.classList.remove('is-gloss-active');
      }
      active = null;
      pinned = false;
    }
    function position() {
      if (!active) return;
      var rect = active.trigger.getBoundingClientRect();
      var tip = active.tip;
      var bounds = tip.getBoundingClientRect();
      var inset = 12;
      var left = Math.max(inset, Math.min(rect.left + rect.width/2 - bounds.width/2,
                                        window.innerWidth - bounds.width - inset));
      var top = rect.bottom + 10;
      if (top + bounds.height > window.innerHeight - inset) top = rect.top - bounds.height - 10;
      top = Math.max(inset, Math.min(top, window.innerHeight - bounds.height - inset));
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    }
    function show(pair) {
      cancelHide();
      if (active && active !== pair) close();
      active = pair;
      pair.tip.hidden = false;
      pair.trigger.setAttribute('aria-expanded', 'true');
      pair.trigger.classList.add('is-gloss-active');
      position();
    }
    function scheduleHide() {
      cancelHide();
      if (pinned) return;
      hideTimer = window.setTimeout(function () {
        if (active && !active.trigger.matches(':hover') && !active.tip.matches(':hover') &&
            document.activeElement !== active.trigger) close();
      }, 180);
    }
    triggers.forEach(function (trigger, index) {
      var item = document.getElementById(trigger.dataset.grammar);
      if (!item) return;
      var tip = document.createElement('div');
      tip.className = 'verse-gloss';
      tip.id = 'verse-gloss-' + (index+1);
      tip.setAttribute('role', 'tooltip');
      tip.lang = 'zh-Hans';
      tip.hidden = true;
      var title = document.createElement('strong');
      title.lang = 'ja';
      var heading = item.querySelector('h3').textContent;
      title.textContent = trigger.dataset.glossLabel || heading;
      tip.appendChild(title);
      Array.from(item.querySelectorAll('p')).forEach(function (paragraph, paragraphIndex) {
        var text = document.createElement('p');
        text.textContent = (paragraphIndex === 0 && trigger.dataset.glossLabel ? heading + '：' : '') + paragraph.textContent;
        tip.appendChild(text);
      });
      document.body.appendChild(tip);
      var pair = {trigger: trigger, tip: tip};
      trigger.setAttribute('role', 'button');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-describedby', tip.id);
      trigger.setAttribute('aria-controls', tip.id);
      trigger.addEventListener('pointerenter', function (event) {
        if (event.pointerType !== 'touch') show(pair);
      });
      trigger.addEventListener('pointerleave', scheduleHide);
      trigger.addEventListener('focus', function () { show(pair); });
      trigger.addEventListener('blur', scheduleHide);
      trigger.addEventListener('click', function (event) {
        event.preventDefault();
        if (active === pair && pinned) close();
        else { show(pair); pinned = true; }
      });
      trigger.addEventListener('keydown', function (event) {
        if (event.key === ' ') { event.preventDefault(); trigger.click(); }
      });
      tip.addEventListener('pointerenter', cancelHide);
      tip.addEventListener('pointerleave', scheduleHide);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && active) { close(); event.preventDefault(); }
    });
    document.addEventListener('pointerdown', function (event) {
      if (active && !active.trigger.contains(event.target) && !active.tip.contains(event.target)) close();
    });
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, {passive: true});
  }
  setupVerseGlosses();
  if (document.querySelector('.grammar-details, .sources-details')) {
    function revealSection(hash) {
      var target;
      try { target = document.getElementById(decodeURIComponent(hash.replace(/^#/, ''))); }
      catch (_) { return; }
      if (!target) return;
      var details = target.closest('.grammar-details, .sources-details') ||
                    target.querySelector('.grammar-details, .sources-details');
      if (details) details.open = true;
    }
    document.addEventListener('click', function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (link && !link.matches('.verse-word')) revealSection(link.getAttribute('href'));
    });
    window.addEventListener('hashchange', function () { revealSection(window.location.hash); });
    revealSection(window.location.hash);
  }
  document.querySelectorAll(".recital").forEach(function (recital) {
    var frame = recital.querySelector("iframe[data-src]");
    recital.addEventListener("toggle", function () {
      if (recital.open) {
        frame.src = frame.dataset.src;
        frame.hidden = false;
      } else {
        frame.hidden = true;
        frame.removeAttribute("src");
      }
    });
  });
  var input = document.getElementById("search");
  if (!input) return;
  document.querySelectorAll("[data-enhance]").forEach(function (el) { el.hidden = false; });
  var cards = Array.from(document.querySelectorAll(".poem-card"));
  function focusSearch() {
    if (window.location.hash !== '#search') return;
    input.focus({preventScroll: true});
    input.scrollIntoView({block: 'start'});
  }
  window.addEventListener('hashchange', focusSearch);
  window.requestAnimationFrame(focusSearch);
  var filters = Array.from(document.querySelectorAll("[data-filter]"));
  var count = document.getElementById("result-count");
  var empty = document.getElementById("no-results");
  var current = "all";
  function normalize(s) {
    return s.normalize("NFKC").toLowerCase().replace(/[\u30a1-\u30f6]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) - 0x60);
    }).replace(/\s+/g, " ").trim();
  }
  function update() {
    var q = normalize(input.value);
    var total = 0;
    cards.forEach(function (card) {
      var match = (current === "all" || card.dataset.length === current) &&
        normalize(card.dataset.search).includes(q);
      card.hidden = !match;
      if (match) total++;
    });
    count.textContent = total + " 首可读" + ((q || current !== "all") ? " · 已筛选" : "");
    empty.hidden = total > 0;
  }
  input.addEventListener("input", update);
  filters.forEach(function (button) {
    button.addEventListener("click", function () {
      current = button.dataset.filter;
      filters.forEach(function (b) {
        var selected = b === button;
        b.classList.toggle("active", selected);
        b.setAttribute("aria-pressed", String(selected));
      });
      update();
    });
  });
  document.getElementById("reset-search").addEventListener("click", function () {
    input.value = "";
    filters[0].click();
    input.focus();
  });
}());
