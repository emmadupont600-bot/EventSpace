// ============================================================
// EventSpace — Page détail d'un lieu
// ============================================================

let currentVenue = null;
let currentConv = null;
let chatPoll = null;
let selectedStars = 5;

document.addEventListener('DOMContentLoaded', () => {
  const id = new URLSearchParams(location.search).get('id');
  if (!id) { location.href = 'search.html'; return; }
  currentVenue = Store.getVenue(id);
  if (!currentVenue) {
    document.getElementById('venuePage').innerHTML = `
      <div class="empty-state" style="margin:60px auto;max-width:560px">
        <div style="font-size:3rem;margin-bottom:8px">🏚️</div>
        <h3>Lieu introuvable</h3>
        <p>Ce lieu n'existe plus ou a été supprimé.</p>
        <a class="btn btn-primary" href="search.html" style="margin-top:14px">Retour à la recherche</a>
      </div>`;
    return;
  }

  document.title = 'EventSpace – ' + currentVenue.name;
  renderVenue(currentVenue);
  renderReviews(currentVenue.id);
  updateNavAuth();

  // Booking — limites de date
  const today = new Date().toISOString().split('T')[0];
  const dateInput = document.getElementById('bookDate');
  if (dateInput) dateInput.min = today;

  ['bookStart', 'bookEnd'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', updateTotal);
  });

  // Empêche un annonceur de réserver son propre lieu
  const user = Store.getCurrentUser();
  if (user && user.role === 'annonceur' && Number(user.id) === Number(currentVenue.ownerId)) {
    const form = document.getElementById('bookingForm');
    if (form) {
      form.querySelectorAll('input,select,textarea,button').forEach(el => el.disabled = true);
      const notice = document.querySelector('.booking-notice');
      if (notice) notice.innerHTML = "🔒 Vous êtes le propriétaire de ce lieu. <br>Connectez-vous en compte particulier pour tester la réservation.";
    }
  }
});

function updateNavAuth() {
  const user = Store.getCurrentUser();
  const btn = document.getElementById('navLoginBtn');
  if (!btn) return;
  if (user) {
    btn.textContent = user.firstName + ' · Mon espace';
    btn.href = user.role === 'annonceur' ? 'dashboard-annonceur.html' : 'dashboard-particulier.html';
  }
}

// ---------- RENDER ----------
function renderVenue(v) {
  const gallery = document.getElementById('venueGallery');
  if (gallery) {
    gallery.innerHTML = `<img src="${v.img}" alt="${escapeHtml(v.name)}" class="venue-gallery-main" loading="eager" />`;
  }

  document.getElementById('venueTitle').textContent = v.name;

  const favBtn = document.getElementById('favBtn');
  if (favBtn) {
    const isFav = Store.isFavorite(v.id);
    favBtn.innerHTML = isFav ? '❤️ Favori' : '♡ Favoris';
    favBtn.classList.toggle('active', isFav);
  }

  document.getElementById('venueMeta').innerHTML =
    `<span>📍 ${escapeHtml(v.address)}</span>` +
    `<span>👥 ${v.capacity} personnes max</span>` +
    `<span>⭐ ${v.rating || 'Nouveau'}${v.reviewCount ? ' (' + v.reviewCount + ' avis)' : ''}</span>` +
    `<span class="venue-type-badge">${escapeHtml(v.type)}</span>`;

  document.getElementById('venueDesc').innerHTML = '<p>' + escapeHtml(v.description) + '</p>';

  document.getElementById('venueAmenities').innerHTML =
    '<h3 style="margin-bottom:12px">Équipements inclus</h3>' +
    '<div class="amenities-grid">' +
    (v.amenities || []).map(a => '<div class="amenity-item">✓ ' + escapeHtml(a) + '</div>').join('') +
    '</div>';

  document.getElementById('bookingPrice').innerHTML = '<strong>' + v.price + ' €</strong>/heure';
}

function updateTotal() {
  const start = document.getElementById('bookStart').value;
  const end = document.getElementById('bookEnd').value;
  const totalEl = document.getElementById('bookingTotal');
  if (!start || !end || !currentVenue) { totalEl.innerHTML = ''; return; }
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let hours = ((eh * 60 + em) - (sh * 60 + sm)) / 60;
  if (hours <= 0) hours += 24;
  hours = Math.max(1, hours);
  const subtotal = Math.round(currentVenue.price * hours);
  const commission = Math.round(subtotal * 0.12);
  const total = subtotal + commission;
  totalEl.innerHTML =
    '<div class="total-breakdown">' +
    '<div class="total-row"><span>' + currentVenue.price + ' € × ' + hours.toFixed(1) + ' h</span><span>' + subtotal + ' €</span></div>' +
    '<div class="total-row"><span>Frais de service (12%)</span><span>' + commission + ' €</span></div>' +
    '<div class="total-row total-final"><strong>Total à payer</strong><strong>' + total + ' €</strong></div>' +
    '</div>';
  totalEl.dataset.total = total;
  totalEl.dataset.hours = hours;
}

