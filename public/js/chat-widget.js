// public/js/chat-widget.js
// A floating "AI Job Match" launcher + panel, meant to be dropped into any
// page with a single <script src="/js/chat-widget.js"></script>. Talks to
// the streaming endpoint so replies appear token-by-token instead of after
// a long pause. Works for anonymous visitors too — browsing/matching jobs
// doesn't require login, only applying does.

(function () {
  const STYLE = `
    #wb-chat-launcher {
      position: fixed; bottom: 20px; right: 20px; z-index: 9999;
      width: 56px; height: 56px; border-radius: 999px; border: none;
      background: #1B2A4A; color: #EEE8DC; font-size: 22px; cursor: pointer;
      box-shadow: 0 4px 16px rgba(27,42,74,0.35);
      display: flex; align-items: center; justify-content: center;
      font-family: 'IBM Plex Mono', monospace;
      transition: transform 0.15s ease;
    }
    #wb-chat-launcher:hover { transform: scale(1.06); }
    #wb-chat-launcher.pulse::before {
      content: '';
      position: absolute; inset: -4px;
      border-radius: 999px; border: 2px solid #D9A441;
      animation: wb-pulse 1.8s ease-out infinite;
    }
    @keyframes wb-pulse {
      0% { transform: scale(1); opacity: 0.7; }
      100% { transform: scale(1.5); opacity: 0; }
    }
    #wb-chat-panel {
      position: fixed; bottom: 88px; right: 20px; z-index: 9999;
      width: min(360px, calc(100vw - 32px)); height: min(500px, calc(100vh - 140px));
      background: #FBF8F2; border: 1px solid rgba(27,42,74,0.15); border-radius: 8px;
      box-shadow: 0 12px 32px rgba(27,42,74,0.25);
      display: flex; flex-direction: column; overflow: hidden;
      font-family: 'Inter', sans-serif;
      opacity: 0; transform: translateY(12px) scale(0.98);
      pointer-events: none;
      transition: opacity 0.18s ease, transform 0.18s cubic-bezier(0.16, 1, 0.3, 1);
    }
    #wb-chat-panel.open {
      opacity: 1; transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    #wb-chat-header {
      background: #1B2A4A; color: #EEE8DC; padding: 12px 16px;
      font-family: 'Fraunces', serif; font-size: 16px;
      display: flex; align-items: center; justify-content: space-between;
    }
    #wb-chat-close { background: none; border: none; color: #D9A441; cursor: pointer; font-size: 16px; }
    #wb-chat-log { flex: 1; overflow-y: auto; padding: 12px; font-size: 13px; color: #1B2A4A; }
    .wb-msg { margin-bottom: 10px; line-height: 1.4; animation: wb-msg-in 0.2s ease-out both; }
    @keyframes wb-msg-in {
      from { opacity: 0; transform: translateY(4px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .wb-msg.user { text-align: right; }
    .wb-msg .bubble { display: inline-block; padding: 6px 10px; border-radius: 6px; max-width: 85%; white-space: pre-wrap; }
    .wb-msg.user .bubble { background: #1B2A4A; color: #EEE8DC; }
    .wb-msg.assistant .bubble { background: #1B2A4A0D; }
    .wb-status { font-family: 'IBM Plex Mono', monospace; font-size: 11px; color: #1B2A4A80; margin-bottom: 8px; }
    .wb-job-card { border: 1px solid rgba(27,42,74,0.15); border-radius: 4px; padding: 8px; margin-top: 6px; background: #fff; transition: box-shadow 0.15s ease; }
    .wb-job-card:hover { box-shadow: 0 4px 12px rgba(27,42,74,0.1); }
    .wb-job-card b { font-family: 'Fraunces', serif; }
    #wb-chat-input-row { display: flex; border-top: 1px solid rgba(27,42,74,0.1); }
    #wb-chat-input { flex: 1; border: none; padding: 10px; font-size: 13px; outline: none; background: transparent; color: #1B2A4A; }
    #wb-chat-send { border: none; background: #1B2A4A; color: #EEE8DC; padding: 0 16px; cursor: pointer; font-family: 'IBM Plex Mono', monospace; font-size: 11px; text-transform: uppercase; }
    #wb-chat-send:disabled { opacity: 0.5; cursor: default; }
    .wb-typing { display: inline-flex; gap: 3px; padding: 8px 10px; }
    .wb-typing span {
      width: 6px; height: 6px; border-radius: 50%; background: rgba(27,42,74,0.4);
      animation: wb-bounce 1.1s ease-in-out infinite;
    }
    .wb-typing span:nth-child(2) { animation-delay: 0.15s; }
    .wb-typing span:nth-child(3) { animation-delay: 0.3s; }
    @keyframes wb-bounce {
      0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
      30% { transform: translateY(-4px); opacity: 1; }
    }
  `;

  function injectStyles() {
    const s = document.createElement('style');
    s.textContent = STYLE;
    document.head.appendChild(s);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildDom() {
    const launcher = document.createElement('button');
    launcher.id = 'wb-chat-launcher';
    launcher.className = 'pulse';
    launcher.style.position = 'fixed'; // ensure ::before positions relative to this
    launcher.setAttribute('aria-label', 'AI Job Match assistant');
    launcher.textContent = '💬';

    const panel = document.createElement('div');
    panel.id = 'wb-chat-panel';
    panel.innerHTML = `
      <div id="wb-chat-header">
        <span>AI Job Match</span>
        <button id="wb-chat-close" aria-label="Close">✕</button>
      </div>
      <div id="wb-chat-log"></div>
      <div id="wb-chat-input-row">
        <input id="wb-chat-input" type="text" placeholder="Tell me what job you're looking for…" />
        <button id="wb-chat-send">Send</button>
      </div>
    `;

    document.body.appendChild(launcher);
    document.body.appendChild(panel);
    return { launcher, panel };
  }

  function init() {
    injectStyles();
    const { launcher, panel } = buildDom();
    const log = panel.querySelector('#wb-chat-log');
    const input = panel.querySelector('#wb-chat-input');
    const sendBtn = panel.querySelector('#wb-chat-send');
    const closeBtn = panel.querySelector('#wb-chat-close');

    let history = [];
    let greeted = false;

    launcher.addEventListener('click', () => {
      panel.classList.toggle('open');
      launcher.classList.remove('pulse'); // stop drawing attention once used
      if (!greeted) {
        greeted = true;
        appendAssistantBubble(
          "Hi! Tell me what kind of work you're looking for — a role, some skills, a location — and I'll check real openings on the board for you."
        );
      }
    });
    closeBtn.addEventListener('click', () => panel.classList.remove('open'));

    function appendUserBubble(text) {
      const div = document.createElement('div');
      div.className = 'wb-msg user';
      div.innerHTML = `<span class="bubble">${escapeHtml(text)}</span>`;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    function appendAssistantBubble(initialText) {
      const div = document.createElement('div');
      div.className = 'wb-msg assistant';
      const bubble = document.createElement('span');
      bubble.className = 'bubble';
      bubble.textContent = initialText || '';
      div.appendChild(bubble);
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
      return bubble;
    }

    function appendTypingIndicator() {
      const div = document.createElement('div');
      div.className = 'wb-msg assistant';
      div.innerHTML = '<span class="wb-typing"><span></span><span></span><span></span></span>';
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
      return div;
    }

    function appendStatus(text) {
      const div = document.createElement('div');
      div.className = 'wb-status';
      div.textContent = text;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
      return div;
    }

    function renderJobs(jobs) {
      if (!jobs || !jobs.length) return;
      const wrap = document.createElement('div');
      wrap.className = 'wb-msg assistant';
      wrap.innerHTML = jobs.map((j) => `
        <div class="wb-job-card">
          <b>${escapeHtml(j.title)}</b><br/>
          <span>${escapeHtml(j.companyName || j.company || '')} — ${escapeHtml(j.location || 'Remote')}</span><br/>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:11px;opacity:0.6">${escapeHtml(j.jobType || '')}</span>
        </div>
      `).join('');
      log.appendChild(wrap);
      log.scrollTop = log.scrollHeight;
    }

    async function sendMessage() {
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      appendUserBubble(text);
      history.push({ role: 'user', content: text });

      sendBtn.disabled = true;
      let statusEl = null;
      const typingEl = appendTypingIndicator();
      let assistantBubble = null;

      try {
        const res = await fetch('/api/ai/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: history }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          typingEl.remove();
          appendAssistantBubble(err.message || 'The assistant is unavailable right now.');
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let lineBreak;
          while ((lineBreak = buffer.indexOf('\n')) >= 0) {
            const line = buffer.slice(0, lineBreak).trim();
            buffer = buffer.slice(lineBreak + 1);
            if (!line) continue;

            let event;
            try { event = JSON.parse(line); } catch (e) { continue; }

            if (event.type === 'text') {
              if (!assistantBubble) {
                typingEl.remove();
                assistantBubble = appendAssistantBubble('');
              }
              assistantBubble.textContent += event.delta;
              log.scrollTop = log.scrollHeight;
            } else if (event.type === 'status') {
              statusEl = appendStatus(event.message);
            } else if (event.type === 'done') {
              if (statusEl) statusEl.remove();
              history = event.history || history;
              renderJobs(event.jobs);
            } else if (event.type === 'error') {
              typingEl.remove();
              if (!assistantBubble) assistantBubble = appendAssistantBubble('');
              assistantBubble.textContent = event.message || 'Something went wrong.';
            }
          }
        }
      } catch (err) {
        typingEl.remove();
        if (!assistantBubble) assistantBubble = appendAssistantBubble('');
        assistantBubble.textContent = 'Could not reach the assistant. Is the server running?';
      } finally {
        sendBtn.disabled = false;
      }
    }

    sendBtn.addEventListener('click', sendMessage);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') sendMessage();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
