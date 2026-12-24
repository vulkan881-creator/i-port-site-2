/* ============================================================
   I’PORT — интерфейс сайта
   1. Утилиты            6. FAQ
   2. Конфигурация       7. Конфигуратор подбора
   3. Шапка и меню       8. Модальные окна и формы
   4. Вступительная анимация   9. Фото и черновики
   5. Появление блоков   10. Запуск
   ============================================================ */

(function () {
  "use strict";

  var CFG = window.IPORT_CONFIG || {};
  var CAT = window.IPORT_CATALOG || { models: [], priorities: [] };
  var BRAND = CFG.brand || {};
  var SENDER = window.IPORT_SENDER || null;

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts || false); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }

  /* ---------- 1. Утилиты ---------- */

  var LS = {
    get: function (k, fallback) {
      try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; }
      catch (e) { return fallback; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* приватный режим */ }
    },
    remove: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  function hexToRgb(hex) {
    var h = String(hex || "").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return "161,132,255";
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(",");
  }

  function formatMoney(digits) {
    var n = String(digits).replace(/\D/g, "");
    if (!n) return "";
    return n.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  /* Допустимый контакт: телефон (10–15 цифр) или Telegram-ник, либо e-mail */
  function isValidContact(value) {
    var v = String(value || "").trim();
    if (!v || v.length < 3) return false;
    var compact = v.replace(/[\s()\-]/g, "");
    if (/^\+?\d{10,15}$/.test(compact)) return true;
    if (/^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v)) return true;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return true;
    return false;
  }

  /* ---------- 2. Применение конфигурации ---------- */

  function applyConfig() {
    var root = document.documentElement;
    if (BRAND.accent) {
      root.style.setProperty("--accent", BRAND.accent);
      root.style.setProperty("--accent-soft", "rgba(" + hexToRgb(BRAND.accent) + ",0.14)");
    }
    if (BRAND.accentDeep) root.style.setProperty("--accent-deep", BRAND.accentDeep);
    if (BRAND.avitoColor) root.style.setProperty("--avito", BRAND.avitoColor);

    $$("[data-brand-name]").forEach(function (el) { el.textContent = BRAND.name || "I’PORT"; });
    $$("[data-brand-tagline]").forEach(function (el) {
      if (BRAND.tagline) el.textContent = BRAND.tagline; else el.hidden = true;
    });
    if (BRAND.name) document.title = BRAND.name + " — подбор iPhone, выкуп и обмен";

    // Авито
    var avitoUrl = (CFG.avito && CFG.avito.url) || "";
    $$("[data-avito-link]").forEach(function (el) {
      if (avitoUrl) el.setAttribute("href", avitoUrl);
      else el.hidden = true;
    });

    // Документы
    var privacyUrl = (CFG.docs && CFG.docs.privacyUrl) || "privacy.html";
    $$("[data-privacy-link]").forEach(function (el) { el.setAttribute("href", privacyUrl); });
    $$("[data-privacy-label]").forEach(function (el) {
      el.textContent = (CFG.docs && CFG.docs.privacyLabel) || "Политика обработки данных";
    });

    // Продавец
    $$("[data-seller-name]").forEach(function (el) { el.textContent = (CFG.seller && CFG.seller.name) || BRAND.name || ""; });
    $$("[data-seller-about]").forEach(function (el) { el.textContent = (CFG.seller && CFG.seller.about) || ""; });

    var city = BRAND.city || "";
    $$("[data-seller-city]").forEach(function (el) { el.hidden = !city; });
    $$("[data-seller-city-text]").forEach(function (el) { el.textContent = city; });
    $$("[data-city-hint]").forEach(function (el) {
      el.textContent = city ? city + " · наличие уточняется в переписке" : "Наличие уточняется в переписке";
    });

    // Условия работы
    var terms = (CFG.seller && CFG.seller.terms) || [];
    $$("[data-seller-terms]").forEach(function (list) {
      list.innerHTML = "";
      if (!terms.length) { list.hidden = true; return; }
      terms.forEach(function (t) {
        var li = document.createElement("li");
        li.innerHTML = '<span class="tick" aria-hidden="true"><svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4.2L3.6 6.7L9 1.3" stroke="#F2DDE0" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
        var span = document.createElement("span");
        span.textContent = t;
        li.appendChild(span);
        list.appendChild(li);
      });
    });

    // Контакты
    var list = $("[data-contact-list]");
    if (list) {
      var c = CFG.contacts || {};
      var items = [];
      var tg = c.telegram || "";
      if (tg || c.telegramUrl) {
        items.push({
          label: "Telegram", value: "@" + (tg || "профиль"),
          href: c.telegramUrl || ("https://t.me/" + tg),
          icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M21.3 4.3 2.9 11.2c-.9.3-.9.9-.2 1.1l4.7 1.5 1.8 5.5c.2.6.4.7.9.4l2.5-1.9 4.7 3.5c.8.5 1.2.2 1.4-.7l2.6-12.1c.2-1-.4-1.4-1-1.2Z" stroke="#F2DDE0" stroke-width="1.3" stroke-linejoin="round"/></svg>'
        });
      }
      if (c.phone) items.push({
        label: "Телефон", value: c.phone, href: "tel:" + c.phone.replace(/[^\d+]/g, ""),
        icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1.1 1A16 16 0 0 1 4 5.1A1 1 0 0 1 5 4Z" stroke="#F2DDE0" stroke-width="1.3" stroke-linejoin="round"/></svg>'
      });
      if (c.whatsapp) {
        var wa = /^https?:/.test(c.whatsapp) ? c.whatsapp : "https://wa.me/" + c.whatsapp.replace(/\D/g, "");
        items.push({
          label: "WhatsApp", value: c.whatsapp.replace(/^https?:\/\//, ""), href: wa,
          icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M4 20l1.3-3.6A8 8 0 1 1 8 19.2L4 20Z" stroke="#F2DDE0" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5" stroke="#F2DDE0" stroke-width="1.2"/></svg>'
        });
      }
      if (c.email) items.push({
        label: "E-mail", value: c.email, href: "mailto:" + c.email,
        icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><rect x="3" y="5.5" width="18" height="13" rx="3" stroke="#F2DDE0" stroke-width="1.3"/><path d="M4 8l8 5.5L20 8" stroke="#F2DDE0" stroke-width="1.3" stroke-linecap="round"/></svg>'
      });

      list.innerHTML = "";
      if (!items.length) {
        var p = document.createElement("p");
        p.className = "field__hint";
        p.textContent = "Оставьте контакт в форме — продавец свяжется с вами сам.";
        list.appendChild(p);
      } else {
        items.forEach(function (it) {
          var a = document.createElement("a");
          a.className = "contact-row";
          a.href = it.href;
          a.target = "_blank";
          a.rel = "noopener nofollow";
          a.innerHTML = '<span class="contact-row__icon" aria-hidden="true">' + it.icon + '</span>' +
            '<span class="contact-row__body"><span class="contact-row__label">' + esc(it.label) + '</span>' +
            '<span class="contact-row__value">' + esc(it.value) + '</span></span>';
          list.appendChild(a);
        });
      }
    }

    // Услуги
    var svc = CFG.services || {};
    if (svc.vykup === false) $$('[data-open="vykup"]').forEach(function (el) { el.hidden = true; });
    if (svc.obmen === false) $$('[data-open="obmen"]').forEach(function (el) { el.hidden = true; });
    if (svc.podbor === false) {
      var podbor = $("#podbor");
      if (podbor) podbor.hidden = true;
      $$('a[href="#podbor"]').forEach(function (el) { el.hidden = true; });
    }

    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- 3. Шапка, мобильное меню, навигация ---------- */

  function initHeader() {
    var header = $("#header");
    var burger = $("#burger");
    var menu = $("#mobileMenu");

    function onScroll() {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    function setMenu(open) {
      if (!menu || !burger) return;
      menu.classList.toggle("is-open", open);
      menu.setAttribute("aria-hidden", open ? "false" : "true");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Закрыть меню" : "Меню");
      document.body.classList.toggle("is-locked", open);
    }
    on(burger, "click", function () {
      setMenu(!menu.classList.contains("is-open"));
    });
    $$("[data-mobile-link]").forEach(function (a) {
      on(a, "click", function () { setMenu(false); });
    });
    $$(".mobile-menu [data-open]").forEach(function (b) {
      on(b, "click", function () { setMenu(false); });
    });
    on(document, "keydown", function (e) {
      if (e.key === "Escape" && menu && menu.classList.contains("is-open")) setMenu(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && menu && menu.classList.contains("is-open")) setMenu(false);
    });

    // Активная ссылка в навигации
    var links = $$(".nav__link[data-nav-link]");
    var sections = links.map(function (a) {
      var href = a.getAttribute("href") || "";
      return href.charAt(0) === "#" ? document.getElementById(href.slice(1)) : null;
    }).filter(Boolean);

    if ("IntersectionObserver" in window && sections.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (a) {
            a.classList.toggle("is-active", a.getAttribute("href") === "#" + entry.target.id);
          });
        });
      }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
      sections.forEach(function (s) { io.observe(s); });
    }
  }

  /* ---------- 4. Вступительная анимация ---------- */

  function initIntro() {
    var start = function () {
      requestAnimationFrame(function () {
        document.body.classList.add("is-ready");
      });
    };
    if (document.readyState === "complete" || document.readyState === "interactive") start();
    else document.addEventListener("DOMContentLoaded", start);
  }

  /* ---------- 5. Появление блоков при прокрутке ---------- */

  function initReveal() {
    var items = $$(".reveal");
    if (!items.length) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 6. FAQ ---------- */

  function initFaq() {
    $$(".faq-item").forEach(function (item) {
      var btn = $(".faq-item__btn", item);
      if (!btn) return;
      on(btn, "click", function () {
        var open = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
    });
  }

  /* ---------- Уведомления ---------- */

  function toast(text, kind) {
    var host = $("#toastHost");
    if (!host) return;
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " toast--" + kind : "");
    el.textContent = text;
    host.appendChild(el);
    setTimeout(function () {
      el.classList.add("is-out");
      setTimeout(function () { el.remove(); }, 320);
    }, 3600);
  }

  var ICONS = {
    info: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7.5" stroke="currentColor" stroke-width="1.3"/><path d="M9 8v4.4M9 5.6v.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    ok: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7.5" stroke="currentColor" stroke-width="1.3"/><path d="M5.6 9.2l2.3 2.3 4.5-4.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    demo: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none"><path d="M9 2.2l6.6 11.5H2.4L9 2.2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 7v3.4M9 12.3v.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    error: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7.5" stroke="currentColor" stroke-width="1.3"/><path d="M6.6 6.6l4.8 4.8M11.4 6.6l-4.8 4.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };

  function showNotice(el, opts) {
    if (!el) return;
    opts = opts || {};
    var kind = opts.kind || "info";
    el.className = "notice is-visible notice--" + kind;
    el.innerHTML = "";

    var icon = document.createElement("span");
    icon.className = "notice__icon";
    icon.style.color = kind === "error" ? "#FFB3B3" : (kind === "ok" ? "#9BF0BF" : "#F2DDE0");
    icon.innerHTML = ICONS[kind] || ICONS.info;
    el.appendChild(icon);

    var body = document.createElement("div");
    body.className = "notice__body";

    if (opts.title) {
      var t = document.createElement("span");
      t.className = "notice__title";
      t.textContent = opts.title;
      body.appendChild(t);
    }
    if (opts.text) {
      var d = document.createElement("div");
      d.textContent = opts.text;
      body.appendChild(d);
    }
    if (opts.code) {
      var pre = document.createElement("code");
      pre.textContent = opts.code;
      body.appendChild(pre);
    }
    if (opts.copy) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--ghost btn--sm";
      btn.style.marginTop = "12px";
      btn.textContent = "Скопировать текст заявки";
      on(btn, "click", function () { copyText(opts.code || "", btn); });
      body.appendChild(btn);
    }
    el.appendChild(body);
  }

  function hideNotice(el) {
    if (!el) return;
    el.className = "notice";
    el.innerHTML = "";
  }

  function copyText(text, btn) {
    function done() {
      if (btn) { var old = btn.textContent; btn.textContent = "Скопировано"; setTimeout(function () { btn.textContent = old; }, 1800); }
      toast("Текст заявки в буфере обмена", "ok");
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("Не удалось скопировать", "error"); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }

  /* ---------- 7. Конфигуратор ---------- */

  var CFG_STORE_KEY = "iport:podbor:v1";
  var PROGRESS_LABELS = ["Бюджет", "Приоритеты", "Память", "Заявка"];

  var configState = {
    step: 1,
    budget: "",
    budgetCustom: "",
    priorities: [],
    memory: "",
    condition: "",
    helpChoose: false,
    contact: "",
    comment: ""
  };

  var configSendCache = null;

  function loadConfigState() {
    var saved = LS.get(CFG_STORE_KEY, null);
    if (saved && typeof saved === "object") {
      Object.keys(configState).forEach(function (k) {
        if (saved[k] !== undefined) configState[k] = saved[k];
      });
    }
    if (!Array.isArray(configState.priorities)) configState.priorities = [];
    if (typeof configState.step !== "number" || configState.step < 1 || configState.step > 4) configState.step = 1;
  }

  function saveConfigState() {
    LS.set(CFG_STORE_KEY, configState);
  }

  function priorityLabel(id) {
    var p = (CAT.priorities || []).filter(function (x) { return x.id === id; })[0];
    return p ? p.label : id;
  }

  function buildPriorityChips() {
    var host = $("#priorityChips");
    if (!host) return;
    host.innerHTML = "";
    (CAT.priorities || []).forEach(function (p) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.setAttribute("data-priority", p.id);
      btn.setAttribute("aria-pressed", "false");
      btn.innerHTML = '<span class="chip__dot"></span><span class="chip__label">' + esc(p.label) +
        '<span class="chip__hint">' + esc(p.hint || "") + '</span></span>';
      host.appendChild(btn);
    });
  }

  function buildSteps() {
    var host = $("#configSteps");
    if (!host) return;
    host.innerHTML = "";
    PROGRESS_LABELS.forEach(function (label, i) {
      var el = document.createElement("span");
      el.className = "config__step-pill";
      el.setAttribute("data-pill", String(i + 1));
      el.innerHTML = "<b>0" + (i + 1) + "</b>" + esc(label);
      host.appendChild(el);
    });
  }

  function syncChips() {
    $$("#budgetChips .chip").forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.getAttribute("data-budget") === configState.budget ? "true" : "false");
    });
    $$("#priorityChips .chip").forEach(function (chip) {
      chip.setAttribute("aria-pressed", configState.priorities.indexOf(chip.getAttribute("data-priority")) > -1 ? "true" : "false");
    });
    $$("#memoryChips .chip").forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.getAttribute("data-memory") === configState.memory ? "true" : "false");
      chip.disabled = !!configState.helpChoose;
    });
    $$("#conditionChips .chip").forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.getAttribute("data-condition") === configState.condition ? "true" : "false");
      chip.disabled = !!configState.helpChoose;
    });
    var help = $("#helpChooseChip");
    if (help) help.setAttribute("aria-pressed", configState.helpChoose ? "true" : "false");

    var budgetCustom = $("#budgetCustom");
    if (budgetCustom && budgetCustom.value !== configState.budgetCustom) {
      budgetCustom.value = configState.budgetCustom ? formatMoney(configState.budgetCustom).replace(" ₽", "") : "";
    }
    var contact = $("#configContact");
    if (contact && contact.value !== configState.contact) contact.value = configState.contact || "";
    var comment = $("#configComment");
    if (comment && comment.value !== configState.comment) comment.value = configState.comment || "";
  }

  function setStepError(stepEl, message) {
    if (!stepEl) return;
    var existing = $(".step-error", stepEl);
    if (!message) { if (existing) existing.remove(); return; }
    if (!existing) {
      existing = document.createElement("p");
      existing.className = "step-error";
      existing.setAttribute("role", "alert");
      stepEl.insertBefore(existing, stepEl.firstChild);
    }
    existing.textContent = message;
  }

  function stepEl(n) { return $('.config__step[data-step="' + n + '"]'); }

  function prefersReduced() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function updateConfigUI(scrollToTop) {
    var step = configState.step;
    $$(".config__step").forEach(function (el) {
      var isActive = Number(el.getAttribute("data-step")) === step;
      el.classList.toggle("is-active", isActive);
      el.hidden = !isActive;
    });
    $$(".config__step-pill").forEach(function (pill) {
      var n = Number(pill.getAttribute("data-pill"));
      pill.classList.toggle("is-active", n === step);
      pill.classList.toggle("is-done", n < step);
    });
    var bar = $("#configProgressBar");
    if (bar) bar.style.width = (step / 4 * 100) + "%";
    var wrap = $("#configProgressWrap");
    if (wrap) wrap.setAttribute("aria-valuenow", String(step));
    var counter = $("#configCounter");
    if (counter) counter.textContent = "Шаг " + step + " из 4";

    var back = $("#configBack");
    if (back) back.hidden = step === 1;

    var next = $("#configNext");
    var label = $(".btn__label", next);
    if (label) label.textContent = step === 4 ? "Отправить заявку" : "Далее";

    syncChips();

    if (step === 4) {
      renderSummary();
      renderResults();
    }
    saveConfigState();

    if (scrollToTop) {
      var card = $("#configForm");
      if (card) {
        var top = card.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: top, behavior: prefersReduced() ? "auto" : "smooth" });
      }
    }
  }

  function budgetLabel() {
    if (configState.budgetCustom) return formatMoney(configState.budgetCustom);
    return configState.budget || "не указан";
  }

  function renderSummary() {
    var host = $("#configSummary");
    if (!host) return;
    var rows = [];
    rows.push(["Бюджет", budgetLabel()]);
    rows.push(["Приоритеты", configState.priorities.length
      ? configState.priorities.map(priorityLabel).join(", ")
      : "не выбраны"]);
    if (configState.helpChoose) {
      rows.push(["Память и состояние", "помогите определиться"]);
    } else {
      rows.push(["Память", configState.memory || "не важно"]);
      rows.push(["Состояние", configState.condition || "не важно"]);
    }
    if (configState.comment) rows.push(["Комментарий", configState.comment]);

    host.innerHTML = "";
    rows.forEach(function (r) {
      var row = document.createElement("div");
      row.className = "summary__row";
      var k = document.createElement("span");
      k.className = "summary__key";
      k.textContent = r[0];
      var v = document.createElement("span");
      v.className = "summary__val";
      v.textContent = r[1];
      row.appendChild(k);
      row.appendChild(v);
      host.appendChild(row);
    });
  }

  function getRecommendations() {
    var prios = configState.priorities || [];
    if (configState.helpChoose || !prios.length) return { mode: "help", items: [] };

    var scored = (CAT.models || []).map(function (m) {
      var matched = prios.filter(function (p) { return (m.tags || []).indexOf(p) > -1; });
      var score = matched.length * 10;
      if (prios.indexOf("compact") > -1 && m.size === "compact") score += 8;
      if (prios.indexOf("big") > -1 && m.size === "large") score += 5;
      if (prios.indexOf("compact") > -1 && m.size === "large") score -= 8;
      score += (m.year - 2018) * 0.15;
      return { model: m, matched: matched, score: score };
    }).filter(function (r) { return r.matched.length > 0; });

    scored.sort(function (a, b) {
      return b.score - a.score || b.model.year - a.model.year;
    });

    return { mode: "list", items: scored.slice(0, 3) };
  }

  function modelThumb() {
    return '<svg viewBox="0 0 54 54" aria-hidden="true"><rect width="54" height="54" fill="#160B0E"/><use href="#phone-back" x="15" y="2" width="24" height="50"/></svg>';
  }

  function renderResults() {
    var host = $("#configResults");
    if (!host) return;
    var rec = getRecommendations();
    host.innerHTML = "";

    var title = document.createElement("div");
    title.className = "results__title";
    title.textContent = rec.mode === "help" ? "Подсказка по подбору" : "Модели для обсуждения";

    if (rec.mode === "help") {
      host.appendChild(title);
      var box = document.createElement("div");
      box.className = "result";
      box.innerHTML = '<span class="result__thumb">' + modelThumb() + '</span>' +
        '<div><div class="result__name">Индивидуальный подбор</div>' +
        '<div class="result__why">Данных пока немного — продавец сам предложит варианты под ваш бюджет и задачи. ' +
        'Бюджет передадим как пожелание.</div></div>';
      host.appendChild(box);
      return;
    }

    host.appendChild(title);
    rec.items.forEach(function (r) {
      var m = r.model;
      var matchedLabels = r.matched.map(priorityLabel);
      var card = document.createElement("div");
      card.className = "result";
      card.innerHTML =
        '<span class="result__thumb">' + modelThumb() + '</span>' +
        '<div>' +
          '<div class="result__name">' + esc(m.name) + '</div>' +
          '<div class="result__specs">' + esc(m.year) + ' · ' + esc(m.screen) + ' · ' + esc(m.chip) + ' · ' + esc(m.camera) + '</div>' +
          '<div class="result__why"><b>' + esc(matchedLabels.join(", ")) + '</b> — ' + esc(m.note) + '</div>' +
        '</div>';
      host.appendChild(card);
    });

    var budgetNote = document.createElement("p");
    budgetNote.className = "field__hint";
    budgetNote.textContent = "Бюджет «" + budgetLabel() + "» передаём продавцу как пожелание. Подборка не подтверждает наличие и не фиксирует цену — актуальные варианты продавец назовёт в переписке.";
    host.appendChild(budgetNote);
  }

  function initConfigurator() {
    var form = $("#configForm");
    if (!form) return;

    buildPriorityChips();
    buildSteps();
    loadConfigState();
    updateConfigUI(false);

    // Бюджет
    $$("#budgetChips .chip").forEach(function (chip) {
      on(chip, "click", function () {
        var val = chip.getAttribute("data-budget");
        configState.budget = configState.budget === val ? "" : val;
        configState.budgetCustom = "";
        var custom = $("#budgetCustom");
        if (custom) custom.value = "";
        setStepError(stepEl(1), "");
        syncChips();
        saveConfigState();
      });
    });
    on($("#budgetCustom"), "input", function (e) {
      var digits = e.target.value.replace(/\D/g, "").slice(0, 9);
      configState.budgetCustom = digits;
      if (digits) {
        configState.budget = "";
        e.target.value = formatMoney(digits).replace(" ₽", "");
      } else {
        e.target.value = "";
      }
      setStepError(stepEl(1), "");
      syncChips();
      saveConfigState();
    });

    // Приоритеты
    on($("#priorityChips"), "click", function (e) {
      var chip = e.target.closest(".chip");
      if (!chip) return;
      var id = chip.getAttribute("data-priority");
      var i = configState.priorities.indexOf(id);
      if (i > -1) {
        configState.priorities.splice(i, 1);
      } else {
        if (configState.priorities.length >= 3) {
          toast("Достаточно трёх приоритетов — остальное уточнит продавец");
          return;
        }
        configState.priorities.push(id);
      }
      setStepError(stepEl(2), "");
      syncChips();
      saveConfigState();
    });

    // Память / состояние
    on($("#memoryChips"), "click", function (e) {
      var chip = e.target.closest(".chip");
      if (!chip || chip.disabled) return;
      var val = chip.getAttribute("data-memory");
      configState.memory = configState.memory === val ? "" : val;
      syncChips();
      saveConfigState();
    });
    on($("#conditionChips"), "click", function (e) {
      var chip = e.target.closest(".chip");
      if (!chip || chip.disabled) return;
      var val = chip.getAttribute("data-condition");
      configState.condition = configState.condition === val ? "" : val;
      syncChips();
      saveConfigState();
    });
    on($("#helpChooseChip"), "click", function () {
      configState.helpChoose = !configState.helpChoose;
      if (configState.helpChoose) {
        configState.memory = "";
        configState.condition = "";
      }
      syncChips();
      saveConfigState();
    });

    // Контакт и комментарий
    on($("#configContact"), "input", function (e) {
      configState.contact = e.target.value;
      $("#configContactField").classList.remove("has-error");
      saveConfigState();
    });
    on($("#configComment"), "input", function (e) {
      configState.comment = e.target.value;
      saveConfigState();
    });
    on($("#configConsentBox"), "change", function () {
      $("#configConsent").classList.remove("has-error");
    });

    // Навигация
    on($("#configBack"), "click", function () {
      if (configState.step > 1) {
        configState.step--;
        clearConfigNotice();
        updateConfigUI(true);
      }
    });

    on($("#configNext"), "click", function () { nextConfigStep(); });
    on(form, "submit", function (e) { e.preventDefault(); });

    on($("#configContact"), "keydown", function (e) {
      if (e.key === "Enter" && configState.step === 4) { e.preventDefault(); nextConfigStep(); }
    });
  }

  function clearConfigNotice() {
    hideNotice($("#configNotice"));
  }

  function validateConfigStep(step) {
    if (step === 1) {
      if (!configState.budget && !configState.budgetCustom) {
        setStepError(stepEl(1), "Выберите диапазон бюджета или укажите сумму — либо отметьте «Пока не определился».");
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (!configState.priorities.length) {
        setStepError(stepEl(2), "Отметьте хотя бы один приоритет — например, «Камера» или «Автономность».");
        return false;
      }
      return true;
    }
    if (step === 4) {
      var ok = true;
      var contactField = $("#configContactField");
      var contact = ($("#configContact").value || "").trim();
      configState.contact = contact;
      if (!isValidContact(contact)) {
        contactField.classList.add("has-error");
        ok = false;
      } else {
        contactField.classList.remove("has-error");
      }
      var consent = $("#configConsentBox").checked;
      $("#configConsent").classList.toggle("has-error", !consent);
      if (!consent) ok = false;
      if (!ok) {
        var firstBad = contactField.classList.contains("has-error") ? $("#configContact") : $("#configConsentBox");
        if (firstBad && firstBad.focus) firstBad.focus();
      }
      return ok;
    }
    return true;
  }

  function nextConfigStep() {
    var step = configState.step;

    if (step < 4) {
      if (!validateConfigStep(step)) return;
      configState.step = step + 1;
      updateConfigUI(true);
      focusFirstInStep(step + 1);
      return;
    }

    if (!validateConfigStep(4)) return;
    sendConfigLead();
  }

  function focusFirstInStep(step) {
    var el = stepEl(step);
    if (!el) return;
    var target = el.querySelector('input:not([type="checkbox"]), button.chip, .chip');
    if (target && target.focus) {
      setTimeout(function () { try { target.focus({ preventScroll: true }); } catch (e) {} }, 320);
    }
  }

  function buildConfigPayload() {
    var rec = getRecommendations();
    var models = rec.items.map(function (r) { return r.model.name; });

    var fields = [
      { label: "Бюджет (пожелание)", value: budgetLabel() },
      { label: "Приоритеты", value: configState.priorities.length ? configState.priorities.map(priorityLabel).join(", ") : "не выбраны" }
    ];

    if (configState.helpChoose) {
      fields.push({ label: "Память и состояние", value: "Помогите определиться" });
    } else {
      fields.push({ label: "Память", value: configState.memory || "не важно" });
      fields.push({ label: "Состояние", value: configState.condition || "не важно" });
    }

    fields.push({
      label: "Модели для обсуждения",
      value: models.length ? models.join(", ") : "индивидуальный подбор"
    });

    return {
      type: "podbor",
      typeLabel: "Подбор iPhone",
      title: "Подбор iPhone",
      contact: configState.contact,
      fields: fields,
      comment: configState.comment || ""
    };
  }

  async function sendConfigLead() {
    if (configSendCache) return; // защита от повторного нажатия
    var btn = $("#configNext");
    var notice = $("#configNotice");
    var payload = buildConfigPayload();

    var label = $(".btn__label", btn);
    var originalLabel = label ? label.textContent : "";
    if (label) label.textContent = "Отправляем…";
    btn.classList.add("is-loading");
    btn.disabled = true;
    hideNotice(notice);

    configSendCache = true;
    var result;
    try {
      result = await SENDER.send(payload);
    } catch (e) {
      result = { status: "error", message: "Не удалось отправить заявку. Попробуйте ещё раз." };
    }
    configSendCache = null;

    btn.classList.remove("is-loading");
    if (result.status === "sent") {
      if (label) label.textContent = "Заявка отправлена";
      showNotice(notice, {
        kind: "ok",
        title: "Заявка отправлена продавцу",
        text: "Продавец свяжется с вами по указанному контакту и предложит варианты. Если удобнее, напишите ему в Telegram самому."
      });
      toast("Заявка отправлена", "ok");
      LS.remove(CFG_STORE_KEY);
      return;
    }

    btn.disabled = false;
    if (label) label.textContent = originalLabel;

    if (result.status === "demo") {
      showNotice(notice, {
        kind: "demo",
        title: "Демо-режим предпросмотра — заявка не отправлена",
        text: "Серверный обработчик Telegram на этом стенде не подключён, поэтому мы честно не показываем успешную отправку. Ниже — текст заявки: скопируйте его и отправьте продавцу. После публикации с сервером заявки уходят автоматически.",
        code: result.text,
        copy: true
      });
      toast("Демо-режим: заявка не отправлена", "demo");
      return;
    }

    showNotice(notice, {
      kind: "error",
      title: "Заявка не ушла",
      text: (result.message || "Сервер не ответил.") + " Ответы сохранены — нажмите «Отправить заявку» ещё раз."
    });
  }

  /* ---------- 8. Модальные окна и формы ---------- */

  var modalOpeners = { vykup: "#modalVykup", obmen: "#modalObmen" };
  var lastFocused = null;

  function openModal(dialog) {
    if (!dialog) return;
    lastFocused = document.activeElement;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.body.classList.add("is-locked");
    var first = dialog.querySelector("input:not([type=file]):not([type=checkbox]), select, textarea");
    setTimeout(function () {
      if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
    }, 60);
  }

  function closeModal(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }

  function initModals() {
    $$("[data-open]").forEach(function (btn) {
      on(btn, "click", function (e) {
        e.preventDefault();
        var key = btn.getAttribute("data-open");
        var dlg = $(modalOpeners[key] || "");
        openModal(dlg);
      });
    });

    $$("dialog.modal").forEach(function (dlg) {
      on(dlg, "click", function (e) {
        if (e.target === dlg || (e.target.classList && e.target.classList.contains("modal__wrap"))) {
          closeModal(dlg);
        }
      });
      on(dlg, "close", function () {
        if (!document.querySelector("dialog.modal[open]")) {
          document.body.classList.remove("is-locked");
          if (lastFocused && lastFocused.focus) {
            try { lastFocused.focus({ preventScroll: true }); } catch (e) {}
          }
        }
      });
      $$("[data-close-modal]", dlg).forEach(function (b) {
        on(b, "click", function () { closeModal(dlg); });
      });
    });
  }

  /* Поля: подсветка ошибок */
  function setFieldError(fieldEl, isError) {
    if (!fieldEl) return;
    fieldEl.classList.toggle("has-error", !!isError);
  }

  function setButtonLoading(btn, loading, labelText) {
    if (!btn) return;
    btn.classList.toggle("is-loading", !!loading);
    btn.disabled = !!loading;
    var label = $(".btn__label", btn);
    if (label && labelText) label.textContent = labelText;
  }

  /* Универсальный обработчик результата для форм в модалках и на странице */
  function handleLeadResult(result, opts) {
    var notice = opts.notice;
    var btn = opts.btn;
    var defaultLabel = opts.label;

    if (result.status === "sent") {
      showNotice(notice, {
        kind: "ok",
        title: "Заявка отправлена продавцу",
        text: "Продавец свяжется с вами по указанному контакту. Если удобнее — напишите ему в Telegram."
      });
      setButtonLoading(btn, false, "Отправлено");
      toast("Заявка отправлена", "ok");
      if (opts.onSuccess) opts.onSuccess();
      return;
    }

    setButtonLoading(btn, false, defaultLabel);

    if (result.status === "demo") {
      showNotice(notice, {
        kind: "demo",
        title: "Демо-режим — заявка не отправлена",
        text: "Это предпросмотр без сервера: сообщение в Telegram не ушло. Текст заявки ниже можно скопировать и отправить продавцу вручную. На опубликованном сайте с подключённым сервером заявки уходят автоматически.",
        code: result.text,
        copy: true
      });
      toast("Демо-режим: заявка не отправлена", "demo");
      return;
    }

    showNotice(notice, {
      kind: "error",
      title: "Не получилось отправить",
      text: (result.message || "Сервер не ответил.") + " Введённые данные сохранены — попробуйте отправить ещё раз."
    });
    toast("Ошибка отправки", "error");
  }

  /* --- Черновики форм --- */

  function draftFields(form) {
    return $$("input, select, textarea", form).filter(function (el) {
      return el.type !== "file" && el.type !== "checkbox" && !el.hasAttribute("data-no-draft");
    });
  }

  function saveDraft(key, form) {
    if (!CFG.lead || CFG.lead.keepDrafts === false) return;
    var data = {};
    draftFields(form).forEach(function (el) {
      data[el.name || el.id] = el.value;
    });
    $$('input[type="checkbox"]', form).forEach(function (el) {
      if (el.name) data["check:" + el.name] = el.checked;
    });
    LS.set("iport:draft:" + key, data);
  }

  function restoreDraft(key, form) {
    if (!CFG.lead || CFG.lead.keepDrafts === false) return;
    var data = LS.get("iport:draft:" + key, null);
    if (!data) return;
    draftFields(form).forEach(function (el) {
      var k = el.name || el.id;
      if (data[k] !== undefined && data[k] !== null) el.value = data[k];
    });
    $$('input[type="checkbox"]', form).forEach(function (el) {
      if (el.name && data["check:" + el.name]) el.checked = true;
    });
    // выделение доплаты не восстанавливаем: выбор — разовое действие
    if (key === "obmen") {
      $$("#oBudgetChips .chip").forEach(function (c) {
        c.setAttribute("aria-pressed", "false");
      });
    }
  }

  function bindDraft(key, form) {
    var save = function () { saveDraft(key, form); };
    on(form, "input", save);
    on(form, "change", save);
  }

  /* --- Фотографии --- */

  var vykupPhotos = [];
  var vykupSending = false;

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error("not image")); return; }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error("read error")); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("decode error")); };
        img.onload = function () {
          var maxSide = 1280;
          var scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          try { resolve(canvas.toDataURL("image/jpeg", 0.72)); }
          catch (e) { reject(e); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function initPhotoUploader() {
    var input = $("#vPhotos");
    var drop = $("#vDrop");
    var thumbs = $("#vThumbs");
    var hint = $("#vPhotosHint");
    if (!input || !thumbs) return;

    function renderThumbs() {
      thumbs.innerHTML = "";
      vykupPhotos.forEach(function (p, i) {
        var box = document.createElement("div");
        box.className = "thumb";
        var img = document.createElement("img");
        img.src = p.dataUrl;
        img.alt = "Фото телефона " + (i + 1);
        var rm = document.createElement("button");
        rm.type = "button";
        rm.className = "thumb__rm";
        rm.setAttribute("aria-label", "Удалить фото " + (i + 1));
        rm.textContent = "×";
        on(rm, "click", function () {
          vykupPhotos.splice(i, 1);
          renderThumbs();
        });
        box.appendChild(img);
        box.appendChild(rm);
        thumbs.appendChild(box);
      });
      if (hint) {
        hint.textContent = vykupPhotos.length
          ? "Добавлено фото: " + vykupPhotos.length + " из 3. Можно добавить ещё или отправить как есть."
          : "Фото сжимаются в браузере и прикладываются к заявке. Без фото заявка тоже отправится.";
      }
    }

    on(input, "change", async function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) return;
      var room = 3 - vykupPhotos.length;
      if (room <= 0) { toast("Можно добавить не больше трёх фото"); input.value = ""; return; }
      files = files.slice(0, room);

      for (var i = 0; i < files.length; i++) {
        try {
          var dataUrl = await compressImage(files[i]);
          vykupPhotos.push({ dataUrl: dataUrl, name: files[i].name });
        } catch (err) {
          toast("Не удалось обработать файл «" + files[i].name + "». Можно отправить заявку без него.", "error");
        }
      }
      renderThumbs();
      input.value = "";
    });

    if (drop) {
      on(drop, "dragover", function (e) { e.preventDefault(); drop.classList.add("is-drag"); });
      on(drop, "dragleave", function () { drop.classList.remove("is-drag"); });
      on(drop, "drop", function (e) {
        e.preventDefault();
        drop.classList.remove("is-drag");
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
          try {
            input.files = e.dataTransfer.files;
            input.dispatchEvent(new Event("change"));
          } catch (err) { /* браузер не дал подменить files */ }
        }
      });
    }
  }

  /* --- Выкуп (устаревшая одностраничная форма; используется wizards.js) --- */

  function initVykupForm() {
    var form = $("#vykupForm");
    if (!form) return;

    restoreDraft("vykup", form);
    bindDraft("vykup", form);

    on($("#vContact"), "input", function () { setFieldError($("#vContactField"), false); });
    on($("#vModel"), "input", function () { setFieldError($("#vModelField"), false); });
    on($("#vConsentBox"), "change", function () { $("#vConsent").classList.remove("has-error"); });

    initPhotoUploader();

    on(form, "submit", async function (e) {
      e.preventDefault();
      if (vykupSending) return;

      var model = ($("#vModel").value || "").trim();
      var contact = ($("#vContact").value || "").trim();
      var consent = $("#vConsentBox").checked;
      var ok = true;

      if (!model) { setFieldError($("#vModelField"), true); ok = false; }
      if (!isValidContact(contact)) { setFieldError($("#vContactField"), true); ok = false; }
      $("#vConsent").classList.toggle("has-error", !consent);
      if (!consent) ok = false;

      if (!ok) {
        var target = !model ? $("#vModel") : (!isValidContact(contact) ? $("#vContact") : $("#vConsentBox"));
        if (target && target.focus) target.focus();
        toast("Проверьте выделенные поля", "error");
        return;
      }

      var payload = {
        type: "vykup",
        typeLabel: "Выкуп телефона",
        title: "Выкуп телефона",
        contact: contact,
        fields: [
          { label: "Модель", value: model },
          { label: "Память", value: $("#vMemory").value },
          { label: "Экран", value: $("#vScreen").value },
          { label: "Корпус", value: $("#vBody").value },
          { label: "Аккумулятор", value: $("#vBattery").value },
          { label: "Неисправности и ремонты", value: ($("#vDefects").value || "").trim() || "не указано" }
        ],
        comment: ($("#vComment").value || "").trim(),
        photos: vykupPhotos.map(function (p) { return p.dataUrl; })
      };

      var btn = $("#vSubmit");
      vykupSending = true;
      setButtonLoading(btn, true, "Отправляем…");
      hideNotice($("#vNotice"));

      var result;
      try { result = await SENDER.send(payload); }
      catch (err) { result = { status: "error", message: "Не удалось отправить заявку." }; }
      vykupSending = false;

      handleLeadResult(result, {
        notice: $("#vNotice"),
        btn: btn,
        label: "Отправить на оценку",
        onSuccess: function () { LS.remove("iport:draft:vykup"); }
      });
    });
  }

  /* --- Обмен --- */

  var obmenSending = false;

  function fillWantedSelect() {
    var sel = $("#oWanted");
    if (!sel) return;
    (CAT.models || []).forEach(function (m) {
      var opt = document.createElement("option");
      opt.value = m.name;
      opt.textContent = m.name;
      sel.appendChild(opt);
    });
  }

  function initObmenForm() {
    var form = $("#obmenForm");
    if (!form) return;
    fillWantedSelect();
    restoreDraft("obmen", form);
    bindDraft("obmen", form);

    $$("#oBudgetChips .chip").forEach(function (chip) {
      on(chip, "click", function () {
        var was = chip.getAttribute("aria-pressed") === "true";
        $$("#oBudgetChips .chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
        if (!was) chip.setAttribute("aria-pressed", "true");
        if (!was) $("#oAddpayCustom").value = "";
        saveDraft("obmen", form);
      });
    });
    on($("#oAddpayCustom"), "input", function () {
      $$("#oBudgetChips .chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
    });

    on($("#oContact"), "input", function () { setFieldError($("#oContactField"), false); });
    on($("#oCurrent"), "input", function () { setFieldError($("#oCurrentField"), false); });
    on($("#oWanted"), "change", function () { setFieldError($("#oWantedField"), false); });
    on($("#oConsentBox"), "change", function () { $("#oConsent").classList.remove("has-error"); });

    on(form, "submit", async function (e) {
      e.preventDefault();
      if (obmenSending) return;

      var current = ($("#oCurrent").value || "").trim();
      var wanted = $("#oWanted").value;
      var contact = ($("#oContact").value || "").trim();
      var consent = $("#oConsentBox").checked;
      var ok = true;

      if (!current) { setFieldError($("#oCurrentField"), true); ok = false; }
      if (!wanted) { setFieldError($("#oWantedField"), true); ok = false; }
      if (!isValidContact(contact)) { setFieldError($("#oContactField"), true); ok = false; }
      $("#oConsent").classList.toggle("has-error", !consent);
      if (!consent) ok = false;

      if (!ok) {
        var target = !current ? $("#oCurrent") : (!wanted ? $("#oWanted") : (!isValidContact(contact) ? $("#oContact") : $("#oConsentBox")));
        if (target && target.focus) target.focus();
        toast("Проверьте выделенные поля", "error");
        return;
      }

      var pressed = $("#oBudgetChips .chip[aria-pressed='true']");
      var addpay = pressed ? pressed.getAttribute("data-addpay") : "";
      var custom = ($("#oAddpayCustom").value || "").replace(/\D/g, "");
      if (custom) addpay = formatMoney(custom) + " (своя сумма)";
      if (!addpay) addpay = "не указана";

      var payload = {
        type: "obmen",
        typeLabel: "Обмен с доплатой",
        title: "Обмен с доплатой",
        contact: contact,
        fields: [
          { label: "Текущий телефон", value: current },
          { label: "Состояние", value: $("#oCondition").value },
          { label: "Желаемая модель", value: wanted },
          { label: "Комфортная доплата", value: addpay }
        ],
        comment: ($("#oComment").value || "").trim()
      };

      var btn = $("#oSubmit");
      obmenSending = true;
      setButtonLoading(btn, true, "Отправляем…");
      hideNotice($("#oNotice"));

      var result;
      try { result = await SENDER.send(payload); }
      catch (err) { result = { status: "error", message: "Не удалось отправить заявку." }; }
      obmenSending = false;

      handleLeadResult(result, {
        notice: $("#oNotice"),
        btn: btn,
        label: "Обсудить обмен",
        onSuccess: function () { LS.remove("iport:draft:obmen"); }
      });
    });
  }

  /* --- Форма связи на странице --- */

  var contactSending = false;

  function initContactForm() {
    var form = $("#contactForm");
    if (!form) return;
    restoreDraft("contact", form);
    bindDraft("contact", form);

    on($("#contactContact"), "input", function () { setFieldError($("#contactNameField"), false); });
    on($("#contactConsentBox"), "change", function () { $("#contactConsent").classList.remove("has-error"); });

    on(form, "submit", async function (e) {
      e.preventDefault();
      if (contactSending) return;

      var contact = ($("#contactContact").value || "").trim();
      var consent = $("#contactConsentBox").checked;
      var ok = true;
      if (!isValidContact(contact)) { setFieldError($("#contactNameField"), true); ok = false; }
      $("#contactConsent").classList.toggle("has-error", !consent);
      if (!consent) ok = false;

      if (!ok) {
        var target = !isValidContact(contact) ? $("#contactContact") : $("#contactConsentBox");
        if (target && target.focus) target.focus();
        toast("Проверьте выделенные поля", "error");
        return;
      }

      var payload = {
        type: "contact",
        typeLabel: "Вопрос с сайта",
        title: "Вопрос с сайта",
        contact: contact,
        fields: [
          { label: "Тема", value: $("#contactTopic").value },
          { label: "Имя", value: ($("#contactName").value || "").trim() || "не указано" }
        ],
        comment: ($("#contactMessage").value || "").trim()
      };

      var btn = $("#contactSubmit");
      contactSending = true;
      setButtonLoading(btn, true, "Отправляем…");
      hideNotice($("#contactNotice"));

      var result;
      try { result = await SENDER.send(payload); }
      catch (err) { result = { status: "error", message: "Не удалось отправить сообщение." }; }
      contactSending = false;

      handleLeadResult(result, {
        notice: $("#contactNotice"),
        btn: btn,
        label: "Отправить",
        onSuccess: function () { LS.remove("iport:draft:contact"); }
      });
    });
  }

  /* ---------- 10. Запуск ---------- */

  function boot() {
    applyConfig();
    initIntro();
    initHeader();
    initReveal();
    initFaq();
    initConfigurator();
    initModals();
    if (window.IPORT_WIZARDS) window.IPORT_WIZARDS.init();
    initContactForm();

    // Плавная прокрутка для внутренних ссылок с учётом шапки
    $$('a[href^="#"]').forEach(function (a) {
      on(a, "click", function (e) {
        if (a.hasAttribute("data-open")) return; // такие элементы открывают окно
        var href = a.getAttribute("href");
        if (!href || href === "#") return;
        var target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        var top = target.getBoundingClientRect().top + window.scrollY - 84;
        window.scrollTo({ top: Math.max(top, 0), behavior: prefersReduced() ? "auto" : "smooth" });
        if (history.replaceState) history.replaceState(null, "", href);
      });
    });

    // Если сервер не подключён — честная пометка в консоли
    if (SENDER && SENDER.isDemoEnvironment()) {
      console.info("I’PORT: демо-режим отправки заявок. Подключите серверный обработчик и переменные TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID.");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
