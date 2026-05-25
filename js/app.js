// ============================================================
// EventSpace — Index / page d'accueil
// Logique partagée : navbar, recherche hero, catégories,
// "lieux à la une" filtrables, témoignages, newsletter.
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initFeatured();
  initRevealAnimations();
  initCounters();
});

// ---------- NAVBAR ----------
function initNav() {
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
    });
  }
  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');
  if (burger && navLinks) {
    burger.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (!burger.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      }
    });
  }
  updateNavAuth();
}

function updateNavAuth() {
  const session = Store.getCurrentUser();
  const loginBtn = document.querySelector('[data-auth-login]') || document.getElementById('navLoginBtn');
  const regBtn   = document.querySelector('[data-auth-register]') || document.getElementById('navRegisterBtn');
  if (session && loginBtn) {
    loginBtn.textContent = 'Mon espace';
    loginBtn.href = session.role === 'annonceur' ? 'dashboard-annonceur.html' : 'dashboard-particulier.html';
    loginBtn.classList.remove('btn-ghost');
    loginBtn.classList.add('btn-outline');
    if (regBtn) regBtn.style.display = 'none';
  }
}

// ---------- FEATURED VENUES ----------
function initFeatured() {
  if (!document.getElementById('featuredVenues')) return;
  renderFeatured('');
}

function renderFeatured(typeFilter) {
  const container = document.getElementById('featuredVenues');
  if (!container) return;
  const venues = Store.getVenues()
    .filter(v => v.published)
    .filter(v => !typeFilter || v.type.toLowerCase().includes(typeFilter.toLowerCase()))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 6);

  if (!venues.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div style="font-size:2.4rem;margin-bottom:8px">🔍</div>
        <h3>Aucun lieu pour ce filtre</h3>
        <p>Essayez une autre catégorie ou parcourez tous les lieux.</p>
      </div>`;
    return;
  }

  container.innerHTML = venues.map(venueCardHtml).join('');
}

function venueCardHtml(v) {
  return `
    <article class="venue-card" onclick="location.href='venue.html?id=${v.id}'" tabindex="0"
             onkeydown="if(event.key==='Enter')location.href='venue.html?id=${v.id}'">
      <img class="venue-card-img" src="${v.img}" alt="${escapeHtml(v.name)}" loading="lazy" />
      <div class="venue-card-body">
        <div class="venue-card-type">${escapeHtml(v.type)}</div>
        <h3>${escapeHtml(v.name)}</h3>
        <div class="venue-card-meta">
          <span>📍 ${escapeHtml(v.city)}</span>
          <span>👥 ${v.capacity} pers.</span>
        </div>
        <div class="venue-card-meta-row">
          <span class="venue-card-price">${v.price} €/h</span>
          <span class="venue-card-rating">⭐ ${v.rating || 'Nouveau'} ${v.reviewCount ? '(' + v.reviewCount + ')' : ''}</span>
        </div>
      </div>
    </article>`;
}

function filterVenues(btn, type) {
  document.querySelectorAll('.vf-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderFeatured(type);
}

// ---------- HERO SEARCH ----------
function heroSearch() {
  const cityEl = document.getElementById('heroCity');
  const typeEl = document.getElementById('heroType');
  const params = new URLSearchParams();
  if (cityEl && cityEl.value.trim()) params.set('city', cityEl.value.trim());
  if (typeEl && typeEl.value) params.set('event', typeEl.value);
  location.href = 'search.html' + (params.toString() ? '?' + params.toString() : '');
}
function setHeroTag(type) {
  const typeEl = document.getElementById('heroType');
  if (typeEl) typeEl.value = type;
  heroSearch();
}

// ---------- HOW IT WORKS TABS ----------
function hiwSwitch(btn, id) {
  document.querySelectorAll('.hiw-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.hiw-panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  const panel = document.getElementById('hiw-' + id);
  if (panel) panel.classList.add('active');
}

// ---------- NEWSLETTER ----------
function handleNewsletter(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button');
  const email = form.querySelector('input[type=email]').value;
  if (!email) return;
  // Persist newsletter subscription
  const list = JSON.parse(localStorage.getItem('es_newsletter') || '[]');
  if (!list.includes(email)) list.push(email);
  localStorage.setItem('es_newsletter', JSON.stringify(list));
  btn.textContent = '✓ Inscrit !';
  btn.style.background = '#16a34a';
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = "S'abonner";
    btn.style.background = '';
    btn.disabled = false;
    form.reset();
  }, 3000);
}

// ---------- ANIMATIONS ----------
function initRevealAnimations() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

function initCounters() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.counter').forEach(el => {
      el.textContent = (parseInt(el.dataset.target) || 0).toLocaleString('fr-FR') + (el.dataset.suffix || '');
    });
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = parseInt(el.dataset.target) || 0;
      const suffix = el.dataset.suffix || '';
      const dur = 1600;
      let start = 0;
      const step = ts => {
        if (!start) start = ts;
        const p = Math.min((ts - start) / dur, 1);
        el.textContent = Math.floor(p * target).toLocaleString('fr-FR') + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.counter').forEach(el => io.observe(el));
}

// ---------- UTIL ----------
function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Expose pour appels inline
window.heroSearch = heroSearch;
window.setHeroTag = setHeroTag;
window.hiwSwitch = hiwSwitch;
window.filterVenues = filterVenues;
window.handleNewsletter = handleNewsletter;
window.escapeHtml = escapeHtml;
window.renderFeatured = renderFeatured;
window.updateNavAuth = updateNavAuth;
