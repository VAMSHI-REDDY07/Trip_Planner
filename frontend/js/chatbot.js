(function () {
  const FAQS = [
    {
      label: "How to plan trip?",
      keywords: ["plan trip", "generate itinerary", "create itinerary", "trip details"],
      answer: "Open Planner, fill source, destination, dates, and click Generate Smart Itinerary."
    },
    {
      label: "Login not working",
      keywords: ["login", "password", "email", "sign in"],
      answer: "For now this project accepts valid-format email/password in demo mode. If blocked, refresh and try again."
    },
    {
      label: "Server not running",
      keywords: ["server", "node", "start", "run", "eaddrinuse", "port"],
      answer: "Run `cd server` then `node index.js`. If port 8000 is busy, stop the old process and restart."
    },
    {
      label: "Change travel dates",
      keywords: ["date", "start date", "end date", "return date"],
      answer: "In Planner, edit Start Date (Departure) and End Date (Return), then click Generate or Regenerate."
    },
    {
      label: "Where is output?",
      keywords: ["output", "result", "report", "download", "itinerary"],
      answer: "Generated results appear below the form in Planner, with a Download button for report export."
    },
    {
      label: "Contact support",
      keywords: ["support", "help", "contact", "issue"],
      answer: "Use the About page contact section or share the exact error/log in chat to debug quickly."
    }
  ];

  function findAnswer(question) {
    const text = (question || "").toLowerCase().trim();
    if (!text) return "Type a question and I will help with quick guidance.";

    let best = null;
    let score = 0;
    for (const faq of FAQS) {
      let localScore = 0;
      for (const key of faq.keywords) {
        if (text.includes(key)) localScore += key.split(" ").length;
      }
      if (localScore > score) {
        score = localScore;
        best = faq;
      }
    }

    if (best) return best.answer;
    return "I could not match that yet. Try: planning, login, server start, dates, output, or support.";
  }

  function appendMessage(messagesEl, text, type) {
    const msg = document.createElement("div");
    msg.className = `av-msg ${type === "user" ? "av-msg-user" : "av-msg-bot"}`;
    msg.textContent = text;
    messagesEl.appendChild(msg);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function createWidget() {
    if (document.querySelector(".av-chatbot-toggle")) return;

    const toggle = document.createElement("button");
    toggle.className = "av-chatbot-toggle";
    toggle.type = "button";
    toggle.textContent = "Assistant";

    const panel = document.createElement("section");
    panel.className = "av-chatbot-panel av-chatbot-hidden";
    panel.innerHTML = `
      <div class="av-chatbot-header">
        <div class="av-chatbot-title">Quick Help Assistant</div>
        <button class="av-chatbot-close" type="button" aria-label="Close">x</button>
      </div>
      <div class="av-chatbot-messages"></div>
      <div class="av-chatbot-quick"></div>
      <form class="av-chatbot-form">
        <input class="av-chatbot-input" type="text" placeholder="Ask about login, planner, server..." />
        <button class="av-chatbot-send" type="submit">Send</button>
      </form>
    `;

    document.body.appendChild(toggle);
    document.body.appendChild(panel);

    const closeBtn = panel.querySelector(".av-chatbot-close");
    const form = panel.querySelector(".av-chatbot-form");
    const input = panel.querySelector(".av-chatbot-input");
    const messages = panel.querySelector(".av-chatbot-messages");
    const quick = panel.querySelector(".av-chatbot-quick");

    appendMessage(messages, "Hi, I can help with FAQs, setup, and common issues.", "bot");

    FAQS.slice(0, 5).forEach((faq) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "av-chatbot-chip";
      chip.textContent = faq.label;
      chip.addEventListener("click", function () {
        appendMessage(messages, faq.label, "user");
        appendMessage(messages, faq.answer, "bot");
      });
      quick.appendChild(chip);
    });

    toggle.addEventListener("click", function () {
      panel.classList.toggle("av-chatbot-hidden");
      if (!panel.classList.contains("av-chatbot-hidden")) {
        input.focus();
      }
    });

    closeBtn.addEventListener("click", function () {
      panel.classList.add("av-chatbot-hidden");
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      appendMessage(messages, text, "user");
      input.value = "";
      const answer = findAnswer(text);
      window.setTimeout(function () {
        appendMessage(messages, answer, "bot");
      }, 180);
    });
  }

  document.addEventListener("DOMContentLoaded", createWidget);
})();
