// ============================================================
// EventSpace — Dashboard Particulier
// ============================================================

let currentConvId = null;
let chatPollInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  // Burger menu
  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');
  if (burger && navLinks) {
    burger.addEventListener('click', () => navLinks.classList.toggle('open'));
  }

  const session = Store.getCurrentUser();
  if (!session || session.role !== 'particulier') { location.href = 'login.html'; return; }

  document.getElementById('navUserName').textContent = session.firstName;
  const avatar = document.getElementById('dashAvatar');
  avatar.textContent = (session.firstName?.[0] || '') + (session.lastName?.[0] || '');

  // Pré-remplit profil
  document.getElementById('profileFirst').value = session.firstName || '';
  document.getElementById('profileLast').value = session.lastName || '';
  document.getElementById('profileEmail').value = session.email || '';
  document.getElementById('profilePhone').value = session.phone || '';

  renderReservations();
  renderFavoris();
  renderConversations();

  // Sidebar
  document.querySelectorAll('.dash-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const section = link.dataset.section;
      document.querySelectorAll('.dash-link').forEach(l => l.classList.remove('active'));
      document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('active'));
      link.classList.add('active');
      const target = document.getElementById(section);
      if (target) target.classList.add('active');
      // Refresh la section selon besoin
      if (section === 'reservations') renderReservations();
      if (section === 'favoris') renderFavoris();
      if (section === 'messages') renderConversations();
    });
  });

  // Hash routing : ouvrir directement la section ciblée
  if (location.hash) {
    const target = document.querySelector(`.dash-link[data-section="${location.hash.slice(1)}"]`);
    if (target) target.click();
  }
});

// ---------- RESERVATIONS ----------
function renderReservations() {
  const session = Store.getCurrentUser();
  const el = document.getElementById('reservationsList');
  const reservations = Store.getReservationsByUser(session.id)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!reservations.length) {
    el.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📅</div>
        <h3>Aucune réservation</h3>
        <p>Trouvez votre premier lieu et réservez en quelques clics.</p>
        <a href="search.html" class="btn btn-primary" style="margin-top:14px">Découvrir des lieux</a>
      </div>`;
    return;
  }

  el.innerHTML = reservations.map(r => {
    const v = Store.getVenue(r.venueId);
    const venueName = r.venueName || (v ? v.name : 'Lieu');
    const venueImg = v ? v.img : '';
    return `
      <article class="reservation-item">
        ${venueImg ? `<img class="res-thumb" src="${venueImg}" alt="${escapeHtml(venueName)}" loading="lazy"/>` : ''}
        <div class="res-info">
          <div class="res-info-top">
            <h4>${escapeHtml(venueName)}</h4>
            <span class="res-status res-${r.status}">${statusLabel(r.status)}</span>
          </div>
          <p class="res-meta">📅 ${escapeHtml(r.date)} · ${escapeHtml(r.start)}–${escapeHtml(r.end)} · 👥 ${r.guests} invités · ${escapeHtml(r.eventType || '')}</p>
          <p class="res-total">💶 Total : <strong>${r.total} €</strong></p>
        </div>
        <div class="res-actions">
          ${v ? `<a class="btn btn-outline btn-sm" href="venue.html?id=${v.id}">Voir le lieu</a>` : ''}
          ${r.status === 'pending' || r.status === 'confirmed'
            ? `<button class="btn btn-ghost btn-sm" onclick="cancelRes(${r.id})">Annuler</button>` : ''}
        </div>
      </article>`;
  }).join('');
}

function statusLabel(s) {
  return ({ pending: 'En attente', confirmed: 'Confirmée', cancelled: 'Annulée', completed: 'Terminée' })[s] || s;
}

function cancelRes(id) {
  if (!confirm('Annuler cette réservation ? Cette action est définitive.')) return;
  Store.updateReservation(id, { status: 'cancelled' });
  renderReservations();
}

// ---------- FAVORIS ----------
function renderFavoris() {
  const favs = Store.getFavorites();
  const el = document.getElementById('favorisList');
  const venues = Store.getVenues().filter(v => favs.includes(Number(v.id)));

  if (!venues.length) {
    el.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">❤️</div>
        <h3>Aucun favori</h3>
        <p>Ajoutez vos lieux préférés pour les retrouver rapidement.</p>
        <a href="search.html" class="btn btn-primary" style="margin-top:14px">Explorer les lieux</a>
      </div>`;
    return;
  }

  el.innerHTML = venues.map(v => `
    <article class="venue-card" onclick="location.href='venue.html?id=${v.id}'">
      <div class="venue-card-img-wrap">
        <img class="venue-card-img" src="${v.img}" alt="${escapeHtml(v.name)}" loading="lazy" />
        <button class="venue-fav-btn active"
                onclick="event.stopPropagation();removeFav(${v.id})"
                aria-label="Retirer des favoris" title="Retirer">♥</button>
      </div>
      <div class="venue-card-body">
        <div class="venue-card-type">${escapeHtml(v.type)}</div>
        <h3>${escapeHtml(v.name)}</h3>
        <div class="venue-card-meta"><span>📍 ${escapeHtml(v.city)}</span><span>👥 ${v.capacity} pers.</span></div>
        <div class="venue-card-meta-row">
          <span class="venue-card-price">${v.price} €/h</span>
          <span class="venue-card-rating">⭐ ${v.rating || 'Nouveau'}</span>
        </div>
      </div>
    </article>`).join('');
}