function toggleFav() {
  const user = Store.getCurrentUser();
  if (!user) {
    if (confirm('Connectez-vous pour ajouter ce lieu à vos favoris.')) location.href = 'login.html';
    return;
  }
  const added = Store.toggleFavorite(currentVenue.id);
  const btn = document.getElementById('favBtn');
  if (btn) {
    btn.innerHTML = added ? '❤️ Favori' : '♡ Favoris';
    btn.classList.toggle('active', added);
  }
}

// ---------- BOOKING ----------
function submitBooking(e) {
  e.preventDefault();
  const user = Store.getCurrentUser();
  if (!user) { location.href = 'login.html?redirect=venue.html?id=' + currentVenue.id; return; }
  if (user.role === 'annonceur') {
    alert('Connectez-vous avec un compte particulier pour réserver.');
    return;
  }

  const date = document.getElementById('bookDate').value;
  const start = document.getElementById('bookStart').value;
  const end = document.getElementById('bookEnd').value;
  const guests = parseInt(document.getElementById('bookGuests').value);
  const eventType = document.getElementById('bookType').value;
  const message = document.getElementById('bookMsg').value.trim();
  const totalEl = document.getElementById('bookingTotal');

  if (!date || !start || !end || !guests) {
    alert('Merci de compléter date, horaires et nombre d\'invités.');
    return;
  }
  if (guests > currentVenue.capacity) {
    alert('Capacité maximale du lieu : ' + currentVenue.capacity + ' personnes.');
    return;
  }
  if (end <= start) {
    alert("L'heure de fin doit être après l'heure de début.");
    return;
  }
  // Refresh total au cas où
  updateTotal();
  const total = parseInt(totalEl.dataset.total) || currentVenue.price;

  // Modal de paiement
  document.getElementById('payTotal').textContent = total + ' €';
  document.getElementById('paymentModal').style.display = 'flex';

  const payForm = document.getElementById('payForm');
  payForm.onsubmit = function (ev) {
    ev.preventDefault();
    const btn = this.querySelector('button[type=submit]');
    btn.textContent = '⏳ Traitement en cours…';
    btn.disabled = true;
    setTimeout(() => {
      const reservation = Store.addReservation({
        venueId: currentVenue.id,
        venueName: currentVenue.name,
        userId: user.id,
        userName: user.firstName + ' ' + user.lastName,
        ownerId: currentVenue.ownerId,
        date, start, end, guests, eventType, message,
        status: 'pending', total
      });
      const conv = Store.getOrCreateConv(user.id, currentVenue.ownerId, currentVenue.id, currentVenue.name);
      Store.addMessage(conv.id, {
        from: 'system',
        text: '📅 Demande de réservation : ' + eventType + ' le ' + date + ' de ' + start + ' à ' + end + ' pour ' + guests + ' pers. — ' + total + ' €'
      });
      setTimeout(() => {
        Store.addMessage(conv.id, {
          from: 'annonceur',
          text: 'Bonjour ' + user.firstName + " ! Merci pour votre demande. Nous l'examinons et vous répondons dans les 24h. 😊"
        });
      }, 800);
      document.getElementById('paymentModal').style.display = 'none';
      document.getElementById('bookingSuccess').style.display = 'flex';
    }, 1500);
  };
}

function closePayment() {
  document.getElementById('paymentModal').style.display = 'none';
  const payForm = document.getElementById('payForm');
  if (payForm) {
    const btn = payForm.querySelector('button[type=submit]');
    if (btn) {
      btn.textContent = '✅ Confirmer la réservation';
      btn.disabled = false;
    }
  }
}

// ---------- CHAT ----------
function openChat() {
  const user = Store.getCurrentUser();
  if (!user) { location.href = 'login.html'; return; }
  if (user.role === 'annonceur' && Number(user.id) === Number(currentVenue.ownerId)) {
    alert('Vous êtes le propriétaire de ce lieu : utilisez votre tableau de bord pour discuter avec vos clients.');
    return;
  }
  currentConv = Store.getOrCreateConv(user.id, currentVenue.ownerId, currentVenue.id, currentVenue.name);
  document.getElementById('chatVenueName').textContent = currentVenue.name;
  document.getElementById('chatWidget').style.display = 'flex';
  renderChatMessages();
  if (chatPoll) clearInterval(chatPoll);
  chatPoll = setInterval(renderChatMessages, 3000);
}

