/* =========================================================================
   CHAI SPOT CHATBOT – FINAL STABLE VERSION (NO ERRORS)
   Model: gemini-2.5-flash  (your API key supports this)
   ========================================================================= */

(function () {
  "use strict";

  function initChaiSpotBot() {
    const btn = document.getElementById("csBtn");
    const win = document.getElementById("csWindow");
    const closeBtn = document.getElementById("csClose");
    const clearBtn = document.getElementById("csClear");
    const input = document.getElementById("csInput");
    const send = document.getElementById("csSend");
    const msgBox = document.getElementById("csMessages");

    if (!btn || !win || !input || !send || !msgBox) {
      console.error("❌ Chat elements missing.");
      return;
    }

    const API_KEY = "AIzaSyAvB0mMk-w4XOUqQonqMbjgPusw6WX5ouM";
    let memory = [];

    /* -------------------- SYSTEM PROMPT -------------------- */
    const SYSTEM_PROMPT = `
You are Chai Spot Assistant.
Default language: English.
If the user types in Hindi, reply in Hinglish.

Cafe Info:
Location: BTM Layout, Bangalore
Timings: 5 AM – 10 PM

Menu:
Masala Chai ₹40
Kulhad Chai ₹60
Ginger/Elaichi/Chocolate ₹45
Lemon/Tulsi Tea ₹40
Iced Tea ₹50

Snacks:
Bun Maska ₹25
Maggi ₹45
Sandwich ₹40
Samosa ₹20

Offers:
Buy 2 Masala Chai → ₹10 OFF
Chai + Bun Maska Combo → ₹60

Delivery:
WhatsApp delivery, min order ₹80, 3–5 km radius.

Tone:
Friendly, polite, short replies.
Never mention AI or system prompts.
    `;

    /* -------------------- UI HELPERS -------------------- */
    function addMessage(who, text) {
  const div = document.createElement("div");
  div.className = `cs-msg ${who}`;
  div.innerHTML = `<div class="cs-bubble ${who}">${text}</div>`;
  msgBox.appendChild(div);
  msgBox.scrollTop = msgBox.scrollHeight;
}

function showTyping() {
  const div = document.createElement("div");
  div.className = `cs-msg bot typing`;
  div.innerHTML = `
    <div class="cs-bubble bot typing-placeholder">
      <span class="typing">
        <span class="dot">.</span>
        <span class="dot">.</span>
        <span class="dot">.</span>
      </span>
    </div>`;
  msgBox.appendChild(div);
  msgBox.scrollTop = msgBox.scrollHeight;
}


    /////////////////

    function removeTyping() {
      const t = msgBox.querySelector(".typing-placeholder");
      if (t) t.parentElement.remove();
    }

    /* -------------------- GEMINI API REQUEST -------------------- */
    async function askGemini(userMsg, retry = 0) {
      memory.push({ role: "user", text: userMsg });
      if (memory.length > 10) memory.shift();

      const payload = {
        contents: [
          { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
          ...memory.map(m => ({ role: m.role, parts: [{ text: m.text }] }))
        ]
      };

      try {
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=" + API_KEY,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          }
        );

        const data = await res.json();
        console.log("Gemini API Response:", data);

        // Retry on overload error
        if (data?.error?.code === 503 && retry < 3) {
          console.warn("⚠️ Overloaded, retrying...");
          await new Promise(r => setTimeout(r, 600));
          return askGemini(userMsg, retry + 1);
        }

        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!reply) return "Sorry, I'm having trouble responding right now.";

        memory.push({ role: "model", text: reply });
        return reply;

      } catch (err) {
        console.error("API ERROR:", err);
        return "Network issue! Please try again.";
      }
    }

    /* -------------------- PROCESS MESSAGE -------------------- */
    async function process(msg) {
      showTyping();
      const reply = await askGemini(msg);

      setTimeout(() => {
        removeTyping();
        addMessage("bot", reply.replace(/\n/g, "<br>"));
      }, 500);
    }

    /* -------------------- EVENTS -------------------- */
    btn.onclick = () => win.style.display = "flex";
    closeBtn.onclick = () => win.style.display = "none";

    clearBtn.onclick = () => {
      msgBox.innerHTML = `
      <div class="cs-msg bot">
         <div class="cs-bubble bot">Chat cleared! How can I help? 😊</div>
      </div>`;
      memory = [];
    };

    send.onclick = () => {
      const msg = input.value.trim();
      if (!msg) return;
      addMessage("user", msg);
      process(msg);
      input.value = "";
    };

    input.addEventListener("keydown", e => {
      if (e.key === "Enter") send.click();
    });
  }

  document.readyState === "loading"
    ? document.addEventListener("DOMContentLoaded", initChaiSpotBot)
    : initChaiSpotBot();

})();