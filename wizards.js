/* ============================================================
   I’PORT — пошаговые мастера выкупа и обмена.
   Каждый шаг — один вопрос: выбор характеристики и кнопка «Далее».
   Отправка идёт через IPORT_SENDER (демо-режим честно сообщает,
   что заявка не ушла, и показывает текст для копирования).
   ============================================================ */

window.IPORT_WIZARDS = (function () {
  "use strict";

  var CAT = window.IPORT_CATALOG || { models: [] };
  var SENDER = window.IPORT_SENDER || null;
  var CONFIG = window.IPORT_CONFIG || {};
  var MODELS = (CAT.models || []).map(function (m) { return m.name; });

  /* ---------- Утилиты ---------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn, false); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function storeGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function storeSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  }
  function storeDel(key) { try { localStorage.removeItem(key); } catch (e) {} }

  function isValidContact(value) {
    var v = String(value || "").trim();
    if (!v || v.length < 3) return false;
    var compact = v.replace(/[\s()\-]/g, "");
    if (/^\+?\d{10,15}$/.test(compact)) return true;
    if (/^@?[A-Za-z][A-Za-z0-9_]{4,31}$/.test(v)) return true;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return true;
    return false;
  }

  function digits(value) { return String(value || "").replace(/\D/g, ""); }

  function prefersReduced() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* ---------- Уведомления мастера ---------- */

  var ICONS = {
    ok: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7.5" stroke="currentColor" stroke-width="1.3"/><path d="M5.6 9.2l2.3 2.3 4.5-4.7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    demo: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none"><path d="M9 2.2l6.6 11.5H2.4L9 2.2Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 7v3.4M9 12.3v.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    error: '<svg width="17" height="17" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7.5" stroke="currentColor" stroke-width="1.3"/><path d="M6.6 6.6l4.8 4.8M11.4 6.6l-4.8 4.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };

  function clearNotice(host) {
    if (!host) return;
    host.className = "wizard__notice";
    host.innerHTML = "";
  }

  function showNotice(host, opts) {
    if (!host) return;
    var kind = opts.kind || "demo";
    host.className = "wizard__notice is-visible";
    host.innerHTML = "";

    var box = document.createElement("div");
    box.className = "notice is-visible notice--" + kind;

    var icon = document.createElement("span");
    icon.className = "notice__icon";
    icon.style.color = kind === "error" ? "#FFB3B3" : (kind === "ok" ? "#9BF0BF" : "#F6D7DC");
    icon.innerHTML = ICONS[kind] || ICONS.demo;
    box.appendChild(icon);

    var bodyEl = document.createElement("div");
    bodyEl.className = "notice__body";
    if (opts.title) {
      var t = document.createElement("span");
      t.className = "notice__title";
      t.textContent = opts.title;
      bodyEl.appendChild(t);
    }
    if (opts.text) {
      var d = document.createElement("div");
      d.textContent = opts.text;
      bodyEl.appendChild(d);
    }
    if (opts.codeText) {
      var pre = document.createElement("code");
      pre.textContent = opts.codeText;
      bodyEl.appendChild(pre);
    }
    if (opts.copy) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn--ghost btn--sm";
      btn.style.marginTop = "12px";
      btn.textContent = "Скопировать текст заявки";
      on(btn, "click", function () { copyText(opts.codeText || "", btn); });
      bodyEl.appendChild(btn);
    }
    box.appendChild(bodyEl);
    host.appendChild(box);
  }

  function copyText(text, btn) {
    function done() {
      if (btn) {
        var old = btn.textContent;
        btn.textContent = "Скопировано";
        setTimeout(function () { btn.textContent = old; }, 1800);
      }
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* ignore */ }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }

  /* ---------- Фото ---------- */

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
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          try { resolve(canvas.toDataURL("image/jpeg", 0.72)); }
          catch (e) { reject(e); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Мастер ---------- */

  function Wizard(opts) {
    this.key = opts.key;
    this.root = opts.root;
    this.title = opts.title;
    this.steps = opts.steps;
    this.buildFields = opts.buildFields;
    this.submitLabel = opts.submitLabel || "Отправить";
    this.storageKey = "iport:wizard:" + opts.key;

    this.body = $("[data-wizard-body]", this.root);
    this.notice = $("[data-wizard-notice]", this.root);
    this.counter = $("[data-wizard-counter]", this.root);
    this.bar = $("[data-wizard-bar]", this.root);
    this.progress = $("[data-wizard-progress]", this.root);
    // Кнопки живут в подвале модального окна, а не внутри .wizard
    this.panel = this.root.closest(".modal__panel") || this.root.parentElement || document;
    this.backBtn = $("[data-wizard-back]", this.panel);
    this.nextBtn = $("[data-wizard-next]", this.panel);

    this.state = storeGet(this.storageKey, {}) || {};
    this.index = 0;
    this.sending = false;
    this.error = "";

    this.bind();
    this.render();
  }

  Wizard.prototype.bind = function () {
    var self = this;
    on(this.backBtn, "click", function () { self.prev(); });
    on(this.nextBtn, "click", function () { self.next(); });

    var dialog = this.root.closest("dialog");
    on(dialog, "close", function () {
      clearNotice(self.notice);
      self.error = "";
      self.render();
    });
  };

  Wizard.prototype.save = function () { storeSet(this.storageKey, this.state); };

  Wizard.prototype.current = function () { return this.steps[this.index]; };

  Wizard.prototype.stepError = function (text) {
    this.error = text || "";
    var host = $(".step-error", this.body);
    if (!text) { if (host) host.remove(); return; }
    if (!host) {
      host = document.createElement("p");
      host.className = "step-error";
      host.setAttribute("role", "alert");
      this.body.insertBefore(host, this.body.firstChild);
    }
    host.textContent = text;
  };

  Wizard.prototype.chipsMarkup = function (step) {
    var state = this.state;
    var value = state[step.id];
    var selected = step.multi ? (Array.isArray(value) ? value : []) : (value ? [value] : []);
    return (step.options || []).map(function (opt) {
      var val = typeof opt === "string" ? opt : opt.value;
      var hint = typeof opt === "string" ? "" : (opt.hint || "");
      var pressed = selected.indexOf(val) > -1;
      return '<button class="chip" type="button" data-value="' + esc(val) + '" aria-pressed="' + (pressed ? "true" : "false") + '">' +
        '<span class="chip__dot"></span><span class="chip__label">' + esc(val) +
        (hint ? '<span class="chip__hint">' + esc(hint) + '</span>' : '') + '</span></button>';
    }).join("");
  };

  Wizard.prototype.render = function () {
    var step = this.current();
    if (!step) return;
    var total = this.steps.length;
    var html = "";

    html += '<div class="wizard__head">' +
      '<p class="wizard__question">' + esc(step.title) + '</p>' +
      (step.sub ? '<p class="wizard__hint">' + esc(step.sub) + '</p>' : '') +
      '</div>';

    if (step.type === "choice") {
      html += '<div class="chips' + (step.tight ? " chips--dense" : "") + '" role="group" aria-label="' + esc(step.title) + '" data-choice>' +
        this.chipsMarkup(step) + '</div>';
      if (step.allowText) {
        html += '<div class="field wizard__field">' +
          '<label class="field__label" for="wz-' + this.key + '-' + step.id + '">' + esc(step.textLabel || "Своё значение") + '</label>' +
          '<input class="input" id="wz-' + this.key + '-' + step.id + '" data-step-text type="text" inputmode="' +
          (step.numeric ? "numeric" : "text") + '" autocomplete="off" placeholder="' + esc(step.textPlaceholder || "") + '" value="' +
          esc(this.state[step.id + "Text"] || "") + '">' +
          '</div>';
      }
    }

    if (step.type === "photos") {
      html += '<div class="uploader">' +
        '<label class="uploader__drop" data-photo-drop>' +
        '<input type="file" data-photo-input accept="image/*" multiple>' +
        '<svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true"><rect x="2.5" y="4.5" width="17" height="14" rx="3.5" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="9.5" r="1.6" stroke="currentColor" stroke-width="1.3"/><path d="M3.5 16l5-4.5 4 3.5 3.5-2.5 3 2.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>' +
        '<span><span class="uploader__title">Добавить фото телефона</span>' +
        '<span class="uploader__hint">До 3 снимков. Шаг необязательный — можно сразу нажать «Далее».</span></span>' +
        '</label><div class="thumbs" data-photo-thumbs></div>' +
        '<span class="field__hint" data-photo-hint>Фото сжимаются в браузере и прикладываются к заявке.</span>' +
        '</div>';
    }

    if (step.type === "contact") {
      html += '<div class="field" data-contact-field>' +
        '<label class="field__label" for="wz-' + this.key + '-contact">Телефон или Telegram <span class="req">*</span></label>' +
        '<input class="input" id="wz-' + this.key + '-contact" data-contact-input type="text" inputmode="tel" autocomplete="tel" placeholder="+7 999 000-00-00 или @nickname" value="' +
        esc(this.state.contact || "") + '">' +
        '<span class="field__error">Укажите телефон или ник в Telegram</span>' +
        '</div>' +
        '<label class="consent" data-consent-wrap>' +
        '<input type="checkbox" data-consent-box' + (this.state.consent ? " checked" : "") + '>' +
        '<span class="consent__box" aria-hidden="true"><svg width="12" height="10" viewBox="0 0 12 10" fill="none"><path d="M1 5.2L4.3 8.4L11 1.4" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span>Согласен на обработку моих данных, чтобы продавец мог связаться со мной по этой заявке. <a href="' +
        esc((CONFIG.docs && CONFIG.docs.privacyUrl) || "privacy.html") + '" target="_blank" rel="noopener">Политика обработки данных</a></span>' +
        '<span class="consent__error">Нужно согласие на обработку данных</span>' +
        '</label>';
    }

    this.body.innerHTML = html;
    this.body.setAttribute("data-step-id", step.id);

    if (this.counter) this.counter.textContent = "Шаг " + (this.index + 1) + " из " + total;
    if (this.bar) this.bar.style.width = ((this.index + 1) / total * 100) + "%";
    if (this.progress) {
      this.progress.setAttribute("aria-valuemax", String(total));
      this.progress.setAttribute("aria-valuenow", String(this.index + 1));
    }
    if (this.backBtn) this.backBtn.hidden = this.index === 0;
    var label = $(".btn__label", this.nextBtn);
    if (label) label.textContent = this.index === total - 1 ? this.submitLabel : "Далее";

    this.body.classList.remove("is-in");
    // перезапуск анимации шага
    void this.body.offsetWidth;
    this.body.classList.add("is-in");

    this.error = "";
    this.bindStep();
    this.focusStep();
  };

  Wizard.prototype.focusStep = function () {
    var step = this.current();
    if (!step) return;
    var target = null;
    if (step.type === "choice") target = $(".chip", this.body);
    if (step.type === "contact") target = $("[data-contact-input]", this.body);
    if (target && target.focus) {
      setTimeout(function () { try { target.focus({ preventScroll: true }); } catch (e) {} }, 180);
    }
    var scroller = this.body;
    if (scroller) scroller.scrollTop = 0;
  };

  Wizard.prototype.bindStep = function () {
    var self = this;
    var step = this.current();
    if (!step) return;

    if (step.type === "choice") {
      var group = $("[data-choice]", this.body);
      on(group, "click", function (e) {
        var chip = e.target.closest ? e.target.closest(".chip") : null;
        if (!chip || chip.disabled) return;
        var val = chip.getAttribute("data-value");
        if (step.multi) {
          var arr = Array.isArray(self.state[step.id]) ? self.state[step.id].slice() : [];
          var i = arr.indexOf(val);
          if (i > -1) arr.splice(i, 1);
          else {
            if (step.exclusive && val === step.exclusive) arr = [];
            else if (step.exclusive) arr = arr.filter(function (x) { return x !== step.exclusive; });
            if (arr.length >= (step.max || 4)) return;
            arr.push(val);
          }
          self.state[step.id] = arr;
        } else {
          self.state[step.id] = self.state[step.id] === val ? "" : val;
          if (self.state[step.id] && step.allowText && val !== "__other") self.state[step.id + "Text"] = "";
        }
        self.save();
        self.stepError("");
        self.repaintChips();
        if (step.allowText && val === "__other") {
          var input = $("[data-step-text]", self.body);
          if (input) input.focus();
        }
      });

      if (step.allowText) {
        var textInput = $("[data-step-text]", this.body);
        on(textInput, "input", function (e) {
          var val = e.target.value;
          if (step.numeric) {
            val = digits(val).slice(0, 9);
            e.target.value = val ? Number(val).toLocaleString("ru-RU").replace(/\u00a0/g, " ") : "";
          }
          self.state[step.id + "Text"] = val;
          if (step.numeric) self.state[step.id + "Display"] = e.target.value;
          self.save();
          self.stepError("");
        });
        on(textInput, "keydown", function (e) {
          if (e.key === "Enter") { e.preventDefault(); self.next(); }
        });
      }
    }

    if (step.type === "photos") {
      this.bindPhotos();
    }

    if (step.type === "contact") {
      var input = $("[data-contact-input]", this.body);
      on(input, "input", function (e) {
        self.state.contact = e.target.value;
        self.save();
        var field = $("[data-contact-field]", self.body);
        if (field) field.classList.remove("has-error");
      });
      on(input, "keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); self.next(); }
      });
      on($("[data-consent-box]", this.body), "change", function (e) {
        self.state.consent = e.target.checked;
        self.save();
        var wrap = $("[data-consent-wrap]", self.body);
        if (wrap) wrap.classList.remove("has-error");
      });
    }
  };

  Wizard.prototype.repaintChips = function () {
    var step = this.current();
    if (!step || step.type !== "choice") return;
    var value = this.state[step.id];
    var selected = step.multi ? (Array.isArray(value) ? value : []) : (value ? [value] : []);
    $$(".chip", this.body).forEach(function (chip) {
      chip.setAttribute("aria-pressed", selected.indexOf(chip.getAttribute("data-value")) > -1 ? "true" : "false");
    });
  };

  Wizard.prototype.bindPhotos = function () {
    var self = this;
    var input = $("[data-photo-input]", this.body);
    var drop = $("[data-photo-drop]", this.body);
    var thumbs = $("[data-photo-thumbs]", this.body);
    var hint = $("[data-photo-hint]", this.body);
    if (!input || !thumbs) return;
    if (!Array.isArray(this.state.photos)) this.state.photos = [];

    function paint() {
      thumbs.innerHTML = "";
      (self.state.photos || []).forEach(function (photo, i) {
        var box = document.createElement("div");
        box.className = "thumb";
        var img = document.createElement("img");
        img.src = photo;
        img.alt = "Фото телефона " + (i + 1);
        var rm = document.createElement("button");
        rm.type = "button";
        rm.className = "thumb__rm";
        rm.setAttribute("aria-label", "Удалить фото " + (i + 1));
        rm.textContent = "×";
        on(rm, "click", function () {
          self.state.photos.splice(i, 1);
          self.save();
          paint();
        });
        box.appendChild(img);
        box.appendChild(rm);
        thumbs.appendChild(box);
      });
      if (hint) {
        hint.textContent = (self.state.photos || []).length
          ? "Добавлено фото: " + self.state.photos.length + " из 3. Можно добавить ещё — или нажать «Далее»."
          : "Фото сжимаются в браузере и прикладываются к заявке. Без фото заявка тоже отправится.";
      }
    }

    on(input, "change", async function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) return;
      var room = 3 - self.state.photos.length;
      if (room <= 0) { input.value = ""; return; }
      files = files.slice(0, room);
      for (var i = 0; i < files.length; i++) {
        try {
          var dataUrl = await compressImage(files[i]);
          self.state.photos.push(dataUrl);
        } catch (err) { /* файл не подошёл — просто пропускаем */ }
      }
      self.save();
      paint();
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
          } catch (err) { /* ignore */ }
        }
      });
    }

    paint();
  };

  Wizard.prototype.validate = function () {
    var step = this.current();
    if (!step) return true;

    if (step.type === "choice") {
      var value = step.multi ? (Array.isArray(this.state[step.id]) ? this.state[step.id] : []) : this.state[step.id];
      var hasValue = step.multi ? value.length > 0 : !!value;
      var text = String(this.state[step.id + "Text"] || "").trim();
      if (step.allowText && text) hasValue = true;
      if (!hasValue && !step.optional) {
        this.stepError(step.requiredMessage || "Выберите один из вариантов, чтобы продолжить.");
        return false;
      }
      if (step.allowText && !hasValue && text === "" && step.requireText) {
        this.stepError(step.requiredMessage || "Заполните поле, чтобы продолжить.");
        return false;
      }
      return true;
    }

    if (step.type === "contact") {
      var ok = true;
      var contact = String(this.state.contact || "").trim();
      var field = $("[data-contact-field]", this.body);
      if (!isValidContact(contact)) {
        if (field) field.classList.add("has-error");
        ok = false;
      } else if (field) field.classList.remove("has-error");
      var wrap = $("[data-consent-wrap]", this.body);
      if (wrap) wrap.classList.toggle("has-error", !this.state.consent);
      if (!this.state.consent) ok = false;
      if (!ok) {
        var target = field && field.classList.contains("has-error")
          ? $("[data-contact-input]", this.body)
          : $("[data-consent-box]", this.body);
        if (target && target.focus) target.focus();
        this.stepError("Проверьте контакт и отметьте согласие на обработку данных.");
      }
      return ok;
    }

    return true;
  };

  Wizard.prototype.prev = function () {
    if (this.index === 0) return;
    this.index--;
    this.render();
  };

  Wizard.prototype.next = async function () {
    if (this.sending) return;
    if (!this.validate()) return;
    if (this.index < this.steps.length - 1) {
      this.index++;
      this.render();
      return;
    }
    await this.submit();
  };

  Wizard.prototype.submit = async function () {
    var self = this;
    var payload = this.buildFields(this.state);
    var label = $(".btn__label", this.nextBtn);
    var original = label ? label.textContent : "";
    this.sending = true;
    this.nextBtn.classList.add("is-loading");
    this.nextBtn.disabled = true;
    if (label) label.textContent = "Отправляем…";
    clearNotice(this.notice);

    var result;
    try { result = await SENDER.send(payload); }
    catch (e) { result = { status: "error", message: "Не удалось отправить заявку." }; }

    this.sending = false;
    this.nextBtn.classList.remove("is-loading");

    if (result.status === "sent") {
      this.nextBtn.disabled = false;
      if (label) label.textContent = "Отправлено";
      showNotice(this.notice, {
        kind: "ok",
        title: "Заявка отправлена продавцу",
        text: "Продавец свяжется с вами по указанному контакту."
      });
      this.state = {};
      storeDel(this.storageKey);
      this.index = 0;
      this.render();
      return;
    }

    this.nextBtn.disabled = false;
    if (label) label.textContent = original;

    if (result.status === "demo") {
      showNotice(this.notice, {
        kind: "demo",
        title: "Демо-режим — заявка не отправлена",
        text: "Это предпросмотр без сервера: в Telegram ничего не ушло. Текст заявки ниже можно скопировать и отправить продавцу вручную. На опубликованном сайте с подключённым сервером заявки уходят автоматически.",
        codeText: result.text,
        copy: true
      });
      return;
    }

    showNotice(this.notice, {
      kind: "error",
      title: "Не получилось отправить",
      text: (result.message || "Сервер не ответил.") + " Ответы сохранены — нажмите кнопку отправки ещё раз."
    });
  };

  /* ---------- Шаги: выкуп ---------- */

  var VYKUP_STEPS = [
    {
      id: "model", type: "choice", tight: true,
      title: "Какая у вас модель?",
      sub: "Выберите из списка — или напишите свою в поле ниже.",
      options: MODELS.concat([{ value: "Другая модель", hint: "модели нет в списке" }]),
      allowText: true, textLabel: "Или напишите модель", textPlaceholder: "Например, iPhone 15 Pro Max",
      requiredMessage: "Выберите модель или напишите её в поле."
    },
    { id: "memory", type: "choice", title: "Сколько памяти?", options: ["128 ГБ", "256 ГБ", "512 ГБ", "1 ТБ", "64 ГБ", "Не знаю"], requiredMessage: "Выберите объём памяти — или «Не знаю»." },
    { id: "screen", type: "choice", title: "Что с экраном?", options: ["Без повреждений", "Мелкие царапины", "Трещины или сколы"], requiredMessage: "Выберите состояние экрана." },
    { id: "body", type: "choice", title: "Что с корпусом?", options: ["Как новый", "Небольшие следы", "Заметные повреждения"], requiredMessage: "Выберите состояние корпуса." },
    { id: "battery", type: "choice", title: "Аккумулятор", sub: "Если не знаете — просто выберите «Не знаю».", options: ["Выше 90%", "80–90%", "Ниже 80%", "Менялся", "Не знаю"], requiredMessage: "Выберите вариант — или «Не знаю»." },
    {
      id: "repairs", type: "choice", multi: true, exclusive: "Нет ремонтов", max: 3,
      title: "Были ремонты или дефекты?",
      sub: "Можно выбрать несколько. Если ничего не было — отметьте «Нет ремонтов».",
      options: ["Нет ремонтов", "Менялся дисплей", "Менялся аккумулятор", "Ремонт камеры", "Другое"],
      optional: true
    },
    { id: "photos", type: "photos", title: "Добавьте фото телефона", sub: "Необязательный шаг: фото помогут продавцу оценить состояние точнее." },
    { id: "contact", type: "contact", title: "Куда ответить?", sub: "Оставьте телефон или ник в Telegram — продавец вернётся с оценкой." }
  ];

  function buildVykupPayload(state) {
    var model = state.modelText ? state.modelText : (state.model || "");
    var repairs = Array.isArray(state.repairs) && state.repairs.length ? state.repairs.join(", ") : "не указано";
    return {
      type: "vykup",
      typeLabel: "Выкуп телефона",
      title: "Выкуп телефона",
      contact: String(state.contact || "").trim(),
      fields: [
        { label: "Модель", value: model || "не указана" },
        { label: "Память", value: state.memory || "не указана" },
        { label: "Экран", value: state.screen || "не указано" },
        { label: "Корпус", value: state.body || "не указано" },
        { label: "Аккумулятор", value: state.battery || "не указано" },
        { label: "Неисправности и ремонты", value: repairs }
      ],
      comment: "",
      photos: (state.photos || []).slice(0, 3)
    };
  }

  /* ---------- Шаги: обмен ---------- */

  var OBMEN_STEPS = [
    {
      id: "current", type: "choice", tight: true,
      title: "Какой iPhone у вас сейчас?",
      sub: "Выберите модель или напишите её в поле ниже.",
      options: MODELS.concat([{ value: "Другая модель", hint: "модели нет в списке" }]),
      allowText: true, textLabel: "Или напишите модель", textPlaceholder: "Например, iPhone 12 128 ГБ",
      requiredMessage: "Выберите модель или напишите её в поле."
    },
    { id: "condition", type: "choice", title: "В каком он состоянии?", options: ["Как новый", "Хорошее", "Есть дефекты", "Не знаю"], requiredMessage: "Выберите состояние телефона." },
    {
      id: "wanted", type: "choice", tight: true,
      title: "На что хотите перейти?",
      sub: "Выберите модель, которую хотите получить, — или попросите помочь с выбором.",
      options: MODELS.concat([{ value: "Помогите выбрать", hint: "предложите сами" }]),
      requiredMessage: "Выберите желаемую модель."
    },
    {
      id: "addpay", type: "choice",
      title: "Какая доплата комфортна?",
      sub: "Доплата — ориентир для разговора. Точную сумму согласуем после осмотра.",
      options: ["до 10 000 ₽", "10 000 – 25 000 ₽", "25 000 – 50 000 ₽", "Пока не знаю"],
      allowText: true, numeric: true, textLabel: "Или своя сумма, ₽", textPlaceholder: "Например, 30 000",
      requiredMessage: "Выберите диапазон доплаты или укажите сумму."
    },
    { id: "contact", type: "contact", title: "Куда ответить?", sub: "Оставьте телефон или ник в Telegram — продавец свяжется и согласует условия." }
  ];

  function buildObmenPayload(state) {
    var current = state.currentText ? state.currentText : (state.current || "");
    var addpay;
    if (digits(state.addpayText)) {
      addpay = Number(digits(state.addpayText)).toLocaleString("ru-RU").replace(/\u00a0/g, " ") + " ₽ (своя сумма)";
    } else {
      addpay = state.addpay || "не указана";
    }
    return {
      type: "obmen",
      typeLabel: "Обмен с доплатой",
      title: "Обмен с доплатой",
      contact: String(state.contact || "").trim(),
      fields: [
        { label: "Текущий телефон", value: current || "не указан" },
        { label: "Состояние", value: state.condition || "не указано" },
        { label: "Желаемая модель", value: state.wanted || "не указана" },
        { label: "Комфортная доплата", value: addpay }
      ],
      comment: ""
    };
  }

  /* ---------- Запуск ---------- */

  function init() {
    var vykupRoot = $('.wizard[data-wizard="vykup"]');
    if (vykupRoot) {
      new Wizard({
        key: "vykup", root: vykupRoot, steps: VYKUP_STEPS,
        buildFields: buildVykupPayload, submitLabel: "Отправить на оценку"
      });
    }
    var obmenRoot = $('.wizard[data-wizard="obmen"]');
    if (obmenRoot) {
      new Wizard({
        key: "obmen", root: obmenRoot, steps: OBMEN_STEPS,
        buildFields: buildObmenPayload, submitLabel: "Обсудить обмен"
      });
    }
  }

  return { init: init };
})();
