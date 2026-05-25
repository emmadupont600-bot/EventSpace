// ============================================================
// EventSpace — Authentification (login + register)
// ============================================================

let currentTab = 'particulier';

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  const urlRole = params.get('role');
  if (urlRole === 'annonceur') {
    if (typeof switchTab === 'function') switchTab('annonceur');
    if (typeof switchRegTab === 'function') switchRegTab('annonceur');
  }

  // Si déjà connecté → redirige
  const u = Store.getCurrentUser();
  if (u && (location.pathname.endsWith('login.html') || location.pathname.endsWith('register.html'))) {
    location.href = u.role === 'annonceur' ? 'dashboard-annonceur.html' : 'dashboard-particulier.html';
  }
});

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  const hint = document.getElementById('demoHint');
  if (!hint) return;
  if (tab === 'particulier') {
    hint.innerHTML = '👤 Particulier — Email : <code>user@demo.fr</code> · Mot de passe : <code>demo1234</code>';
  } else {
    hint.innerHTML = '🏢 Annonceur — Email : <code>annonceur@demo.fr</code> · Mot de passe : <code>demo5678</code>';
  }
}

function switchRegTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
  const annFields = document.getElementById('annonceurFields');
  if (annFields) annFields.style.display = tab === 'annonceur' ? 'block' : 'none';
}

// ---------- LOGIN ----------
function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim().toLowerCase();
  const pass = document.getElementById('loginPass').value;
  const remember = document.getElementById('rememberMe').checked;
  const errEl = document.getElementById('loginError');

  if (!email || !pass) {
    errEl.textContent = 'Veuillez remplir l\'email et le mot de passe.';
    return;
  }

  const user = Store.getUsers().find(u =>
    u.email.toLowerCase() === email &&
    u.password === pass &&
    u.role === currentTab
  );

  if (!user) {
    errEl.textContent = `Identifiants incorrects pour un compte ${currentTab === 'annonceur' ? 'annonceur' : 'particulier'}.`;
    return;
  }
  errEl.textContent = '';
  Store.setCurrentUser(user, remember);
  location.href = user.role === 'annonceur' ? 'dashboard-annonceur.html' : 'dashboard-particulier.html';
}

// ---------- REGISTER ----------
function handleRegister(e) {
  e.preventDefault();
  const errEl = document.getElementById('registerError');

  const firstName = document.getElementById('regFirstName').value.trim();
  const lastName  = document.getElementById('regLastName').value.trim();
  const email     = document.getElementById('regEmail').value.trim().toLowerCase();
  const phone     = (document.getElementById('regPhone')?.value || '').trim();
  const pass      = document.getElementById('regPass').value;
  const cgu       = document.getElementById('regCGU')?.checked;
  const role      = currentTab;

  if (!firstName || !lastName) { errEl.textContent = 'Merci de renseigner votre prénom et votre nom.'; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { errEl.textContent = 'Email invalide.'; return; }
  if (pass.length < 8) { errEl.textContent = 'Mot de passe trop court (8 caractères minimum).'; return; }
  if (!cgu) { errEl.textContent = 'Merci d\'accepter les CGU pour continuer.'; return; }

  if (Store.findUserByEmail(email)) {
    errEl.textContent = 'Cet email est déjà associé à un compte.';
    return;
  }

  const newUser = {
    id: Date.now(),
    role, email, password: pass,
    firstName, lastName, phone,
    createdAt: new Date().toISOString().slice(0, 10)
  };

  if (role === 'annonceur') {
    newUser.venueName = document.getElementById('regVenueName')?.value.trim() || '';
    newUser.address   = document.getElementById('regAddress')?.value.trim() || '';
    newUser.siret     = document.getElementById('regSiret')?.value.trim() || '';
    newUser.venueType = document.getElementById('regVenueType')?.value || '';
  }

  const users = Store.getUsers();
  users.push(newUser);
  Store.saveUsers(users);
  Store.setCurrentUser(newUser, true);

  errEl.textContent = '';
  location.href = role === 'annonceur' ? 'dashboard-annonceur.html' : 'dashboard-particulier.html';
}

function togglePass(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.type = el.type === 'password' ? 'text' : 'password';
}

function logout() {
  Store.logout();
  location.href = 'index.html';
}
