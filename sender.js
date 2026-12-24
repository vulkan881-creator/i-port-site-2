/* ============================================================
   Адаптер отправки заявок.
   Клиент НЕ хранит токены: только POST на серверный обработчик.
   Режимы ответа:
     { status: "sent" }              — сервер принял заявку
     { status: "demo", reason }       — отправка не подключена (честный предпросмотр)
     { status: "error", message }     — сбой, нужно повторить
   ============================================================ */

window.IPORT_SENDER = (function () {
  var CFG = (window.IPORT_CONFIG && window.IPORT_CONFIG.lead) || {};

  function getEndpoint() {
    return CFG.endpoint || "/api/lead";
  }

  function isDemoEnvironment() {
    if (CFG.mode === "demo") return true;
    if (location.protocol === "file:") return true;
    return false;
  }

  function collectUtm() {
    try {
      var p = new URLSearchParams(location.search);
      var out = {};
      ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
        if (p.get(k)) out[k] = p.get(k);
      });
      if (document.referrer) out.referrer = document.referrer;
      return out;
    } catch (e) {
      return {};
    }
  }

  function nowStamp() {
    try {
      return new Date().toLocaleString("ru-RU", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit", timeZoneName: "short"
      });
    } catch (e) {
      return new Date().toISOString();
    }
  }

  function withMeta(payload) {
    return Object.assign(
      {
        page: location.href,
        pageTitle: document.title,
        ts: new Date().toISOString(),
        utm: collectUtm()
      },
      payload
    );
  }

  /* Текстовое представление заявки — показывается в демо-режиме
     и используется для копирования, чтобы запрос не потерялся. */
  function formatText(payload) {
    var lines = [];
    lines.push("I’PORT — " + (payload.title || "заявка"));
    lines.push("Тип: " + (payload.typeLabel || payload.type));
    if (payload.contact) lines.push("Контакт: " + payload.contact);
    (payload.fields || []).forEach(function (f) {
      if (f && f.value !== undefined && f.value !== null && String(f.value).trim() !== "") {
        lines.push(f.label + ": " + f.value);
      }
    });
    if (payload.comment) lines.push("Комментарий: " + payload.comment);
    if (payload.photos && payload.photos.length) {
      lines.push("Фото: " + payload.photos.length + " шт. (в демо-режиме не передаются)");
    }
    lines.push("Страница: " + (payload.page || location.href));
    lines.push("Время: " + nowStamp());
    return lines.join("\n");
  }

  async function send(rawPayload) {
    var payload = withMeta(rawPayload);

    if (isDemoEnvironment()) {
      return { status: "demo", reason: "demo_mode", text: formatText(payload), payload: payload };
    }

    var body;
    try {
      body = JSON.stringify(payload);
    } catch (e) {
      return { status: "error", message: "Не удалось подготовить данные заявки. Попробуйте ещё раз." };
    }

    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 20000);

    try {
      var res = await fetch(getEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body,
        signal: controller.signal
      });
      clearTimeout(timer);

      var data = null;
      try { data = await res.json(); } catch (e) { data = null; }

      // Сервер ответил, но не подтвердил приём
      if (!res.ok || !data || data.ok !== true) {
        var code = (data && data.error) || ("http_" + res.status);

        // Обработчик ещё не подключён / сервер в демо-режиме
        if (code === "not_configured" || code === "demo" || res.status === 404 || res.status === 405 || res.status === 501) {
          return { status: "demo", reason: code, text: formatText(payload), payload: payload };
        }
        if (code === "rate_limited") {
          return { status: "error", message: "Слишком много заявок подряд. Подождите минуту и попробуйте снова." };
        }
        if (code === "validation") {
          return { status: "error", message: (data && data.message) || "Проверьте заполнение формы и попробуйте снова." };
        }
        return { status: "error", message: "Сервер не принял заявку. Попробуйте ещё раз или напишите продавцу в Telegram." };
      }

      return { status: "sent", id: data.id || null };
    } catch (err) {
      clearTimeout(timer);
      var aborted = err && err.name === "AbortError";
      if (aborted) {
        return { status: "error", message: "Сервер не ответил вовремя. Проверьте соединение и попробуйте ещё раз." };
      }
      // Типичная ситуация предпросмотра: обработчика по адресу просто нет
      return {
        status: "demo",
        reason: "network",
        text: formatText(payload),
        payload: payload
      };
    }
  }

  return {
    send: send,
    formatText: formatText,
    isDemoEnvironment: isDemoEnvironment,
    getEndpoint: getEndpoint
  };
})();
