(function () {
  "use strict";

  var DEFAULTS = {
    botName: "BeaconBot Assistant",
    company: "BeaconBot",
    greeting:
      "Hi there! I'm BeaconBot's live AI assistant. Ask me about pricing, installation, or features!",
    persona: "sales",
    position: "right",
    accent: "#4f46e5",
  };

  // Mobile navigation
  var mobileMenuBtn = document.getElementById("mobileMenuBtn");
  var mobileDrawer = document.getElementById("mobileDrawer");

  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener("click", function () {
      var expanded = mobileMenuBtn.getAttribute("aria-expanded") === "true";
      mobileMenuBtn.setAttribute("aria-expanded", String(!expanded));
      mobileDrawer.hidden = expanded;
    });

    mobileDrawer.querySelectorAll("a, button").forEach(function (el) {
      el.addEventListener("click", function () {
        mobileMenuBtn.setAttribute("aria-expanded", "false");
        mobileDrawer.hidden = true;
      });
    });
  }

  // Buttons that open the live chatbot with an optional question
  document.querySelectorAll("[data-open-bot]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var prompt = btn.getAttribute("data-open-bot");
      if (window.BeaconBot) {
        if (prompt) {
          window.BeaconBot.ask(prompt);
        } else {
          window.BeaconBot.open();
        }
      }
    });
  });

  // Live Widget Studio
  var botNameInput = document.getElementById("botNameInput");
  var botCompanyInput = document.getElementById("botCompanyInput");
  var botGreetingInput = document.getElementById("botGreetingInput");
  var botPersonaSelect = document.getElementById("botPersonaSelect");
  var botPositionSelect = document.getElementById("botPositionSelect");
  var colorSwatches = document.getElementById("colorSwatches");
  var embedCodeOutput = document.getElementById("embedCodeOutput");
  var applyStudioBtn = document.getElementById("applyStudioBtn");
  var resetStudioBtn = document.getElementById("resetStudioBtn");
  var copySnippetBtn = document.getElementById("copySnippetBtn");

  var activeColor = DEFAULTS.accent;

  function escapeAttr(val) {
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function getWidgetScriptUrl() {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return new URL("widget.js", window.location.href).href;
    }
    return "https://your-username.github.io/your-repo/widget.js";
  }

  function getStudioValues() {
    return {
      botName: (botNameInput && botNameInput.value.trim()) || DEFAULTS.botName,
      company: (botCompanyInput && botCompanyInput.value.trim()) || DEFAULTS.company,
      greeting: (botGreetingInput && botGreetingInput.value.trim()) || DEFAULTS.greeting,
      persona: (botPersonaSelect && botPersonaSelect.value) || DEFAULTS.persona,
      position: (botPositionSelect && botPositionSelect.value) || DEFAULTS.position,
      accent: activeColor || DEFAULTS.accent,
    };
  }

  function updateEmbedSnippet() {
    if (!embedCodeOutput) return;
    var cfg = getStudioValues();
    var scriptSrc = getWidgetScriptUrl();

    embedCodeOutput.textContent =
      "<!-- Paste before </body> on any website -->\n" +
      "<script\n" +
      '  src="' + scriptSrc + '"\n' +
      '  data-bot-name="' + escapeAttr(cfg.botName) + '"\n' +
      '  data-company="' + escapeAttr(cfg.company) + '"\n' +
      '  data-accent="' + escapeAttr(cfg.accent) + '"\n' +
      '  data-position="' + escapeAttr(cfg.position) + '"\n' +
      '  data-persona="' + escapeAttr(cfg.persona) + '"\n' +
      '  data-greeting="' + escapeAttr(cfg.greeting) + '"\n' +
      "></script>";
  }

  function applyStudioToLiveBot(openPanel) {
    var cfg = getStudioValues();
    updateEmbedSnippet();
    if (window.BeaconBot) {
      window.BeaconBot.configure(cfg);
      if (openPanel) {
        window.BeaconBot.open();
      }
    }
  }

  if (colorSwatches) {
    colorSwatches.querySelectorAll(".swatch").forEach(function (swatch) {
      swatch.addEventListener("click", function () {
        colorSwatches.querySelectorAll(".swatch").forEach(function (s) {
          s.classList.remove("is-active");
        });
        swatch.classList.add("is-active");
        activeColor = swatch.getAttribute("data-color") || DEFAULTS.accent;
        applyStudioToLiveBot(false);
      });
    });
  }

  [botNameInput, botCompanyInput, botGreetingInput, botPersonaSelect, botPositionSelect].forEach(
    function (input) {
      if (input) {
        input.addEventListener("input", function () {
          updateEmbedSnippet();
        });
        input.addEventListener("change", function () {
          applyStudioToLiveBot(false);
        });
      }
    }
  );

  if (applyStudioBtn) {
    applyStudioBtn.addEventListener("click", function () {
      applyStudioToLiveBot(true);
    });
  }

  if (resetStudioBtn) {
    resetStudioBtn.addEventListener("click", function () {
      if (botNameInput) botNameInput.value = DEFAULTS.botName;
      if (botCompanyInput) botCompanyInput.value = DEFAULTS.company;
      if (botGreetingInput) botGreetingInput.value = DEFAULTS.greeting;
      if (botPersonaSelect) botPersonaSelect.value = DEFAULTS.persona;
      if (botPositionSelect) botPositionSelect.value = DEFAULTS.position;
      activeColor = DEFAULTS.accent;
      if (colorSwatches) {
        colorSwatches.querySelectorAll(".swatch").forEach(function (s) {
          s.classList.toggle("is-active", s.getAttribute("data-color") === DEFAULTS.accent);
        });
      }
      applyStudioToLiveBot(false);
    });
  }

  if (copySnippetBtn && embedCodeOutput) {
    copySnippetBtn.addEventListener("click", function () {
      var text = embedCodeOutput.textContent || "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          copySnippetBtn.textContent = "Copied!";
          window.setTimeout(function () {
            copySnippetBtn.textContent = "Copy Code";
          }, 1800);
        });
      } else {
        var area = document.createElement("textarea");
        area.value = text;
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
        copySnippetBtn.textContent = "Copied!";
        window.setTimeout(function () {
          copySnippetBtn.textContent = "Copy Code";
        }, 1800);
      }
    });
  }

  updateEmbedSnippet();

  // Pricing Billing Toggle
  var billingButtons = document.querySelectorAll("[data-billing]");
  var priceNums = document.querySelectorAll(".price-amount .num");

  billingButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var mode = btn.getAttribute("data-billing");
      billingButtons.forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      priceNums.forEach(function (el) {
        var nextVal = mode === "annual" ? el.getAttribute("data-annual") : el.getAttribute("data-monthly");
        if (nextVal) el.textContent = nextVal;
      });
    });
  });

  // Trial / Plan Signup Modal
  var trialModal = document.getElementById("trialModal");
  var closeModalBtn = document.getElementById("closeModalBtn");
  var doneModalBtn = document.getElementById("doneModalBtn");
  var goToStudioAfterSignup = document.getElementById("goToStudioAfterSignup");
  var trialForm = document.getElementById("trialForm");
  var trialPlanSelect = document.getElementById("trialPlan");
  var modalPlanSummary = document.getElementById("modalPlanSummary");
  var trialSuccess = document.getElementById("trialSuccess");
  var trialSuccessMsg = document.getElementById("trialSuccessMsg");

  function openTrialModal(planName) {
    if (!trialModal) return;
    if (trialForm) trialForm.hidden = false;
    if (trialSuccess) trialSuccess.hidden = true;
    if (trialPlanSelect && planName) {
      trialPlanSelect.value = planName;
    }
    if (modalPlanSummary && trialPlanSelect) {
      modalPlanSummary.innerHTML = "Selected plan: <strong>" + trialPlanSelect.value + "</strong>";
    }
    trialModal.hidden = false;
    trialModal.setAttribute("aria-hidden", "false");
  }

  function closeTrialModal() {
    if (!trialModal) return;
    trialModal.hidden = true;
    trialModal.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll("[data-open-trial]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openTrialModal(btn.getAttribute("data-open-trial"));
    });
  });

  if (trialPlanSelect && modalPlanSummary) {
    trialPlanSelect.addEventListener("change", function () {
      modalPlanSummary.innerHTML = "Selected plan: <strong>" + trialPlanSelect.value + "</strong>";
    });
  }

  if (closeModalBtn) closeModalBtn.addEventListener("click", closeTrialModal);
  if (doneModalBtn) doneModalBtn.addEventListener("click", closeTrialModal);
  if (goToStudioAfterSignup) {
    goToStudioAfterSignup.addEventListener("click", closeTrialModal);
  }

  if (trialModal) {
    trialModal.addEventListener("click", function (e) {
      if (e.target === trialModal) closeTrialModal();
    });
  }

  if (trialForm) {
    trialForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (document.getElementById("trialName") || {}).value || "there";
      var email = (document.getElementById("trialEmail") || {}).value || "";
      var site = (document.getElementById("trialWebsite") || {}).value || "your website";
      var plan = (trialPlanSelect && trialPlanSelect.value) || "Growth";

      trialForm.hidden = true;
      if (trialSuccess) trialSuccess.hidden = false;
      if (trialSuccessMsg) {
        trialSuccessMsg.textContent =
          "Thanks, " +
          name +
          "! Your " +
          plan +
          " trial workspace for " +
          site +
          " is ready (confirmation noted for " +
          email +
          "). Grab your embed script in the Live Studio.";
      }
    });
  }
})();
