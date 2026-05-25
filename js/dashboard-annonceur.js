// ============================================================
// EventSpace — Dashboard Annonceur
// ============================================================

let editingVenueId = null;
let currentCalYear, currentCalMonth;
let currentAnnConvId = null;
let annChatPoll = null;

document.addEventListener('DOMContentLoaded', () => {
  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');
  if (burger && navLinks) burger.addEventListener('click', () => navLinks.classList.toggle('open'));

  const session = Store.getCurrentUser();
  if (!session || session.role !== 'annonceur') { location.href = 'login.html'; return; }

  document.getElementById('navUserName').textContent = session.firstName;
  const avatar = document.getElementById('dashAvatar');
  avatar.textContent = (session.firstName?.[0] || '') + (session.lastName?.[0] || '');

  // Pré-remplit profil annonceur
  const fields = {
    annFirst: 'firstName', annLast: 'lastName', annEmail: 'email',
    annPhone: 'phone', annSiret: 'siret', annIban: 'iban'
  };
  Object.entries(fields).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el && session[key]) el.value = session[key];
  });

  loadOverview();
  renderAnnVenues();
  renderDemandes();
  renderAvis();
  renderAnnConversations();
  loadFinances();
  initCalendar();

  // Sidebar nav
  document.querySelectorAll('.dash-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const section = link.dataset.section;
      document.querySelectorAll('.dash-link').forEach(l => l.classList.remove('active'));
      document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('active'));
      link.classList.add('active');
      const target = document.getElementById(section);
      if (target) target.classList.add('active');
      // Refresh selon section
      if (section === 'overview') loadOverview();
      if (section === 'mes-lieux') renderAnnVenues();
      if (section === 'demandes') renderDemandes();
      if (section === 'avis') renderAvis();
      if (section === 'finances') loadFinances();
      if (section === 'calendrier') renderCalendar();
      if (section === 'messages') renderAnnConversations();
    });
  });

  if (location.hash) {
    const target = document.querySelector(`.dash-link[data-section="${location.hash.slice(1)}"]`);
    if (target) target.click();
  }

  // Close modal on overlay
  const modal = document.getElementById('addVenueModal');
  if (modal) {
    modal.addEventListener('click', e => { if (e.target === modal) closeAddVenue(); });
  }
});

// ---------- OVERVIEW ----------
function loadOverview() {
  const session = Store.getCurrentUser();
  if (!session) return;
  const myVenueIds = Store.getVenuesByOwner(session.id).map(v => v.id);
  const myVenues = Store.getVenuesByOwner(session.id);
  const reservations = Store.getReservations().filter(r => myVenueIds.includes(r.venueId));
  const confirmed = reservations.filter(r => r.status === 'confirmed');
  const pending = reservations.filter(r => r.status === 'pending');

  document.getElementById('kpiViews').textContent = (1247 + myVenues.length * 87).toLocaleString('fr-FR');
  document.getElementById('kpiBookings').textContent = confirmed.length;
  const revenue = confirmed.reduce((a, r) => a + (r.total || 0), 0);
  document.getElementById('kpiRevenue').textContent = revenue.toLocaleString('fr-FR') + ' €';

  const ratings = myVenues.filter(v => v.reviewCount > 0);
  const avg = ratings.length
    ? (ratings.reduce((a, v) => a + v.rating, 0) / ratings.length).toFixed(1)
    : '—';
  document.getElementById('kpiRating').textContent = avg + (avg !== '—' ? ' ⭐' : '');

  const el = document.getElementById('overviewDemandes');
  if (pending.length) {
    el.innerHTML = `
      <div class="overview-alert">
        <strong>⚠️ ${pending.length} demande${pending.length > 1 ? 's' : ''} en attente</strong>
        <p>Répondez sous 24h pour optimiser votre taux d'acceptation.</p>
        <button class="btn btn-primary btn-sm" onclick="document.querySelector('[data-section=demandes]').click()">Voir les demandes</button>
      </div>`;
  } else {
    el.innerHTML = `
      <div class="overview-alert overview-alert-ok">
        <strong>✅ Vous êtes à jour</strong>
        <p>Aucune demande en attente. Bonne journée !</p>
      </div>`;
  }
}