function removeFav(venueId) {
  Store.toggleFavorite(venueId);
  renderFavoris();
}

// ---------- MESSAGES (conversations) ----------
function renderConversations() {
  const session = Store.getCurrentUser();
  const el = document.getElementById('messagesList');
  const convs = Store.getConversations(session.id);

  if (!convs.length) {
    el.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">💬</div>
        <h3>Aucune conversation</h3>
        <p>Vos échanges avec les annonceurs apparaîtront ici.</p>
      </div>`;
    return;
  }

  el.innerHTML = `
    <div class="conv-layout">
      <div class="conv-list" id="convList">
        ${convs.map(c => `
          <div class="conv-item ${currentConvId === c.id ? 'active' : ''}" data-conv="${c.id}" onclick="openConv(${c.id})">
            <div class="conv-avatar">${escapeHtml((c.venueName || '?').charAt(0))}</div>
            <div class="conv-info">
              <div class="conv-top">
                <strong>${escapeHtml(c.venueName)}</strong>
                <span class="conv-time">${formatRelTime(c.lastTs)}</span>
              </div>
              <p class="conv-preview">${escapeHtml(c.lastMsg || 'Conversation démarrée')}</p>
            </div>
            ${c.unread ? '<span class="conv-unread"></span>' : ''}
          </div>`).join('')}
      </div>
      <div class="conv-thread" id="convThread">
        <div class="empty-state" style="padding:30px 16px">
          <div class="empty-icon">📨</div>
          <p>Sélectionnez une conversation</p>
        </div>
      </div>
    </div>`;

  if (currentConvId) openConv(currentConvId);
  else if (convs.length) openConv(convs[0].id);
}

function openConv(convId) {
  currentConvId = convId;
  Store.markConvRead(convId);
  document.querySelectorAll('.conv-item').forEach(el =>
    el.classList.toggle('active', String(el.dataset.conv) === String(convId)));
  renderThread();
  if (chatPollInterval) clearInterval(chatPollInterval);
  chatPollInterval = setInterval(renderThread, 4000);
}

function renderThread() {
  const thread = document.getElementById('convThread');
  if (!thread || !currentConvId) return;
  const conv = Store.getConversation(currentConvId);
  if (!conv) return;
  const msgs = Store.getMessages(currentConvId);
  thread.innerHTML = `
    <div class="thread-header">
      <strong>${escapeHtml(conv.venueName || 'Conversation')}</strong>
      <a class="btn btn-outline btn-sm" href="venue.html?id=${conv.venueId}">Voir le lieu</a>
    </div>
    <div class="thread-msgs" id="threadMsgs">
      ${msgs.map(m => {
        if (m.from === 'system') return '<div class="chat-system">' + escapeHtml(m.text) + '</div>';
        const mine = m.from === 'particulier';
        const t = new Date(m.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        return `<div class="chat-msg ${mine ? 'mine' : 'theirs'}">
          <div class="chat-bubble">${escapeHtml(m.text)}</div>
          <div class="chat-time">${t}</div>
        </div>`;
      }).join('') || '<p class="legal-note">Aucun message pour le moment.</p>'}
    </div>
    <form class="thread-form" onsubmit="sendThreadMsg(event)">
      <input type="text" id="threadInput" placeholder="Votre message…" autocomplete="off" required />
      <button type="submit" class="btn btn-primary">Envoyer</button>
    </form>`;
  const msgsContainer = document.getElementById('threadMsgs');
  if (msgsContainer) msgsContainer.scrollTop = msgsContainer.scrollHeight;
}

function sendThreadMsg(e) {
  e.preventDefault();
  const input = document.getElementById('threadInput');
  const text = input.value.trim();
  if (!text || !currentConvId) return;
  const user = Store.getCurrentUser();
  Store.addMessage(currentConvId, { from: 'particulier', fromId: user.id, text });
  input.value = '';
  renderThread();
  setTimeout(() => {
    const replies = [
      'Bien noté, merci !',
      'Parfait, on s\'occupe de cela.',
      'On revient vers vous très vite.'
    ];
    Store.addMessage(currentConvId, { from: 'annonceur', text: replies[Math.floor(Math.random() * replies.length)] });
    renderThread();
    renderConversations();
  }, 1200);
}

function formatRelTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 60000;
  if (diff < 1) return "À l'instant";
  if (diff < 60) return Math.floor(diff) + ' min';
  if (diff < 60 * 24) return Math.floor(diff / 60) + ' h';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

// ---------- PROFIL ----------
function saveProfile(e) {
  e.preventDefault();
  const firstName = document.getElementById('profileFirst').value.trim();
  const lastName  = document.getElementById('profileLast').value.trim();
  const email     = document.getElementById('profileEmail').value.trim().toLowerCase();
  const phone     = document.getElementById('profilePhone').value.trim();

  if (!firstName || !lastName || !email) {
    alert('Merci de renseigner prénom, nom et email.');
    return;
  }
  const cur = Store.getCurrentUser();
  // Vérifie unicité email
  const conflict = Store.findUserByEmail(email);
  if (conflict && conflict.id !== cur.id) {
    alert('Un autre compte utilise déjà cet email.');
    return;
  }
  Store.updateCurrentUser({ firstName, lastName, email, phone });
  document.getElementById('navUserName').textContent = firstName;
  showToast('✓ Profil mis à jour');
}

function changePassword(e) {
  e.preventDefault();
  const cur = document.getElementById('curPass').value;
  const np = document.getElementById('newPass').value;
  const cp = document.getElementById('confirmPass').value;
  const msg = document.getElementById('passMsg');

  const session = Store.getCurrentUser();
  const userInDb = Store.getUsers().find(u => u.id === session.id);
  if (!userInDb || userInDb.password !== cur) {
    msg.textContent = '❌ Mot de passe actuel incorrect.';
    msg.style.color = '#e53e3e';
    return;
  }
  if (np.length < 8) {
    msg.textContent = '❌ Nouveau mot de passe trop court (8 caractères min.).';
    msg.style.color = '#e53e3e';
    return;
  }
  if (np !== cp) {
    msg.textContent = '❌ Les mots de passe ne correspondent pas.';
    msg.style.color = '#e53e3e';
    return;
  }
  // Mise à jour
  const users = Store.getUsers();
  const idx = users.findIndex(u => u.id === session.id);
  if (idx >= 0) {
    users[idx].password = np;
    Store.saveUsers(users);
  }
  msg.textContent = '✓ Mot de passe mis à jour.';
  msg.style.color = '#16a34a';
  e.target.reset();
}

// ---------- RGPD ----------
function exportData() {
  const session = Store.getCurrentUser();
  const data = {
    user: session,
    reservations: Store.getReservationsByUser(session.id),
    favorites: Store.getFavorites().map(id => Store.getVenue(id)).filter(Boolean),
    conversations: Store.getConversations(session.id),
    exportedAt: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'mes-donnees-eventspace-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  showToast('📥 Données exportées');
}

function requestDeletion() {
  if (!confirm('Demander la suppression définitive de votre compte ? Cette action est irréversible.')) return;
  const session = Store.getCurrentUser();
  if (!session) return;
  // Soft delete : retire de la liste users + nettoie favoris
  const users = Store.getUsers().filter(u => u.id !== session.id);
  Store.saveUsers(users);
  localStorage.removeItem(Store.KEYS.FAV_PREFIX + session.id);
  Store.logout();
  alert('Votre compte a été supprimé. Au revoir !');
  location.href = 'index.html';
}

// ---------- TOAST ----------
function showToast(message) {
  let toast = document.getElementById('esToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'esToast';
    toast.className = 'es-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('visible'), 2500);
}

// ---------- UTILS ----------
function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function logout() {
  Store.logout();
  location.href = 'index.html';
}
