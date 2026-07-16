/* ═══════════════════════════════════════════════════════
   Harmony — Client Account
   Clients register/login to view & manage their bookings.
   All data stored in localStorage (same origin as main site).
═══════════════════════════════════════════════════════ */

const CLIENTS_KEY  = 'harmony_clients';
const SESSION_KEY  = 'harmony_client_session';
const BOOKINGS_KEY = 'harmony_bookings';

let currentClient = null;
let cancelTargetId = null;

/* ══════════ INIT ══════════ */
window.addEventListener('DOMContentLoaded', () => {
  checkSession();
  bindForms();
});

function checkSession() {
  const sid = sessionStorage.getItem(SESSION_KEY);
  if (sid) {
    const clients = getClients();
    const client  = clients.find(c => c.id === sid);
    if (client) { showAccount(client); return; }
  }
  showAuth();
}

/* ══════════ CLIENT STORE ══════════ */
function getClients() {
  try { return JSON.parse(localStorage.getItem(CLIENTS_KEY) || '[]'); } catch { return []; }
}
function saveClients(clients) {
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
}

function findClient(email) {
  return getClients().find(c => c.email.toLowerCase() === email.toLowerCase());
}

function hashPass(pass) {
  /* Simple deterministic hash — good enough for localStorage demo.
     Replace with bcrypt on a real backend. */
  let h = 0;
  for (let i = 0; i < pass.length; i++) {
    h = Math.imul(31, h) + pass.charCodeAt(i) | 0;
  }
  return 'h_' + Math.abs(h).toString(36);
}

/* ══════════ AUTH UI ══════════ */
function showAuth() {
  document.getElementById('auth-screen').style.display  = 'flex';
  document.getElementById('account-screen').style.display = 'none';
  document.getElementById('btn-signout').style.display  = 'none';
}