// ---------- MES LIEUX ----------
function renderAnnVenues() {
  const session = Store.getCurrentUser();
  const el = document.getElementById('annVenuesList');
  const myVenues = Store.getVenuesByOwner(session.id);
  if (!myVenues.length) {
    el.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🏠</div>
        <h3>Aucun lieu publié</h3>
        <p>Ajoutez votre premier lieu pour commencer à recevoir des demandes.</p>
        <button class="btn btn-primary" style="margin-top:14px" onclick="openAddVenue()">+ Ajouter un lieu</button>
      </div>`;
    return;
  }
  el.innerHTML = myVenues.map(v => `
    <article class="venue-card">
      <img class="venue-card-img" src="${v.img}" alt="${escapeHtml(v.name)}" loading="lazy" />
      <div class="venue-card-body">
        <div class="venue-card-type">${escapeHtml(v.type)} · ${v.published ? '<span class="status-pill ok">✅ Publié</span>' : '<span class="status-pill off">⏸ Hors ligne</span>'}</div>
        <h3>${escapeHtml(v.name)}</h3>
        <div class="venue-card-meta">
          <span>📍 ${escapeHtml(v.city)}</span>
          <span>👥 ${v.capacity}</span>
          <span class="venue-card-price">${v.price} €/h</span>
        </div>
        <div class="venue-card-rating" style="margin-top:6px">⭐ ${v.rating || 'Nouveau'} ${v.reviewCount ? '(' + v.reviewCount + ' avis)' : ''}</div>
        <div class="venue-card-actions">
          <button class="btn btn-outline btn-sm" onclick="editVenue(${v.id})">✏️ Modifier</button>
          <button class="btn btn-ghost btn-sm" onclick="togglePublish(${v.id})">${v.published ? 'Dépublier' : 'Publier'}</button>
          <button class="btn btn-ghost btn-sm danger-text" onclick="deleteVenuePrompt(${v.id})">🗑️</button>
        </div>
      </div>
    </article>`).join('');
}

function openAddVenue() {
  editingVenueId = null;
  document.getElementById('venueForm').reset();
  document.getElementById('vPublished').checked = true;
  document.querySelector('#addVenueModal h3').textContent = 'Ajouter un lieu';
  document.getElementById('addVenueModal').style.display = 'flex';
}

function closeAddVenue() {
  document.getElementById('addVenueModal').style.display = 'none';
}

function editVenue(id) {
  const v = Store.getVenue(id);
  if (!v) return;
  editingVenueId = id;
  document.getElementById('vName').value = v.name;
  document.getElementById('vAddress').value = v.address;
  document.getElementById('vDesc').value = v.description;
  document.getElementById('vPrice').value = v.price;
  document.getElementById('vCap').value = v.capacity;
  document.getElementById('vType').value = v.type;
  document.getElementById('vAmenities').value = (v.amenities || []).join(', ');
  document.getElementById('vImg').value = v.img;
  document.getElementById('vPublished').checked = !!v.published;
  document.querySelector('#addVenueModal h3').textContent = 'Modifier le lieu';
  document.getElementById('addVenueModal').style.display = 'flex';
}

function saveVenue(e) {
  e.preventDefault();
  const session = Store.getCurrentUser();
  const address = document.getElementById('vAddress').value.trim();
  const cityFromAddress = address.split(',').pop().trim().replace(/\d/g, '').trim() || 'France';

  const data = {
    ownerId: session.id,
    name: document.getElementById('vName').value.trim(),
    address,
    city: cityFromAddress,
    description: document.getElementById('vDesc').value.trim(),
    price: parseInt(document.getElementById('vPrice').value, 10),
    capacity: parseInt(document.getElementById('vCap').value, 10),
    type: document.getElementById('vType').value,
    amenities: document.getElementById('vAmenities').value.split(',').map(s => s.trim()).filter(Boolean),
    img: document.getElementById('vImg').value || 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&q=80',
    published: document.getElementById('vPublished').checked
  };

  if (!data.name || !data.address || !data.description || !data.price || !data.capacity) {
    alert('Merci de remplir tous les champs obligatoires.');
    return;
  }

  if (editingVenueId) {
    Store.updateVenue(editingVenueId, data);
    showToast('✓ Lieu mis à jour');
  } else {
    Store.addVenue(data);
    showToast('✓ Lieu publié');
  }
  closeAddVenue();
  renderAnnVenues();
  loadOverview();
  renderCalendar();
}

function togglePublish(id) {
  const v = Store.getVenue(id);
  if (!v) return;
  Store.updateVenue(id, { published: !v.published });
  renderAnnVenues();
  showToast(v.published ? 'Lieu mis hors ligne' : 'Lieu publié');
}

function deleteVenuePrompt(id) {
  if (!confirm('Supprimer définitivement ce lieu ? Les réservations existantes resteront archivées.')) return;
  Store.deleteVenue(id);
  renderAnnVenues();
  loadOverview();
  showToast('🗑️ Lieu supprimé');
}

// ---------- DEMANDES ----------
function renderDemandes() {
  const session = Store.getCurrentUser();
  const el = document.getElementById('demandesList');
  const myVenueIds = Store.getVenuesByOwner(session.id).map(v => v.id);
  const reservations = Store.getReservations()
    .filter(r => myVenueIds.includes(r.venueId))
    .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date));

  if (!reservations.length) {
    el.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📨</div>
        <h3>Aucune demande</h3>
        <p>Les demandes de réservation apparaîtront ici.</p>
      </div>`;
    return;
  }

  el.innerHTML = reservations.map(r => {
    const v = Store.getVenue(r.venueId);
    return `
      <article class="reservation-item">
        ${v ? `<img class="res-thumb" src="${v.img}" alt="${escapeHtml(v.name)}" loading="lazy"/>` : ''}
        <div class="res-info">
          <div class="res-info-top">
            <h4>${escapeHtml((v ? v.name : 'Lieu'))} — ${escapeHtml(r.eventType || '')}</h4>
            <span class="res-status res-${r.status}">${statusLabel(r.status)}</span>
          </div>
          <p class="res-meta">📅 ${escapeHtml(r.date)} · ${escapeHtml(r.start)}–${escapeHtml(r.end)} · 👥 ${r.guests} invités</p>
          <p class="res-meta">${escapeHtml(r.userName || 'Client')} · 💶 <strong>${r.total} €</strong></p>
          ${r.message ? `<p class="res-message">"${escapeHtml(r.message)}"</p>` : ''}
        </div>
        <div class="res-actions">
          ${r.status === 'pending' ? `
            <button class="btn btn-primary btn-sm" onclick="acceptDemande(${r.id})">✅ Accepter</button>
            <button class="btn btn-ghost btn-sm" onclick="refusDemande(${r.id})">❌ Refuser</button>
          ` : ''}
          ${r.status !== 'pending' && r.status !== 'cancelled'
            ? `<button class="btn btn-ghost btn-sm" onclick="cancelByAnn(${r.id})">Annuler</button>` : ''}
        </div>
      </article>`;
  }).join('');
}

