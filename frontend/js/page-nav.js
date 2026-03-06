(function () {
  function getPageName(pathname) {
    const parts = (pathname || '').split('/').filter(Boolean);
    return parts.length ? parts[parts.length - 1].toLowerCase() : '';
  }

  function isHomePage() {
    const page = getPageName(window.location.pathname);
    return page === '' || page === 'index.html';
  }

  function createButton(label, className, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function goBackSafely() {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = 'index.html';
    }
  }

  function renderQuickNav() {
    if (isHomePage()) return;
    if (document.querySelector('.quick-nav')) return;

    const wrap = document.createElement('div');
    wrap.className = 'quick-nav';
    if (document.querySelector('.navbar')) {
      wrap.classList.add('quick-nav-below-navbar');
    }

    const backBtn = createButton('Back', 'quick-nav-btn quick-nav-back', goBackSafely);
    const homeBtn = createButton('Home', 'quick-nav-btn quick-nav-home', () => {
      window.location.href = 'index.html';
    });

    wrap.appendChild(backBtn);
    wrap.appendChild(homeBtn);
    document.body.appendChild(wrap);
  }

  document.addEventListener('DOMContentLoaded', renderQuickNav);
})();
