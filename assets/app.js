(function () {
  "use strict";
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