function statusLabel(s) {
  return ({ pending: 'En attente', confirmed: 'Confirmée', cancelled: 'Annulée', completed: 'Terminée' })[s] || s;
}

function acceptDemande(id) {
  const r = Store.updateReservation(id, { status: 'confirmed' });
  if (r) {
    const conv = Store.getOrCreateConv(r.userId, r.ownerId, r.venueId, r.venueName || 'Lieu');
    Store.addMessage(conv.id, {
      from: 'system',
      text: '✅ Réservation confirmée pour le ' + r.date + '. À très vite !'
    });
  }
  renderDemandes();
  loadOverview();
  loadFinances();
  renderCalendar();
  showToast('✅ Réservation confirmée');
}

function refusDemande(id) {
  if (!confirm('Refuser cette demande de réservation ?')) return;
  const r = Store.updateReservation(id, { status: 'cancelled' });
  if (r) {
    const conv = Store.getOrCreateConv(r.userId, r.ownerId, r.venueId, r.venueName || 'Lieu');
    Store.addMessage(conv.id, {
      from: 'system',
      text: '❌ Demande de réservation refusée. Désolé pour la gêne occasionnée.'
    });
  }
  renderDemandes();
  loadOverview();
  showToast('Demande refusée');
}

function cancelByAnn(id) {
  if (!confirm('Annuler cette réservation confirmée ? Le client en sera notifié.')) return;
  const r = Store.updateReservation(id, { status: 'cancelled' });
  if (r) {
    const conv = Store.getOrCreateConv(r.userId, r.ownerId, r.venueId, r.venueName || 'Lieu');
    Store.addMessage(conv.id, {
      from: 'system',
      text: 'ℹ️ Réservation annulée par l\'annonceur. Un remboursement sera traité sous 5 jours ouvrés.'
    });
  }
  renderDemandes();
  loadOverview();
  loadFinances();
  renderCalendar();
}

