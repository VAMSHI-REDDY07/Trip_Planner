(function () {
  function getAuthUser() {
    try {
      const raw = localStorage.getItem('av_auth');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.user ? parsed.user : null;
    } catch (_) {
      return null;
    }
  }

  function updateNav() {
    const user = getAuthUser();

    const navUserInfo = document.getElementById('navUserInfo');
    const loginBtn = document.getElementById('navLoginBtn');
    const signupBtn = document.getElementById('navSignupBtn');
    const dashboardBtn = document.getElementById('navDashboardBtn');
    const logoutBtn = document.getElementById('navLogoutBtn');

    if (!navUserInfo || !loginBtn || !signupBtn || !logoutBtn) return;

    const isAuthed = !!user;

    if (isAuthed) {
      const name = user.name || user.email || 'Traveler';
      navUserInfo.style.display = 'inline';
      navUserInfo.textContent = name;

      loginBtn.style.display = 'none';
      signupBtn.style.display = 'none';
      if (dashboardBtn) dashboardBtn.style.display = 'inline-block';
      logoutBtn.style.display = 'inline-block';
    } else {
      navUserInfo.style.display = 'none';
      navUserInfo.textContent = '';

      loginBtn.style.display = 'inline-block';
      signupBtn.style.display = 'inline-block';
      if (dashboardBtn) dashboardBtn.style.display = 'none';
      logoutBtn.style.display = 'none';
    }
  }

  function logout() {
    localStorage.removeItem('av_auth');
    localStorage.removeItem('av_user');
    localStorage.removeItem('av_authenticated');
    window.location.href = 'login.html';
  }

  window.logout = logout;
  document.addEventListener('DOMContentLoaded', updateNav);
})();