function showTab(tab) {
  document.getElementById('tab-login').classList.toggle('active',    tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  document.getElementById('login-form').style.display    = tab === 'login'    ? 'flex' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? 'flex' : 'none';
  document.getElementById('li-error').textContent = '';
  document.getElementById('rg-error').textContent = '';
}

/* ══════════ FORMS ══════════ */
function bindForms() {
  document.getElementById('login-form').addEventListener('submit', e => {
    e.preventDefault();
    doLogin();
  });
  document.getElementById('register-form').addEventListener('submit', e => {
    e.preventDefault();
    doRegister();
  });
}

function doLogin() {
  const email = document.getElementById('li-email').value.trim();
  const pass  = document.getElementById('li-pass').value;
  const errEl = document.getElementById('li-error');

  if (!email || !pass) { errEl.textContent = 'Please enter your email and password.'; return; }

  const client = findClient(email);
  if (!client || client.passwordHash !== hashPass(pass)) {
    errEl.textContent = 'Incorrect email or password.';
    return;
  }

  sessionStorage.setItem(SESSION_KEY, client.id);
  showAccount(client);
}

function doRegister() {
  const fname  = document.getElementById('rg-fname').value.trim();
  const lname  = document.getElementById('rg-lname').value.trim();
  const email  = document.getElementById('rg-email').value.trim();
  const phone  = document.getElementById('rg-phone').value.trim();
  const pass   = document.getElementById('rg-pass').value;
  const pass2  = document.getElementById('rg-pass2').value;
  const errEl  = document.getElementById('rg-error');

  if (!fname || !lname || !email || !pass) { errEl.textContent = 'Please fill in all required fields.'; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { errEl.textContent = 'Please enter a valid email address.'; return; }
  if (pass.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; return; }
  if (pass !== pass2) { errEl.textContent = 'Passwords do not match.'; return; }
  if (findClient(email)) { errEl.textContent = 'An account with this email already exists. Sign in instead.'; return; }

  const client = {
    id: 'c_' + Date.now(),
    fname, lname, email, phone,
    passwordHash: hashPass(pass),
    createdAt: new Date().toISOString(),
  };

  const clients = getClients();
  clients.push(client);
  saveClients(clients);

  sessionStorage.setItem(SESSION_KEY, client.id);
  showAccount(client);
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  currentClient = null;
  showAuth();
  showTab('login');
}

/* ══════════ ACCOUNT DASHBOARD ══════════ */
function showAccount(client) {
  currentClient = client;
  document.getElementById('auth-screen').style.display    = 'none';
  document.getElementById('account-screen').style.display = 'block';
  document.getElementById('btn-signout').style.display    = 'inline-block';

  /* Profile */
  const initials = (client.fname[0] + (client.lname[0] || '')).toUpperCase();
  document.getElementById('profile-avatar').textContent = initials;
  document.getElementById('profile-name').textContent   = client.fname + ' ' + client.lname;
  document.getElementById('profile-email').textContent  = client.email;
  document.getElementById('profile-phone').textContent  = client.phone || 'No phone saved';

  renderClientBookings(client);
}

function renderClientBookings(client) {
  const allBookings = getAllBookings();
  const mine = allBookings.filter(b =>
    b.email && b.email.toLowerCase() === client.email.toLowerCase()
  );

  const today = new Date().toISOString().split('T')[0];
  const upcoming = mine.filter(b => b.date >= today && b.status !== 'cancelled' && b.status !== 'completed');
  const past     = mine.filter(b => b.date < today  || b.status === 'completed' || b.status === 'cancelled');

  upcoming.sort((a, b) => a.date.localeCompare(b.date));
  past.sort((a, b) => b.date.localeCompare(a.date));

  document.getElementById('upcoming-count').textContent = upcoming.length;
  document.getElementById('past-count').textContent     = past.length;

  document.getElementById('upcoming-bookings').innerHTML = upcoming.length
    ? upcoming.map(b => bookingCard(b, true)).join('')
    : `<div class="empty-msg">No upcoming appointments. <a href="index.html#booking" style="color:var(--forest-lt);font-weight:500;">Book one now →</a></div>`;

  document.getElementById('past-bookings').innerHTML = past.length
    ? past.map(b => bookingCard(b, false)).join('')
    : `<div class="empty-msg">No past appointments yet.</div>`;
}

function getAllBookings() {
  try { return JSON.parse(localStorage.getItem(BOOKINGS_KEY) || '[]'); } catch { return []; }
}

function bookingCard(b, canCancel) {
  const d    = new Date(b.date + 'T00:00:00');
  const days  = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const cancelBtn = canCancel && b.status !== 'cancelled'
    ? `<button class="btn-cancel-bk" onclick="openCancelModal('${b.id}')">Cancel</button>`
    : '';

  return `
    <div class="booking-card ${b.status === 'cancelled' ? 'cancelled' : ''}">
      <div class="bk-date">
        <div class="bk-day">${days[d.getDay()]}</div>
        <div class="bk-num">${d.getDate()}</div>
        <div class="bk-mon">${months[d.getMonth()]}</div>
      </div>
      <div class="bk-info">
        <div class="bk-service">${esc(b.service)}</div>
        <div class="bk-meta">${b.duration} min &nbsp;·&nbsp; ${esc(b.time)}${b.notes ? ' &nbsp;·&nbsp; <em>' + esc(b.notes) + '</em>' : ''}</div>
      </div>
      <div class="bk-right">
        <div class="bk-price">R${b.price}</div>
        <span class="badge badge-${b.status}">${cap(b.status)}</span>
        ${cancelBtn}
      </div>
    </div>
  `;
}

/* ══════════ CANCEL ══════════ */
function openCancelModal(id) {
  const allBookings = getAllBookings();
  const b = allBookings.find(x => x.id === id);
  if (!b) return;
  cancelTargetId = id;

  const d = new Date(b.date + 'T00:00:00');
  document.getElementById('cancel-detail').textContent =
    `${b.service} on ${d.toLocaleDateString('en-ZA', { weekday:'long', day:'numeric', month:'long' })} at ${b.time}.`;

  document.getElementById('cancel-overlay').classList.add('open');
  document.getElementById('cancel-modal').classList.add('open');

  document.getElementById('btn-cancel-confirm').onclick = confirmCancel;
}

function closeCancelModal() {
  document.getElementById('cancel-overlay').classList.remove('open');
  document.getElementById('cancel-modal').classList.remove('open');
  cancelTargetId = null;
}

function confirmCancel() {
  if (!cancelTargetId) return;
  const allBookings = getAllBookings();
  const b = allBookings.find(x => x.id === cancelTargetId);
  if (b) {
    b.status = 'cancelled';
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(allBookings));
  }
  closeCancelModal();
  renderClientBookings(currentClient);
}

/* ══════════ HELPERS ══════════ */
function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function cap(str) { return str ? str[0].toUpperCase() + str.slice(1) : ''; }