// ---------- AVIS ----------
function renderAvis() {
  const session = Store.getCurrentUser();
  const el = document.getElementById('avisList');
  const myVenueIds = Store.getVenuesByOwner(session.id).map(v => v.id);
  const reviews = Store.getReviews().filter(r => myVenueIds.includes(r.venueId))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!reviews.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">⭐</div><h3>Aucun avis</h3><p>Les premiers avis apparaîtront après les premières réservations confirmées.</p></div>`;
    return;
  }
  el.innerHTML = reviews.map(r => {
    const v = Store.getVenue(r.venueId);
    return `
      <div class="review-item">
        <div class="review-header">
          <div class="review-avatar">${escapeHtml((r.author || '?').charAt(0))}</div>
          <div>
            <strong>${escapeHtml(r.author)}</strong>
            <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
          </div>
          <span class="review-date">${escapeHtml(r.date)}</span>
        </div>
        ${v ? `<p class="review-venue-tag">📍 ${escapeHtml(v.name)}</p>` : ''}
        <p class="review-text">${escapeHtml(r.text)}</p>
      </div>`;
  }).join('');
}

// ---------- FINANCES ----------
function loadFinances() {
  const session = Store.getCurrentUser();
  const myVenueIds = Store.getVenuesByOwner(session.id).map(v => v.id);
  const reservations = Store.getReservations().filter(r => myVenueIds.includes(r.venueId));
  const confirmed = reservations.filter(r => r.status === 'confirmed');
  const total = confirmed.reduce((a, r) => a + (r.total || 0), 0);
  const pending = reservations.filter(r => r.status === 'pending').reduce((a, r) => a + (r.total || 0), 0);
  document.getElementById('finTotal').textContent = total.toLocaleString('fr-FR') + ' €';
  document.getElementById('finPending').textContent = pending.toLocaleString('fr-FR') + ' €';
  document.getElementById('finCommission').textContent = Math.round(total * 0.08).toLocaleString('fr-FR') + ' €';
  const finNet = document.getElementById('finNet');
  if (finNet) finNet.textContent = Math.round(total * 0.92).toLocaleString('fr-FR') + ' €';
}

