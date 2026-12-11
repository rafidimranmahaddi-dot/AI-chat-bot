(function () {
  "use strict";

  if (window.BeaconBot && window.BeaconBot.__mounted) {
    return;
  }

  var currentScript = document.currentScript;
  function readAttr(name, fallback) {
    if (!currentScript) return fallback;
    var val = currentScript.getAttribute("data-" + name);
    return val && val.trim() ? val.trim() : fallback;
  }

  var config = {
    botName: readAttr("bot-name", "BeaconBot Assistant"),
    company: readAttr("company", "BeaconBot"),
    accent: readAttr("accent", "#4f46e5"),
    position: readAttr("position", "right") === "left" ? "left" : "right",
    persona: readAttr("persona", "sales"),
    greeting: readAttr(
      "greeting",
      "Hi there! I'm BeaconBot's live AI assistant. Ask me about pricing, installation, or features!"
    ),
  };

  var STORAGE_KEY = "beaconbot_chat_v1_" + config.company.toLowerCase().replace(/[^a-z0-9]/g, "_");

  var state = {
    isOpen: false,
    awaitingLeadEmail: false,
    hasUnread: true,
    messages: [],
  };

  function safeLoadMessages() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function safeSaveMessages() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.messages.slice(-40)));
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
  }

  var saved = safeLoadMessages();
  if (saved) {
    state.messages = saved;
    state.hasUnread = false;
  } else {
    state.messages = [
      {
        role: "bot",
        text: config.greeting,
        time: formatTime(new Date()),
      },
    ];
  }

  function formatTime(date) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderTextWithBreaks(str) {
    return escapeHtml(str).replace(/\n/g, "<br>");
  }

  function getPersonaChips() {
    if (config.persona === "support") {
      return [
        "How do I install the widget?",
        "Does it work on GitHub Pages?",
        "Connect me to a human",
      ];
    }
    if (config.persona === "ecommerce") {
      return [
        "Recommend a plan for my store",
        "Does it capture customer emails?",
        "How fast does it load?",
      ];
    }
    return [
      "How much does BeaconBot cost?",
      "How do I install it on my website?",
      "Help me pick a plan",
      "Talk to sales",
    ];
  }

  function generateBotReply(input) {
    var text = input.trim();
    var lower = text.toLowerCase();

    // Handle lead email capture state
    if (state.awaitingLeadEmail) {
      var emailMatch = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      if (emailMatch) {
        state.awaitingLeadEmail = false;
        return {
          text:
            "Got it! I saved " +
            emailMatch[0] +
            " for the " +
            config.company +
            " team along with our chat transcript. Someone will follow up shortly.\n\nMeanwhile, you can also customize your embed snippet right in the Live Studio section.",
          chips: ["How do I install it on my website?", "See pricing plans"],
        };
      }
      if (/cancel|nevermind|no thanks|skip/i.test(lower)) {
        state.awaitingLeadEmail = false;
        return {
          text: "No problem at all! Let me know if you have any questions about features, pricing, or embedding.",
          chips: getPersonaChips(),
        };
      }
      return {
        text: "Please enter a valid email address (for example, name@company.com), or type 'cancel' to keep browsing.",
        chips: ["Cancel"],
      };
    }

    if (/^(hi|hello|hey|good morning|good afternoon|yo)\b/i.test(lower)) {
      return {
        text:
          "Hey there! Welcome to " +
          config.company +
          ". I'm " +
          config.botName +
          "—I can answer questions about plans, live customization, or how to embed a chatbot on your own site.",
        chips: getPersonaChips(),
      };
    }

    if (/price|pricing|cost|how much|plan|plans|starter|growth|agency|monthly|annual/i.test(lower)) {
      if (/pick|recommend|which plan|right plan|choose/i.test(lower)) {
        return {
          text:
            "Here's a quick guide to picking a plan:\n• Starter ($19/mo, or $15/mo annual): 1 website & 2,000 messages — best for personal sites.\n• Growth ($49/mo, or $39/mo annual): 5 websites, 25,000 messages & no branding — best for SaaS & stores.\n• Agency ($129/mo, or $103/mo annual): Unlimited client sites & white-label dashboard.\n\nHow many websites do you want to put a chatbot on?",
          chips: ["Just 1 website", "2 to 5 websites", "Client websites (Agency)"],
        };
      }
      return {
        text:
          "Our plans start at $19/mo for Starter (1 site), $49/mo for Growth (5 sites, removes branding), and $129/mo for Agency (unlimited client sites). Annual billing saves 20%, and every plan includes a 14-day free trial.",
        chips: ["Help me pick a plan", "How do I install it on my website?", "Talk to sales"],
      };
    }

    if (/just 1|one site|1 website|personal/i.test(lower)) {
      return {
        text: "Starter ($19/mo or $15/mo billed annually) is your best fit! You get 1 custom chatbot, 2,000 monthly messages, and instant lead capture.",
        chips: ["How do I install it on my website?", "Talk to sales"],
      };
    }

    if (/2 to 5|five|5 site|saas|store|ecommerce|e-commerce/i.test(lower)) {
      return {
        text: "Growth ($49/mo or $39/mo billed annually) is ideal! It covers up to 5 websites, 25,000 messages/month, CRM webhooks, and removes BeaconBot branding.",
        chips: ["How do I install it on my website?", "Talk to sales"],
      };
    }

    if (/client|agency|unlimited|many sites/i.test(lower)) {
      return {
        text: "Our Agency plan ($129/mo or $103/mo billed annually) gives you unlimited client websites, 150,000 messages/month, and white-label controls.",
        chips: ["Talk to sales", "How do I install it on my website?"],
      };
    }

    if (/install|embed|script|code|setup|how does.*work|tour|add.*site/i.test(lower)) {
      return {
        text:
          "Installing takes under 60 seconds:\n1. Customize your bot name, colors, and greeting in the Live Studio section.\n2. Copy the generated <script src=\"widget.js\" ...></script> tag.\n3. Paste it right before </body> in your HTML, Shopify, WordPress, or React app.",
        chips: ["Does it work on GitHub Pages?", "How fast does it load?", "How much does BeaconBot cost?"],
      };
    }

    if (/github|pages|static|shopify|wordpress|webflow|react|next|wix/i.test(lower)) {
      return {
        text:
          "Yes! BeaconBot works on GitHub Pages, Netlify, Vercel, Shopify, WordPress, Webflow, React, and plain HTML. The widget runs completely client-side with Shadow DOM isolation so it never breaks your site's styling.",
        chips: ["How do I install it on my website?", "See pricing plans"],
      };
    }

    if (/fast|size|kb|performance|speed|lightweight/i.test(lower)) {
      return {
        text: "Our standalone widget.js is under 7 KB gzipped and has zero external dependencies, so it won't slow down your Core Web Vitals.",
        chips: ["Can I customize colors?", "How much does BeaconBot cost?"],
      };
    }

    if (/custom|color|brand|logo|position|greeting|studio/i.test(lower)) {
      return {
        text:
          "You can customize the bot's name, brand color, corner position (bottom-left or bottom-right), role, and welcome greeting. Try the Live Studio right on this page and hit 'Apply & Open Live Chat' to see me update instantly!",
        chips: ["How do I install it on my website?", "Talk to sales"],
      };
    }

    if (/human|sales|agent|email|contact|demo|book|support|lead/i.test(lower)) {
      state.awaitingLeadEmail = true;
      return {
        text:
          "I'd love to connect you with the " +
          config.company +
          " team! What's the best email address to reach you at?",
        chips: ["Cancel"],
      };
    }

    return {
      text:
        "Great question! I'm " +
        config.botName +
        " (" +
        config.persona +
        " mode) running on " +
        config.company +
        ". I can help with pricing, 1-line script installation, GitHub Pages hosting, or connecting you with our team. What would you like to explore?",
      chips: getPersonaChips(),
    };
  }

  // Mount Shadow DOM host
  var host = document.createElement("div");
  host.id = "beaconbot-widget-root";
  document.body.appendChild(host);
  var shadow = host.attachShadow({ mode: "open" });

  var styleEl = document.createElement("style");
  shadow.appendChild(styleEl);

  var containerEl = document.createElement("div");
  shadow.appendChild(containerEl);

  function buildStyles() {
    var isLeft = config.position === "left";
    var sideProp = isLeft ? "left: 22px; right: auto;" : "right: 22px; left: auto;";
    return (
      ":host { all: initial; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }\n" +
      "* { box-sizing: border-box; }\n" +
      ".bb-wrap { position: fixed; bottom: 22px; " + sideProp + " z-index: 2147483000; }\n" +
      ".bb-launcher {\n" +
      "  position: relative;\n" +
      "  display: inline-flex; align-items: center; gap: 10px;\n" +
      "  height: 56px; padding: 0 18px;\n" +
      "  border-radius: 999px; border: none; cursor: pointer;\n" +
      "  background: " + config.accent + "; color: #ffffff;\n" +
      "  font-family: inherit; font-size: 14px; font-weight: 700;\n" +
      "  box-shadow: 0 14px 30px -8px rgba(15, 23, 42, 0.38);\n" +
      "  transition: transform 0.16s ease, box-shadow 0.16s ease;\n" +
      "}\n" +
      ".bb-launcher:hover { transform: translateY(-2px); box-shadow: 0 18px 34px -8px rgba(15, 23, 42, 0.45); }\n" +
      ".bb-badge {\n" +
      "  position: absolute; top: -4px; right: -2px;\n" +
      "  width: 18px; height: 18px; border-radius: 50%;\n" +
      "  background: #ef4444; color: #ffffff; font-size: 11px; font-weight: 800;\n" +
      "  display: grid; place-items: center; border: 2px solid #ffffff;\n" +
      "}\n" +
      ".bb-panel {\n" +
      "  position: absolute; bottom: 70px; " + (isLeft ? "left: 0;" : "right: 0;") + "\n" +
      "  width: min(372px, calc(100vw - 28px)); height: min(530px, calc(100vh - 115px));\n" +
      "  background: #ffffff; border-radius: 18px;\n" +
      "  border: 1px solid #e2e8f0;\n" +
      "  box-shadow: 0 24px 60px -12px rgba(15, 23, 42, 0.28);\n" +
      "  display: flex; flex-direction: column; overflow: hidden;\n" +
      "  animation: bbPop 0.18s ease-out;\n" +
      "}\n" +
      "@keyframes bbPop { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }\n" +
      ".bb-header {\n" +
      "  display: flex; align-items: center; justify-content: space-between; gap: 10px;\n" +
      "  padding: 14px 16px; background: " + config.accent + "; color: #ffffff;\n" +
      "}\n" +
      ".bb-header-info { display: flex; align-items: center; gap: 10px; min-width: 0; }\n" +
      ".bb-avatar {\n" +
      "  width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0;\n" +
      "  background: rgba(255,255,255,0.22); display: grid; place-items: center;\n" +
      "  font-weight: 800; font-size: 14px;\n" +
      "}\n" +
      ".bb-title { font-size: 14px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n" +
      ".bb-sub { font-size: 11px; opacity: 0.9; display: flex; align-items: center; gap: 5px; }\n" +
      ".bb-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; }\n" +
      ".bb-head-btns { display: flex; gap: 6px; }\n" +
      ".bb-icon-btn {\n" +
      "  width: 28px; height: 28px; border-radius: 8px; border: none;\n" +
      "  background: rgba(255,255,255,0.16); color: #ffffff; cursor: pointer;\n" +
      "  font-size: 15px; line-height: 1; display: grid; place-items: center;\n" +
      "}\n" +
      ".bb-icon-btn:hover { background: rgba(255,255,255,0.28); }\n" +
      ".bb-messages {\n" +
      "  flex: 1; overflow-y: auto; padding: 14px; background: #f8fafc;\n" +
      "  display: flex; flex-direction: column; gap: 10px;\n" +
      "}\n" +
      ".bb-msg-row { display: flex; flex-direction: column; max-width: 84%; }\n" +
      ".bb-msg-row.bot { align-self: flex-start; }\n" +
      ".bb-msg-row.user { align-self: flex-end; align-items: flex-end; }\n" +
      ".bb-bubble {\n" +
      "  padding: 10px 12px; border-radius: 14px; font-size: 13px; line-height: 1.48; word-break: break-word;\n" +
      "}\n" +
      ".bb-msg-row.bot .bb-bubble {\n" +
      "  background: #ffffff; color: #0f172a; border: 1px solid #e2e8f0; border-bottom-left-radius: 4px;\n" +
      "}\n" +
      ".bb-msg-row.user .bb-bubble {\n" +
      "  background: " + config.accent + "; color: #ffffff; border-bottom-right-radius: 4px;\n" +
      "}\n" +
      ".bb-time { font-size: 10px; color: #94a3b8; margin-top: 3px; padding: 0 3px; }\n" +
      ".bb-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 14px 4px; background: #f8fafc; border-top: 1px solid #f1f5f9; }\n" +
      ".bb-chip {\n" +
      "  font-family: inherit; font-size: 11.5px; font-weight: 600;\n" +
      "  padding: 5px 10px; border-radius: 999px;\n" +
      "  border: 1px solid #cbd5e1; background: #ffffff; color: #1e293b;\n" +
      "  cursor: pointer; transition: background 0.15s;\n" +
      "}\n" +
      ".bb-chip:hover { background: #f1f5f9; border-color: #94a3b8; }\n" +
      ".bb-form {\n" +
      "  display: flex; gap: 8px; padding: 10px 12px;\n" +
      "  background: #ffffff; border-top: 1px solid #e2e8f0;\n" +
      "}\n" +
      ".bb-input {\n" +
      "  flex: 1; border: 1px solid #cbd5e1; border-radius: 10px;\n" +
      "  padding: 9px 11px; font-family: inherit; font-size: 13px; color: #0f172a;\n" +
      "}\n" +
      ".bb-input:focus { outline: 2px solid rgba(79,70,229,0.2); border-color: " + config.accent + "; }\n" +
      ".bb-send {\n" +
      "  border: none; border-radius: 10px; padding: 0 14px;\n" +
      "  background: " + config.accent + "; color: #ffffff;\n" +
      "  font-family: inherit; font-size: 13px; font-weight: 700; cursor: pointer;\n" +
      "}\n" +
      ".bb-send:disabled { opacity: 0.5; cursor: default; }\n" +
      ".bb-powered { text-align: center; font-size: 10.5px; color: #94a3b8; padding: 0 0 7px; background: #ffffff; }\n" +
      ".bb-typing { display: inline-flex; gap: 4px; padding: 4px 2px; }\n" +
      ".bb-typing span { width: 6px; height: 6px; border-radius: 50%; background: #94a3b8; animation: bbBlink 1.2s infinite both; }\n" +
      ".bb-typing span:nth-child(2) { animation-delay: 0.2s; }\n" +
      ".bb-typing span:nth-child(3) { animation-delay: 0.4s; }\n" +
      "@keyframes bbBlink { 0%, 80%, 100% { opacity: 0.25; } 40% { opacity: 1; } }\n"
    );
  }

  var currentChips = getPersonaChips();
  var isTyping = false;

  function render() {
    styleEl.textContent = buildStyles();
    var initial = escapeHtml((config.botName || "B").charAt(0).toUpperCase());

    var html = '<div class="bb-wrap">';
    if (state.isOpen) {
      html +=
        '<div class="bb-panel" role="dialog" aria-label="' + escapeHtml(config.botName) + '">' +
        '  <div class="bb-header">' +
        '    <div class="bb-header-info">' +
        '      <div class="bb-avatar">' + initial + "</div>" +
        '      <div style="min-width:0">' +
        '        <div class="bb-title">' + escapeHtml(config.botName) + "</div>" +
        '        <div class="bb-sub"><span class="bb-dot"></span> Online &middot; ' + escapeHtml(config.company) + "</div>" +
        "      </div>" +
        "    </div>" +
        '    <div class="bb-head-btns">' +
        '      <button type="button" class="bb-icon-btn" id="bbResetBtn" title="Reset chat" aria-label="Reset conversation">&#8635;</button>' +
        '      <button type="button" class="bb-icon-btn" id="bbCloseBtn" title="Close chat" aria-label="Close chat">&times;</button>' +
        "    </div>" +
        "  </div>" +
        '  <div class="bb-messages" id="bbMessages">';

      for (var i = 0; i < state.messages.length; i++) {
        var msg = state.messages[i];
        var cls = msg.role === "user" ? "user" : "bot";
        html +=
          '<div class="bb-msg-row ' + cls + '">' +
          '  <div class="bb-bubble">' + renderTextWithBreaks(msg.text) + "</div>" +
          '  <div class="bb-time">' + escapeHtml(msg.time || "") + "</div>" +
          "</div>";
      }

      if (isTyping) {
        html +=
          '<div class="bb-msg-row bot">' +
          '  <div class="bb-bubble"><div class="bb-typing"><span></span><span></span><span></span></div></div>' +
          "</div>";
      }

      html += "  </div>";

      if (currentChips && currentChips.length) {
        html += '<div class="bb-chips">';
        for (var c = 0; c < currentChips.length; c++) {
          html +=
            '<button type="button" class="bb-chip" data-chip="' +
            escapeHtml(currentChips[c]) +
            '">' +
            escapeHtml(currentChips[c]) +
            "</button>";
        }
        html += "</div>";
      }

      html +=
        '  <form class="bb-form" id="bbForm">' +
        '    <input class="bb-input" id="bbInput" type="text" placeholder="Ask a question..." autocomplete="off" />' +
        '    <button class="bb-send" type="submit">Send</button>' +
        "  </form>" +
        '  <div class="bb-powered">Powered by BeaconBot</div>' +
        "</div>";
    }

    html +=
      '<button type="button" class="bb-launcher" id="bbLauncher" aria-label="Toggle chat assistant">' +
      '  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '    <path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H9.5L5 20.5V17H7a3 3 0 0 1-3-3V7z" fill="currentColor"/>' +
      "  </svg>" +
      "  <span>" + (state.isOpen ? "Close Chat" : "Chat with us") + "</span>" +
      (!state.isOpen && state.hasUnread ? '<span class="bb-badge">1</span>' : "") +
      "</button>";

    html += "</div>";

    containerEl.innerHTML = html;

    var launcher = shadow.getElementById("bbLauncher");
    if (launcher) {
      launcher.addEventListener("click", function () {
        if (state.isOpen) close();
        else open();
      });
    }

    var closeBtn = shadow.getElementById("bbCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", close);

    var resetBtn = shadow.getElementById("bbResetBtn");
    if (resetBtn) resetBtn.addEventListener("click", resetConversation);

    var form = shadow.getElementById("bbForm");
    var input = shadow.getElementById("bbInput");
    if (form && input) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var val = input.value.trim();
        if (!val || isTyping) return;
        sendUserMessage(val);
      });
    }

    var chipEls = shadow.querySelectorAll(".bb-chip");
    for (var j = 0; j < chipEls.length; j++) {
      chipEls[j].addEventListener("click", function () {
        var promptText = this.getAttribute("data-chip");
        if (promptText && !isTyping) {
          sendUserMessage(promptText);
        }
      });
    }

    var list = shadow.getElementById("bbMessages");
    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }

  function sendUserMessage(text) {
    state.messages.push({
      role: "user",
      text: text,
      time: formatTime(new Date()),
    });
    safeSaveMessages();
    isTyping = true;
    render();

    window.setTimeout(function () {
      var reply = generateBotReply(text);
      isTyping = false;
      state.messages.push({
        role: "bot",
        text: reply.text,
        time: formatTime(new Date()),
      });
      if (reply.chips && reply.chips.length) {
        currentChips = reply.chips;
      }
      safeSaveMessages();
      render();
      var input = shadow.getElementById("bbInput");
      if (input) input.focus();
    }, 340);
  }

  function open() {
    state.isOpen = true;
    state.hasUnread = false;
    render();
    var input = shadow.getElementById("bbInput");
    if (input) input.focus();
  }

  function close() {
    state.isOpen = false;
    render();
  }

  function ask(questionText) {
    open();
    if (questionText && questionText.trim()) {
      sendUserMessage(questionText.trim());
    }
  }

  function resetConversation() {
    state.awaitingLeadEmail = false;
    state.messages = [
      {
        role: "bot",
        text: config.greeting,
        time: formatTime(new Date()),
      },
    ];
    currentChips = getPersonaChips();
    safeSaveMessages();
    render();
  }

  function configure(options) {
    if (!options || typeof options !== "object") return;
    if (options.botName) config.botName = String(options.botName);
    if (options.company) config.company = String(options.company);
    if (options.accent) config.accent = String(options.accent);
    if (options.position === "left" || options.position === "right") {
      config.position = options.position;
    }
    if (options.persona) {
      config.persona = String(options.persona);
      currentChips = getPersonaChips();
    }
    if (options.greeting && options.greeting !== config.greeting) {
      config.greeting = String(options.greeting);
      if (state.messages.length === 1 && state.messages[0].role === "bot") {
        state.messages[0].text = config.greeting;
        safeSaveMessages();
      }
    }
    render();
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && state.isOpen) {
      close();
    }
  });

  window.BeaconBot = {
    __mounted: true,
    open: open,
    close: close,
    ask: ask,
    configure: configure,
    reset: resetConversation,
    getConfig: function () {
      return Object.assign({}, config);
    },
  };

  render();
})();