function closeChat() {
  document.getElementById('chatWidget').style.display = 'none';
  if (chatPoll) { clearInterval(chatPoll); chatPoll = null; }
}

function renderChatMessages() {
  if (!currentConv) return;
  const msgs = Store.getMessages(currentConv.id);
  const container = document.getElementById('chatMessages');
  container.innerHTML = msgs.map(m => {
    if (m.from === 'system') return '<div class="chat-system">' + escapeHtml(m.text) + '</div>';
    const mine = m.from === 'particulier';
    const t = new Date(m.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return '<div class="chat-msg ' + (mine ? 'mine' : 'theirs') + '"><div class="chat-bubble">' + escapeHtml(m.text) + '</div><div class="chat-time">' + t + '</div></div>';
  }).join('');
  container.scrollTop = container.scrollHeight;
}

function sendMessage(e) {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text || !currentConv) return;
  const user = Store.getCurrentUser();
  Store.addMessage(currentConv.id, { from: 'particulier', fromId: user.id, text });
  input.value = '';
  renderChatMessages();
  const replies = [
    'Merci pour votre message ! Nous revenons vers vous rapidement.',
    'Parfait, nous avons bien noté votre demande.',
    'Super, on vérifie ça et on vous répond très vite !',
    "Bonjour ! N'hésitez pas à nous poser toutes vos questions."
  ];
  setTimeout(() => {
    Store.addMessage(currentConv.id, { from: 'annonceur', text: replies[Math.floor(Math.random() * replies.length)] });
    renderChatMessages();
  }, 1200 + Math.random() * 600);
}

// ---------- REVIEWS ----------
function renderReviews(venueId) {
  const reviews = Store.getReviews(venueId);
  const container = document.getElementById('venueReviews');
  let html = '';
  if (!reviews.length) {
    html = '<p style="color:#888">Pas encore d\'avis pour ce lieu.</p>';
  } else {
    html = reviews.slice().reverse().map(r => {
      const initial = (r.author || '?').trim().charAt(0).toUpperCase() || '?';
      const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      return `
        <div class="review-item">
          <div class="review-header">
            <div class="review-avatar">${initial}</div>
            <div>
              <strong>${escapeHtml(r.author)}</strong>
              <div class="review-stars">${stars}</div>
            </div>
            <span class="review-date">${escapeHtml(r.date)}</span>
          </div>
          <p class="review-text">${escapeHtml(r.text)}</p>
        </div>`;
    }).join('');
  }

  const user = Store.getCurrentUser();
  const userResas = user ? Store.getReservationsByUser(user.id) : [];
  const hasResa = userResas.some(r => String(r.venueId) === String(venueId) && r.status === 'confirmed');
  const alreadyReviewed = user ? Store.getReviews(venueId).some(r => String(r.userId) === String(user.id)) : false;

  if (hasResa && !alreadyReviewed) {
    html += `
      <div class="review-form-wrap">
        <h4>Laisser un avis</h4>
        <form onsubmit="submitReview(event)">
          <div class="star-picker" id="starPicker">
            ${[1, 2, 3, 4, 5].map(i =>
              `<button type="button" class="star-pick active" data-val="${i}" onclick="setStars(${i})">★</button>`
            ).join('')}
          </div>
          <textarea id="reviewText" rows="3" placeholder="Partagez votre expérience…" required></textarea>
          <button type="submit" class="btn btn-primary" style="margin-top:10px">Publier l'avis</button>
        </form>
      </div>`;
  } else if (hasResa && alreadyReviewed) {
    html += `<p class="legal-note" style="text-align:left;margin-top:18px">✓ Vous avez déjà publié un avis pour ce lieu.</p>`;
  }

  container.innerHTML = html;
}

function setStars(n) {
  selectedStars = n;
  document.querySelectorAll('.star-pick').forEach((btn, i) => btn.classList.toggle('active', i < n));
}

function submitReview(e) {
  e.preventDefault();
  const user = Store.getCurrentUser();
  if (!user) return;
  const text = document.getElementById('reviewText').value.trim();
  if (!text) return;
  Store.addReview({
    venueId: currentVenue.id,
    userId: user.id,
    author: user.firstName + ' ' + (user.lastName ? user.lastName.charAt(0) + '.' : ''),
    rating: selectedStars,
    text
  });
  // Refresh affichage
  currentVenue = Store.getVenue(currentVenue.id);
  renderVenue(currentVenue);
  renderReviews(currentVenue.id);
}

// ---------- UTIL ----------
function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