function downloadInvoices() {
  const session = Store.getCurrentUser();
  const myVenueIds = Store.getVenuesByOwner(session.id).map(v => v.id);
  const confirmed = Store.getReservations().filter(r => myVenueIds.includes(r.venueId) && r.status === 'confirmed');
  if (!confirmed.length) {
    alert('Aucune facture à télécharger pour le moment.');
    return;
  }
  const csv = [
    'Date,Client,Lieu,Type,Invités,Montant TTC (€),Net (92%) (€),Commission (8%) (€)',
    ...confirmed.map(r => {
      const v = Store.getVenue(r.venueId);
      return `${r.date},"${(r.userName||'').replace(/"/g,"'")}","${(v?v.name:'').replace(/"/g,"'")}",${r.eventType||''},${r.guests||''},${r.total},${Math.round(r.total*0.92)},${Math.round(r.total*0.08)}`;
    })
  ].join('\n');
  const blob = new Blob(["\ufeff" + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'factures-eventspace-' + new Date().toISOString().slice(0, 10) + '.csv';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  showToast('📥 Factures exportées');
}

// ---------- CALENDRIER ----------
function initCalendar() {
  const now = new Date();
  currentCalYear = now.getFullYear();
  currentCalMonth = now.getMonth();
  renderCalendar();
}

function renderCalendar() {
  const session = Store.getCurrentUser();
  const title = document.getElementById('calTitle');
  const grid = document.getElementById('calGrid');
  if (!title || !grid) return;
  const months = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  title.textContent = `${months[currentCalMonth]} ${currentCalYear}`;
  const days = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];

  const myVenueIds = Store.getVenuesByOwner(session.id).map(v => v.id);
  const myReservations = Store.getReservations().filter(r => myVenueIds.includes(r.venueId));
  const reservedMap = {};
  myReservations.forEach(r => {
    if (!reservedMap[r.date]) reservedMap[r.date] = [];
    reservedMap[r.date].push(r);
  });

  let html = days.map(d => `<div class="cal-header">${d}</div>`).join('');
  const first = new Date(currentCalYear, currentCalMonth, 1);
  const last = new Date(currentCalYear, currentCalMonth + 1, 0);
  let startDay = first.getDay() === 0 ? 6 : first.getDay() - 1;
  for (let i = 0; i < startDay; i++) html += '<div class="cal-day other-month"></div>';

  const todayStr = new Date().toISOString().split('T')[0];
  for (let d = 1; d <= last.getDate(); d++) {
    const dateStr = `${currentCalYear}-${String(currentCalMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const events = reservedMap[dateStr] || [];
    const hasConfirmed = events.some(r => r.status === 'confirmed');
    const hasPending   = events.some(r => r.status === 'pending');
    let cls = 'available';
    if (hasConfirmed) cls = 'booked';
    else if (hasPending) cls = 'pending';
    const isToday = dateStr === todayStr;
    const tip = events.length
      ? events.map(r => `${r.start}–${r.end} · ${r.eventType || ''} (${statusLabel(r.status)})`).join('\n')
      : 'Disponible';
    html += `<div class="cal-day ${cls}${isToday ? ' today' : ''}" title="${escapeHtml(tip)}">${d}${events.length ? `<span class="cal-count">${events.length}</span>` : ''}</div>`;
  }
  grid.innerHTML = html;
}

function prevMonth() {
  if (currentCalMonth === 0) { currentCalMonth = 11; currentCalYear--; }
  else currentCalMonth--;
  renderCalendar();
}
function nextMonth() {
  if (currentCalMonth === 11) { currentCalMonth = 0; currentCalYear++; }
  else currentCalMonth++;
  renderCalendar();
}

// ---------- MESSAGES (annonceur) ----------
function renderAnnConversations() {
  const el = document.getElementById('annMessagesList');
  if (!el) return;
  const session = Store.getCurrentUser();
  const convs = Store.getConversations(session.id);
  if (!convs.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">💬</div><h3>Aucune conversation</h3><p>Les échanges avec vos clients apparaîtront ici.</p></div>`;
    return;
  }
  el.innerHTML = `
    <div class="conv-layout">
      <div class="conv-list">
        ${convs.map(c => `
          <div class="conv-item ${currentAnnConvId === c.id ? 'active' : ''}" data-conv="${c.id}" onclick="openAnnConv(${c.id})">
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
      <div class="conv-thread" id="annConvThread">
        <div class="empty-state" style="padding:30px 16px">
          <div class="empty-icon">📨</div><p>Sélectionnez une conversation</p>
        </div>
      </div>
    </div>`;
  if (currentAnnConvId) openAnnConv(currentAnnConvId);
  else if (convs.length) openAnnConv(convs[0].id);
}

function openAnnConv(convId) {
  currentAnnConvId = convId;
  Store.markConvRead(convId);
  document.querySelectorAll('#annMessagesList .conv-item').forEach(el =>
    el.classList.toggle('active', String(el.dataset.conv) === String(convId)));
  renderAnnThread();
  if (annChatPoll) clearInterval(annChatPoll);
  annChatPoll = setInterval(renderAnnThread, 4000);
}

function renderAnnThread() {
  const thread = document.getElementById('annConvThread');
  if (!thread || !currentAnnConvId) return;
  const conv = Store.getConversation(currentAnnConvId);
  if (!conv) return;
  const msgs = Store.getMessages(currentAnnConvId);
  thread.innerHTML = `
    <div class="thread-header">
      <strong>${escapeHtml(conv.venueName || '')} · ${escapeHtml(conv.userName || 'Client')}</strong>
      <a class="btn btn-outline btn-sm" href="venue.html?id=${conv.venueId}">Voir le lieu</a>
    </div>
    <div class="thread-msgs" id="annThreadMsgs">
      ${msgs.map(m => {
        if (m.from === 'system') return '<div class="chat-system">' + escapeHtml(m.text) + '</div>';
        const mine = m.from === 'annonceur';
        const t = new Date(m.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        return `<div class="chat-msg ${mine ? 'mine' : 'theirs'}">
          <div class="chat-bubble">${escapeHtml(m.text)}</div>
          <div class="chat-time">${t}</div>
        </div>`;
      }).join('') || '<p class="legal-note">Aucun message pour le moment.</p>'}
    </div>
    <form class="thread-form" onsubmit="sendAnnThreadMsg(event)">
      <input type="text" id="annThreadInput" placeholder="Votre réponse…" autocomplete="off" required />
      <button type="submit" class="btn btn-primary">Envoyer</button>
    </form>`;
  const c = document.getElementById('annThreadMsgs');
  if (c) c.scrollTop = c.scrollHeight;
}

function sendAnnThreadMsg(e) {
  e.preventDefault();
  const input = document.getElementById('annThreadInput');
  const text = input.value.trim();
  if (!text || !currentAnnConvId) return;
  Store.addMessage(currentAnnConvId, { from: 'annonceur', text });
  input.value = '';
  renderAnnThread();
  renderAnnConversations();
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
function saveAnnProfile(e) {
  e.preventDefault();
  const patch = {
    firstName: document.getElementById('annFirst').value.trim(),
    lastName:  document.getElementById('annLast').value.trim(),
    email:     document.getElementById('annEmail').value.trim().toLowerCase(),
    phone:     document.getElementById('annPhone').value.trim(),
    siret:     document.getElementById('annSiret').value.trim(),
    iban:      document.getElementById('annIban').value.trim()
  };
  if (!patch.firstName || !patch.lastName || !patch.email) {
    alert('Merci de renseigner prénom, nom et email.');
    return;
  }
  const cur = Store.getCurrentUser();
  const conflict = Store.findUserByEmail(patch.email);
  if (conflict && conflict.id !== cur.id) {
    alert('Un autre compte utilise déjà cet email.');
    return;
  }
  Store.updateCurrentUser(patch);
  document.getElementById('navUserName').textContent = patch.firstName;
  showToast('✓ Profil mis à jour');
}

// ---------- RGPD ----------
function exportAnnData() {
  const session = Store.getCurrentUser();
  const data = {
    user: session,
    venues: Store.getVenuesByOwner(session.id),
    reservations: Store.getReservationsByOwner(session.id),
    conversations: Store.getConversations(session.id),
    exportedAt: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'donnees-annonceur-eventspace-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 100);
  showToast('📥 Données exportées');
}

function requestAnnDeletion() {
  if (!confirm("Demander la suppression de votre compte annonceur ? Vos lieux seront dépubliés.")) return;
  const session = Store.getCurrentUser();
  // Dépublier tous les lieux
  Store.getVenuesByOwner(session.id).forEach(v => Store.updateVenue(v.id, { published: false }));
  // Supprimer le compte
  const users = Store.getUsers().filter(u => u.id !== session.id);
  Store.saveUsers(users);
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
