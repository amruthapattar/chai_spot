/* =========================================================================
   CHAI SPOT CHATBOT – Enhanced with Multimodal Support (Gemma 3 4B IT)
   ========================================================================= */

(function () {
  "use strict";

  // System Instruction for Chai Spot - PASSED TO COMMON WORKER
  const SYSTEM_PROMPT = `You are Chai Spot Assistant.
  IMPORTANT: 
  - Keep responses EXTREMELY SHORT and CONCISE (Max 2 sentences).
  - No long paragraphs.
  - If the user types in Hindi, reply in Hinglish.

  Cafe Info:
  Location: BTM Layout, Bangalore. Timings: 5 AM – 10 PM
  
  Menu:
  Masala Chai ₹40, Kulhad Chai ₹60, Bun Maska ₹25, Maggi ₹45, Sandwich ₹40.
  
  Offers:
  Buy 2 Masala Chai -> ₹10 OFF. Combo: Chai + Bun Maska -> ₹60.`;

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

    const WORKER_URL = "https://long-wave-c9b2.cogniqaiamruthap.workers.dev/";
    let memory = [];
    let currentImage = null;

    // Create image upload elements if they don't exist
    if (!document.getElementById("csImageBtn")) {
      const uploadBtn = document.createElement("button");
      uploadBtn.id = "csImageBtn";
      uploadBtn.innerHTML = "📷";
      uploadBtn.style.cssText = "background: transparent; border: none; font-size: 20px; cursor: pointer; padding: 5px; margin-right: 5px;";
      uploadBtn.title = "Upload image of food/chai";
      
      const imageInput = document.createElement("input");
      imageInput.type = "file";
      imageInput.id = "csImageInput";
      imageInput.accept = "image/*";
      imageInput.style.display = "none";
      
      const previewDiv = document.createElement("div");
      previewDiv.id = "csImagePreview";
      previewDiv.style.cssText = "display: none; padding: 5px; text-align: center; margin: 5px 0;";
      
      // Insert near input
      if (input && input.parentNode) {
        input.parentNode.insertBefore(uploadBtn, input);
        input.parentNode.appendChild(imageInput);
        input.parentNode.insertBefore(previewDiv, input);
      }
    }

    const imageBtn = document.getElementById("csImageBtn");
    const imageInput = document.getElementById("csImageInput");
    const imagePreview = document.getElementById("csImagePreview");

    /* -------------------- IMAGE UPLOAD HANDLER -------------------- */
    imageBtn?.addEventListener("click", () => imageInput.click());

    imageInput?.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (file && file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const base64String = event.target.result.split(",")[1];
          currentImage = {
            mimeType: file.type,
            data: base64String
          };
          
          imagePreview.innerHTML = `
            <div style="position: relative; display: inline-block;">
              <img src="${event.target.result}" style="max-width: 120px; max-height: 80px; border-radius: 6px; border: 2px solid #b45a15;">
              <button id="csRemoveImage" style="position: absolute; top: -6px; right: -6px; background: #b45a15; color: white; border: none; border-radius: 50%; width: 20px; height: 20px; cursor: pointer; font-size: 14px; line-height: 1;">×</button>
            </div>
          `;
          imagePreview.style.display = "block";
          
          document.getElementById("csRemoveImage").addEventListener("click", () => {
            currentImage = null;
            imagePreview.style.display = "none";
            imagePreview.innerHTML = "";
            imageInput.value = "";
          });
        };
        reader.readAsDataURL(file);
      }
    });

    /* -------------------- UI HELPERS -------------------- */
    function addMessage(who, text, imageUrl = null) {
      const div = document.createElement("div");
      div.className = `cs-msg ${who}`;
      
      let content = "";
      if (imageUrl) {
        content += `<img src="${imageUrl}" style="max-width: 150px; border-radius: 8px; margin-bottom: 6px; display: block;">`;
      }
      content += `<div class="cs-bubble ${who}">${text}</div>`;
      
      div.innerHTML = content;
      msgBox.appendChild(div);
      msgBox.scrollTop = msgBox.scrollHeight;
    }

    function showTyping() {
      const div = document.createElement("div");
      div.className = `cs-msg bot typing`;
      div.innerHTML = `
        <div class="cs-bubble bot typing-placeholder">
          <span class="typing">
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
          </span>
        </div>`;
      msgBox.appendChild(div);
      msgBox.scrollTop = msgBox.scrollHeight;
    }

    function removeTyping() {
      const t = msgBox.querySelector(".typing-placeholder");
      if (t) t.parentElement.remove();
    }

    /* -------------------- WORKER API REQUEST -------------------- */
    async function askWorker(userMsg, imageData = null, retry = 0) {
      memory.push({ role: "user", text: userMsg });
      if (memory.length > 10) {
        memory = memory.slice(-10);
      }

      try {
        const requestBody = {
          message: userMsg,
          systemPrompt: SYSTEM_PROMPT,
          business: "chaispot",
          model: "gemma-3-4b-it",
          history: memory.slice(0, -1),
          temperature: 0.85,
          maxOutputTokens: 512
        };

        if (imageData) {
          requestBody.image = imageData;
        }

        const res = await fetch(WORKER_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody)
        });

        const data = await res.json();
        console.log("Worker API Response:", data);

        if (data.retry && retry < 3) {
          console.warn("⚠️ Service busy, retrying...");
          await new Promise(r => setTimeout(r, 1000 * (retry + 1)));
          return askWorker(userMsg, imageData, retry + 1);
        }

        if (!data.success) {
          throw new Error(data.error || "Failed to get response");
        }

        const reply = data.response || data.reply || data.message || data.text;
        memory.push({ role: "model", text: reply });
        return reply;

      } catch (err) {
        console.error("API ERROR:", err);
        return "Network issue! Please try again or visit us at BTM Layout, Bangalore. 🙏";
      }
    }

    /* -------------------- PROCESS MESSAGE -------------------- */
    async function process(msg, imageData = null) {
      showTyping();
      const reply = await askWorker(msg, imageData);

      setTimeout(() => {
        removeTyping();
        addMessage("bot", reply.replace(/\n/g, "<br>"));
      }, 500);
    }

    /* -------------------- EVENTS -------------------- */
    btn.onclick = () => {
      win.style.display = "flex";
      if (msgBox.children.length === 0) {
        addMessage("bot", "Namaste! 🙏 Welcome to Chai Spot! Ask me about our chai, snacks, offers, or share a food photo! 🍵📷");
      }
    };
    
    closeBtn.onclick = () => win.style.display = "none";

    clearBtn.onclick = () => {
      msgBox.innerHTML = `
      <div class="cs-msg bot">
         <div class="cs-bubble bot">Chat cleared! How can I help? 😊</div>
      </div>`;
      memory = [];
      currentImage = null;
      if (imagePreview) {
        imagePreview.style.display = "none";
        imagePreview.innerHTML = "";
      }
      if (imageInput) {
        imageInput.value = "";
      }
    };

    send.onclick = () => {
      const msg = input.value.trim();
      if (!msg && !currentImage) return;
      
      const messageText = msg || "Can you identify this?";
      const imageToSend = currentImage;
      
      if (imageToSend) {
        const imageDataUrl = `data:${imageToSend.mimeType};base64,${imageToSend.data}`;
        addMessage("user", messageText, imageDataUrl);
      } else {
        addMessage("user", messageText);
      }
      
      process(messageText, imageToSend);
      
      input.value = "";
      currentImage = null;
      
      if (imagePreview) {
        imagePreview.style.display = "none";
        imagePreview.innerHTML = "";
      }
      if (imageInput) {
        imageInput.value = "";
      }
    };

    input.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send.click();
      }
    });
  }

  // Inject CSS - Matches your HTML styling exactly
  const style = document.createElement("style");
  style.textContent = `
    .cs-bubble {
      max-width: 75%;
      padding: 10px 14px;
      border-radius: 14px;
      color: #422b0c;
      font-size: 0.95rem;
      line-height: 1.4;
      white-space: pre-wrap;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }
    .cs-bubble.user { 
      background: #fff3e3; 
      border-bottom-right-radius: 6px; 
    }
    .cs-bubble.bot { 
      background: #f5d8b8; 
      border-bottom-left-radius: 6px; 
    }
    
    /* Typing animation */
    .typing {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .typing-placeholder {
      padding: 8px 12px !important;
      width: fit-content !important;
    }
    .typing .dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #999;
      animation: typingDot 1.4s infinite;
    }
    .typing .dot:nth-child(2) {
      animation-delay: 0.2s;
    }
    .typing .dot:nth-child(3) {
      animation-delay: 0.4s;
    }
    @keyframes typingDot {
      0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
      30% { opacity: 1; transform: translateY(-4px); }
    }
  `;
  document.head.appendChild(style);

  document.readyState === "loading"
    ? document.addEventListener("DOMContentLoaded", initChaiSpotBot)
    : initChaiSpotBot();

})();