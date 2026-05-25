// ============================================================
// EventSpace — Store
// Couche d'abstraction localStorage. Toutes les pages passent
// par cet objet pour lire/écrire les données métier.
// ============================================================

const Store = (() => {

  const KEYS = {
    USERS:        'es_users',
    SESSION:      'es_user',
    VENUES:       'es_venues',
    RESERVATIONS: 'es_reservations',
    REVIEWS:      'es_reviews',
    CONVS:        'es_convs',
    MSGS:         'es_msgs',
    FAV_PREFIX:   'es_fav_'
  };

  // -------- Helpers internes --------
  function _read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.warn('Store._read parse error', key, e);
      return fallback;
    }
  }
  function _write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch (e) { console.warn('Store._write error', key, e); }
  }

  // -------- AUTH / SESSION --------
  function getUsers() {
    let users = _read(KEYS.USERS, null);
    if (!users) {
      users = [...DEMO_USERS];
      _write(KEYS.USERS, users);
    }
    return users;
  }
  function saveUsers(u) { _write(KEYS.USERS, u); }
  function findUserByEmail(email) {
    const e = (email || '').trim().toLowerCase();
    return getUsers().find(u => u.email.toLowerCase() === e) || null;
  }
  function getCurrentUser() {
    try {
      return JSON.parse(sessionStorage.getItem(KEYS.SESSION) || localStorage.getItem(KEYS.SESSION) || 'null');
    } catch { return null; }
  }
  function setCurrentUser(user, remember) {
    const safe = { ...user };
    delete safe.password;
    (remember ? localStorage : sessionStorage).setItem(KEYS.SESSION, JSON.stringify(safe));
  }
  function updateCurrentUser(patch) {
    const cur = getCurrentUser();
    if (!cur) return null;
    const merged = { ...cur, ...patch };
    delete merged.password;
    const inLocal = !!localStorage.getItem(KEYS.SESSION);
    (inLocal ? localStorage : sessionStorage).setItem(KEYS.SESSION, JSON.stringify(merged));
    const users = getUsers();
    const idx = users.findIndex(u => u.id === cur.id);
    if (idx >= 0) {
      users[idx] = { ...users[idx], ...patch };
      saveUsers(users);
    }
    return merged;
  }
  function logout() {
    sessionStorage.removeItem(KEYS.SESSION);
    localStorage.removeItem(KEYS.SESSION);
  }

  // -------- VENUES --------
  function getVenues() {
    let venues = _read(KEYS.VENUES, null);
    if (!venues) {
      venues = JSON.parse(JSON.stringify(VENUES));
      _write(KEYS.VENUES, venues);
    }
    return venues;
  }
  function saveVenues(v) { _write(KEYS.VENUES, v); }
  function getVenue(id) {
    return getVenues().find(v => String(v.id) === String(id)) || null;
  }
  function getVenuesByOwner(ownerId) {
    return getVenues().filter(v => String(v.ownerId) === String(ownerId));
  }
  function addVenue(venue) {
    const venues = getVenues();
    venue.id = Date.now();
    if (typeof venue.published !== 'boolean') venue.published = true;
    venue.rating = 0;
    venue.reviewCount = 0;
    venues.push(venue);
    saveVenues(venues);
    return venue;
  }
  function updateVenue(id, changes) {
    const venues = getVenues();
    const idx = venues.findIndex(v => String(v.id) === String(id));
    if (idx >= 0) {
      venues[idx] = { ...venues[idx], ...changes };
      saveVenues(venues);
      return venues[idx];
    }
    return null;
  }
  function deleteVenue(id) {
    const venues = getVenues().filter(v => String(v.id) !== String(id));
    saveVenues(venues);
  }

  // -------- RESERVATIONS --------
  function getReservations() {
    let res = _read(KEYS.RESERVATIONS, null);
    if (!res) {
      res = JSON.parse(JSON.stringify(DEMO_RESERVATIONS));
      _write(KEYS.RESERVATIONS, res);
    }
    return res;
  }
  function saveReservations(r) { _write(KEYS.RESERVATIONS, r); }
  function getReservationsByUser(userId) {
    return getReservations().filter(r => String(r.userId) === String(userId));
  }
  function getReservationsByOwner(ownerId) {
    return getReservations().filter(r => String(r.ownerId) === String(ownerId));
  }
  function addReservation(res) {
    const list = getReservations();
    res.id = Date.now();
    res.createdAt = new Date().toISOString();
    if (!res.status) res.status = 'pending';
    list.push(res);
    saveReservations(list);
    return res;
  }
  function updateReservation(id, changes) {
    const list = getReservations();
    const idx = list.findIndex(r => String(r.id) === String(id));
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...changes };
      saveReservations(list);
      return list[idx];
    }
    return null;
  }

  // -------- MESSAGES & CONVERSATIONS --------
  function _getConvs() {
    let c = _read(KEYS.CONVS, null);
    if (!c) {
      c = [
        { id: 1001, userId: 1, ownerId: 2, venueId: 1, venueName: 'Espace Lumière', userName: 'Sophie M.', lastMsg: 'Réservation confirmée !', lastTs: '2026-05-20T10:00:00Z', unread: 1 },
        { id: 1002, userId: 1, ownerId: 2, venueId: 2, venueName: 'Rooftop Panorama', userName: 'Sophie M.', lastMsg: "Demande en cours d'examen.", lastTs: '2026-05-22T14:30:00Z', unread: 1 }
      ];
      _write(KEYS.CONVS, c);
    }
    return c;
  }
  function _getMsgs() {
    let m = _read(KEYS.MSGS, null);
    if (!m) {
      m = [
        { id: 1, convId: 1001, from: 'annonceur', text: "Votre réservation du 14 juin a été confirmée ! N'hésitez pas à nous contacter pour tout besoin logistique.", ts: '2026-05-20T10:00:00Z' },
        { id: 2, convId: 1002, from: 'annonceur', text: "Bonjour, votre demande est en cours d'examen. Nous revenons vers vous dans 24h.", ts: '2026-05-22T14:30:00Z' }
      ];
      _write(KEYS.MSGS, m);
    }
    return m;
  }
  function getConversations(userId) {
    const id = String(userId);
    return _getConvs()
      .filter(c => String(c.userId) === id || String(c.ownerId) === id)
      .sort((a, b) => new Date(b.lastTs) - new Date(a.lastTs));
  }
  function getConversation(convId) {
    return _getConvs().find(c => String(c.id) === String(convId)) || null;
  }
  function getMessages(convId) {
    return _getMsgs()
      .filter(m => String(m.convId) === String(convId))
      .sort((a, b) => new Date(a.ts) - new Date(b.ts));
  }
  function addMessage(convId, msg) {
    const msgs = _getMsgs();
    msg.id = Date.now() + Math.random();
    msg.ts = new Date().toISOString();
    msg.convId = convId;
    msgs.push(msg);
    _write(KEYS.MSGS, msgs);
    const convs = _getConvs();
    const ci = convs.findIndex(c => String(c.id) === String(convId));
    if (ci >= 0) {
      convs[ci].lastMsg = msg.text.slice(0, 80);
      convs[ci].lastTs = msg.ts;
      _write(KEYS.CONVS, convs);
    }
    return msg;
  }
  function getOrCreateConv(userId, ownerId, venueId, venueName, userName) {
    const convs = _getConvs();
    let conv = convs.find(c =>
      String(c.userId) === String(userId) && String(c.venueId) === String(venueId)
    );
    if (!conv) {
      conv = {
        id: Date.now(),
        userId, ownerId, venueId, venueName,
        userName: userName || '',
        lastMsg: '', lastTs: new Date().toISOString(), unread: 0
      };
      convs.push(conv);
      _write(KEYS.CONVS, convs);
    }
    return conv;
  }
  function markConvRead(convId) {
    const convs = _getConvs();
    const ci = convs.findIndex(c => String(c.id) === String(convId));
    if (ci >= 0) { convs[ci].unread = 0; _write(KEYS.CONVS, convs); }
  }

  // -------- REVIEWS --------
  function getReviews(venueId) {
    let all = _read(KEYS.REVIEWS, null);
    if (!all) {
      all = JSON.parse(JSON.stringify(DEMO_REVIEWS));
      _write(KEYS.REVIEWS, all);
    }
    return venueId !== undefined ? all.filter(r => String(r.venueId) === String(venueId)) : all;
  }
  function addReview(review) {
    const all = getReviews();
    review.id = Date.now();
    review.date = new Date().toISOString().slice(0, 10);
    all.push(review);
    _write(KEYS.REVIEWS, all);
    // Met à jour la note du lieu : on incrémente reviewCount à partir de
    // la valeur actuelle (pour préserver le compteur du seed) et on
    // recalcule la note pondérée avec l'ancienne moyenne.
    const venue = getVenue(review.venueId);
    if (venue) {
      const oldCount = venue.reviewCount || 0;
      const oldAvg = venue.rating || 0;
      const newCount = oldCount + 1;
      const newAvg = ((oldAvg * oldCount) + review.rating) / newCount;
      updateVenue(review.venueId, {
        rating: Math.round(newAvg * 10) / 10,
        reviewCount: newCount
      });
    }
    return review;
  }

  // -------- FAVORITES --------
  function getFavorites() {
    const u = getCurrentUser();
    if (!u) return [];
    return _read(KEYS.FAV_PREFIX + u.id, []);
  }
  function toggleFavorite(venueId) {
    const u = getCurrentUser();
    if (!u) { window.location.href = 'login.html'; return false; }
    const favs = getFavorites();
    const id = Number(venueId);
    const idx = favs.indexOf(id);
    if (idx >= 0) favs.splice(idx, 1);
    else favs.push(id);
    _write(KEYS.FAV_PREFIX + u.id, favs);
    return idx < 0;
  }
  function isFavorite(venueId) {
    return getFavorites().includes(Number(venueId));
  }

  // -------- RESET (utile en dev) --------
  function resetAll() {
    Object.values(KEYS).forEach(k => {
      if (k === KEYS.FAV_PREFIX) return;
      localStorage.removeItem(k);
    });
    Object.keys(localStorage).filter(k => k.startsWith(KEYS.FAV_PREFIX)).forEach(k => localStorage.removeItem(k));
    sessionStorage.removeItem(KEYS.SESSION);
  }

  return {
    KEYS,
    getUsers, saveUsers, findUserByEmail,
    getCurrentUser, setCurrentUser, updateCurrentUser, logout,
    getVenues, saveVenues, getVenue, getVenuesByOwner,
    addVenue, updateVenue, deleteVenue,
    getReservations, saveReservations,
    getReservationsByUser, getReservationsByOwner,
    addReservation, updateReservation,
    getConversations, getConversation, getMessages, addMessage,
    getOrCreateConv, markConvRead,
    getReviews, addReview,
    getFavorites, toggleFavorite, isFavorite,
    resetAll
  };
})();
