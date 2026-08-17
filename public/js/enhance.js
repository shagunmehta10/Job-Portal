// public/js/enhance.js
// Small, dependency-free helpers that back the effects in enhance.css.
// Call the piece you need from each page's own script — nothing here runs
// automatically except the password-toggle wiring, which is safe everywhere.

(function () {
  const EYE_OPEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_CLOSED = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l18 18M10.6 10.6a3 3 0 004.24 4.24M9.9 5.1A11 11 0 0112 5c7 0 11 7 11 7a13.5 13.5 0 01-3.2 3.9M6.6 6.6A13.4 13.4 0 001 12s4 7 11 7c1.3 0 2.5-.2 3.6-.6"/></svg>';

  // Wrap every password input in .enh-password-wrap and add a show/hide toggle.
  function wirePasswordToggles() {
    document.querySelectorAll('input[type="password"]').forEach((input) => {
      if (input.dataset.enhWired) return;
      input.dataset.enhWired = '1';

      const wrap = document.createElement('div');
      wrap.className = 'enh-password-wrap';
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'enh-eye-toggle';
      btn.innerHTML = EYE_CLOSED;
      btn.setAttribute('aria-label', 'Show password');
      wrap.appendChild(btn);

      btn.addEventListener('click', () => {
        const showing = input.type === 'text';
        input.type = showing ? 'password' : 'text';
        btn.innerHTML = showing ? EYE_CLOSED : EYE_OPEN;
        btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      });
    });
  }

  // Positions a .enh-tab-indicator under whichever tab button has `activeClass`.
  // Call this once on load and again on every tab click.
  function positionTabIndicator(tabsContainer, activeSelector, indicatorEl) {
    const active = tabsContainer.querySelector(activeSelector);
    if (!active || !indicatorEl) return;
    indicatorEl.style.left = active.offsetLeft + 'px';
    indicatorEl.style.width = active.offsetWidth + 'px';
  }

  // Animates a number from 0 to `target` over `duration` ms, writing to el.textContent.
  function countUp(el, target, duration) {
    duration = duration || 800;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  window.WorkBoardEnhance = { wirePasswordToggles, positionTabIndicator, countUp };

  document.addEventListener('DOMContentLoaded', wirePasswordToggles);
})();
