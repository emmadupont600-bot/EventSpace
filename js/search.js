// ============================================================
// EventSpace — Page de recherche
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  const cityEl = document.getElementById('fCity');
  const typeEl = document.getElementById('fType');

  if (params.get('city') && cityEl) cityEl.value = params.get('city');
  if (params.get('type') && typeEl) typeEl.value = params.get('type');

  const slider = document.getElementById('fBudget');
  const sliderVal = document.getElementById('fBudgetVal');
  if (slider && sliderVal) {
    slider.addEventListener('input', () => { sliderVal.textContent = slider.value + ' €/h'; });
  }

  const filtersToggle = document.getElementById('filtersToggle');
  const filtersPanel = document.getElementById('filtersPanel');
  const filtersClose = document.getElementById('filtersClose');
  if (filtersToggle && filtersPanel) {
    filtersToggle.addEventListener('click', () => filtersPanel.classList.add('open'));
  }
  if (filtersClose && filtersPanel) {
    filtersClose.addEventListener('click', () => filtersPanel.classList.remove('open'));
  }

  // Burger mobile menu
  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');
  if (burger && navLinks) {
    burger.addEventListener('click', () => navLinks.classList.toggle('open'));
  }

  // Live filter on input
  ['fCity', 'fType', 'fCap', 'fRating'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', applyFilters);
    if (el && el.tagName === 'INPUT') el.addEventListener('input', debounce(applyFilters, 250));
  });
  if (slider) slider.addEventListener('change', applyFilters);

  updateNavAuth();
  applyFilters();
});

function updateNavAuth() {
  const user = Store.getCurrentUser();
  const loginBtn = document.getElementById('navLoginBtn');
  const regBtn   = document.getElementById('navRegisterBtn');
  if (user && loginBtn) {
    loginBtn.textContent = user.firstName + ' · Mon espace';
    loginBtn.href = user.role === 'annonceur' ? 'dashboard-annonceur.html' : 'dashboard-particulier.html';
    if (regBtn) regBtn.style.display = 'none';
  }
}

function applyFilters() {
  const city = (document.getElementById('fCity')?.value || '').trim().toLowerCase();
  const type = (document.getElementById('fType')?.value || '').toLowerCase();
  const cap = parseInt(document.getElementById('fCap')?.value) || 0;
  const budget = parseInt(document.getElementById('fBudget')?.value) || 9999;
  const rating = parseFloat(document.getElementById('fRating')?.value) || 0;
  const sort = document.getElementById('sortBy')?.value || 'rating';

  let venues = Store.getVenues().filter(v => v.published);

  if (city) {
    venues = venues.filter(v =>
      v.city.toLowerCase().includes(city) || v.address.toLowerCase().includes(city)
    );
  }
  if (type) {
    venues = venues.filter(v =>
      v.type.toLowerCase().includes(type) || v.description.toLowerCase().includes(type)
    );
  }
  if (cap) venues = venues.filter(v => v.capacity >= cap);
  venues = venues.filter(v => v.price <= budget);
  if (rating) venues = venues.filter(v => v.rating >= rating);

  if (sort === 'price_asc') venues.sort((a, b) => a.price - b.price);
  else if (sort === 'price_desc') venues.sort((a, b) => b.price - a.price);
  else if (sort === 'capacity') venues.sort((a, b) => b.capacity - a.capacity);
  else venues.sort((a, b) => b.rating - a.rating);

  renderResults(venues);
}

function resetFilters() {
  ['fCity', 'fCap'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const t = document.getElementById('fType'); if (t) t.value = '';
  const b = document.getElementById('fBudget');
  const bv = document.getElementById('fBudgetVal');
  if (b) b.value = '1000';
  if (bv) bv.textContent = '1000 €/h';
  const r = document.getElementById('fRating'); if (r) r.value = '0';
  applyFilters();
}

function renderResults(venues) {
  const container = document.getElementById('searchResults');
  const count = document.getElementById('resultCount');
  if (count) count.textContent = '· ' + venues.length + ' lieu' + (venues.length > 1 ? 'x' : '');
  if (!venues.length) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div style="font-size:3rem;margin-bottom:12px">🔍</div>
        <h3>Aucun lieu trouvé</h3>
        <p>Essayez d'élargir vos filtres ou de modifier la ville.</p>
        <button class="btn btn-outline" style="margin-top:14px" onclick="resetFilters()">Réinitialiser les filtres</button>
      </div>`;
    return;
  }
  container.innerHTML = venues.map(v => `
    <article class="venue-card" onclick="location.href='venue.html?id=${v.id}'" tabindex="0"
             onkeydown="if(event.key==='Enter')location.href='venue.html?id=${v.id}'">
      <div class="venue-card-img-wrap">
        <img class="venue-card-img" src="${v.img}" alt="${escapeHtml(v.name)}" loading="lazy" />
        <button class="venue-fav-btn ${Store.isFavorite(v.id) ? 'active' : ''}"
                onclick="event.stopPropagation();toggleFavCard(this,${v.id})"
                aria-label="Ajouter aux favoris" title="Ajouter aux favoris">♥</button>
      </div>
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
    </article>
  `).join('');
}

function toggleFavCard(btn, venueId) {
  const user = Store.getCurrentUser();
  if (!user) {
    if (confirm('Connectez-vous pour ajouter ce lieu à vos favoris.')) location.href = 'login.html';
    return;
  }
  const added = Store.toggleFavorite(venueId);
  btn.classList.toggle('active', added);
}

// ---------- UTILS ----------
function debounce(fn, wait) {
  let t; return function (...args) {
    clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), wait);
  };
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
