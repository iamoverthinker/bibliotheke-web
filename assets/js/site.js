(function () {
  "use strict";

  var STORAGE_KEY = "bibliotheke_lang";
  var SUPPORTED = ["ko", "en"];

  function detectInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var queryLang = (params.get("lang") || "").toLowerCase();
      if (SUPPORTED.indexOf(queryLang) !== -1) {
        return queryLang;
      }
    } catch (_) {
      // Ignore URLSearchParams errors
    }

    try {
      var saved = (window.localStorage.getItem(STORAGE_KEY) || "").toLowerCase();
      if (SUPPORTED.indexOf(saved) !== -1) {
        return saved;
      }
    } catch (_) {
      // Ignore storage access errors in private browsing
    }

    var navLang = (navigator.language || navigator.userLanguage || "ko").toLowerCase();
    return navLang.indexOf("ko") === 0 ? "ko" : "en";
  }

  function applyLang(lang, persist) {
    var resolved = SUPPORTED.indexOf(lang) !== -1 ? lang : "ko";
    var root = document.documentElement;
    root.setAttribute("data-lang", resolved);
    root.setAttribute("lang", resolved);

    var titleAttr = resolved === "en" ? "data-title-en" : "data-title-ko";
    var nextTitle = root.getAttribute(titleAttr);
    if (nextTitle) {
      document.title = nextTitle;
    }

    var buttons = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var isSelected = btn.getAttribute("data-set-lang") === resolved;
      btn.setAttribute("aria-pressed", isSelected ? "true" : "false");
    }

    if (persist) {
      try {
        window.localStorage.setItem(STORAGE_KEY, resolved);
      } catch (_) {
        // Ignore storage write errors
      }
    }
  }

  function initLangToggle() {
    var initial = detectInitialLang();
    // Persist if explicitly supplied via ?lang=
    var hasQueryLang = false;
    try {
      var q = (new URLSearchParams(window.location.search).get("lang") || "").toLowerCase();
      hasQueryLang = SUPPORTED.indexOf(q) !== -1;
    } catch (_) {}

    applyLang(initial, hasQueryLang);

    var buttons = document.querySelectorAll("[data-set-lang]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener("click", function (event) {
        var targetLang = event.currentTarget.getAttribute("data-set-lang");
        applyLang(targetLang, true);
      });
    }
  }

  function initActiveNav() {
    var path = window.location.pathname.replace(/\/index\.html$/, "/").replace(/\/+$/, "") || "/";
    var links = document.querySelectorAll(".site-nav .nav-link");
    for (var i = 0; i < links.length; i++) {
      var href = (links[i].getAttribute("href") || "").replace(/\/+$/, "") || "/";
      if (href === path) {
        links[i].classList.add("is-active");
        links[i].setAttribute("aria-current", "page");
      }
    }
  }

  function initFaq() {
    var chips = document.querySelectorAll("[data-faq-filter]");
    var items = document.querySelectorAll(".faq-item");
    if (!items.length) return;

    for (var i = 0; i < items.length; i++) {
      (function (item) {
        var btn = item.querySelector(".faq-question");
        if (!btn) return;
        btn.addEventListener("click", function () {
          var willOpen = !item.classList.contains("is-open");
          item.classList.toggle("is-open", willOpen);
          btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        });
      })(items[i]);
    }

    for (var j = 0; j < chips.length; j++) {
      chips[j].addEventListener("click", function (event) {
        var selected = event.currentTarget.getAttribute("data-faq-filter");
        for (var k = 0; k < chips.length; k++) {
          var isActive = chips[k].getAttribute("data-faq-filter") === selected;
          chips[k].classList.toggle("is-active", isActive);
          chips[k].setAttribute("aria-pressed", isActive ? "true" : "false");
        }
        for (var m = 0; m < items.length; m++) {
          var cat = items[m].getAttribute("data-category");
          var match = selected === "all" || cat === selected;
          items[m].classList.toggle("is-hidden", !match);
        }
      });
    }
  }

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("site-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "site-toast";
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        var ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (err) {
        document.body.removeChild(textarea);
        reject(err);
      }
    });
  }

  function initCopyButtons() {
    var copyButtons = document.querySelectorAll("[data-copy-text], [data-copy-target]");
    if (!copyButtons.length) return;

    for (var i = 0; i < copyButtons.length; i++) {
      copyButtons[i].addEventListener("click", function (event) {
        var btn = event.currentTarget;
        var currentLang = document.documentElement.getAttribute("data-lang") || "ko";
        var textToCopy = btn.getAttribute("data-copy-text");

        if (!textToCopy) {
          var targetSelector = btn.getAttribute(
            currentLang === "en" ? "data-copy-target-en" : "data-copy-target"
          ) || btn.getAttribute("data-copy-target");
          if (targetSelector) {
            var targetEl = document.querySelector(targetSelector);
            if (targetEl) {
              textToCopy = targetEl.textContent.trim();
            }
          }
        }

        if (!textToCopy) return;

        var successMsg =
          btn.getAttribute(currentLang === "en" ? "data-toast-en" : "data-toast-ko") ||
          (currentLang === "en" ? "Copied to clipboard." : "클립보드에 복사되었습니다.");

        var failMsg =
          currentLang === "en"
            ? "Could not copy automatically. Please copy manually."
            : "자동 복사에 실패했습니다. 직접 복사해 주세요.";

        copyText(textToCopy)
          .then(function () {
            showToast(successMsg);
          })
          .catch(function () {
            showToast(failMsg);
          });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    initLangToggle();
    initActiveNav();
    initFaq();
    initCopyButtons();
  });
})();
