/* ═══════════════════════════════════════════════════
   Harmony Admin Dashboard
   Change credentials below before going live.
═══════════════════════════════════════════════════ */

const ADMIN_USER = 'natalia';
const ADMIN_PASS = 'harmony2025';
const SESSION_KEY = 'harmony_admin_session';
const BOOKINGS_KEY = 'harmony_bookings';

/* ── Seed data so the dashboard isn't empty on first open ── */
const SEED = [
  { id: 'seed1', fname:'Ayanda',  lname:'Dlamini',   email:'ayanda@gmail.com',   phone:'+27 82 111 2233', service:'Swedish Massage', price:380, duration:60, date:'2026-07-18', time:'10:00', notes:'Prefers soft pressure', status:'confirmed',  submittedAt:'2026-07-10T09:14:00Z' },
  { id: 'seed2', fname:'Liezel',  lname:'van Rooyen', email:'liezel@icloud.com',  phone:'+27 71 445 6677', service:'Deep Tissue',     price:420, duration:75, date:'2026-07-19', time:'14:00', notes:'Lower back pain',     status:'confirmed',  submittedAt:'2026-07-11T11:30:00Z' },
  { id: 'seed3', fname:'Priya',   lname:'Govender',   email:'priya@yahoo.com',    phone:'+27 83 998 0011', service:'Facial',          price:280, duration:45, date:'2026-07-15', time:'09:00', notes:'',                   status:'completed',  submittedAt:'2026-07-08T14:02:00Z' },
  { id: 'seed4', fname:'Marcus',  lname:'Botha',      email:'marcus@work.co.za',  phone:'+27 76 334 5566', service:'Hot Stone Massage',price:480,duration:90, date:'2026-07-22', time:'11:00', notes:'Gift for wife',      status:'pending',    submittedAt:'2026-07-13T16:45:00Z' },
  { id: 'seed5', fname:'Fatima',  lname:'Hendricks',  email:'fatima@gmail.com',   phone:'+27 84 221 7788', service:'Manicure',        price:180, duration:40, date:'2026-07-12', time:'13:00', notes:'',                   status:'completed',  submittedAt:'2026-07-05T10:00:00Z' },
  { id: 'seed6', fname:'Chloé',   lname:'du Plessis', email:'chloe@outlook.com',  phone:'+27 79 556 1234', service:'Pedicure',        price:200, duration:50, date:'2026-07-25', time:'15:00', notes:'',                   status:'pending',    submittedAt:'2026-07-14T08:20:00Z' },
];

/* ── State ── */
let bookings = [];
let currentFilter = 'all';
let currentView = 'bookings';
let searchQuery = '';
let editingId = null;

/* ══════════ INIT ══════════ */
window.addEventListener('DOMContentLoaded', () => {
  loadBookings();
  checkSession();
  bindEvents();
});

function loadBookings() {
  const stored = localStorage.getItem(BOOKINGS_KEY);
  if (stored) {
    bookings = JSON.parse(stored);
  } else {
    bookings = SEED.map(b => ({ ...b }));
    saveBookings();
  }
}

function saveBookings() {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
}

/* ══════════ AUTH ══════════ */
function checkSession() {
  if (sessionStorage.getItem(SESSION_KEY) === 'true') {
    showDashboard();
  }
}

function login(user, pass) {
  return user === ADMIN_USER && pass === ADMIN_PASS;
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  document.getElementById('dashboard').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('l-user').value = '';
  document.getElementById('l-pass').value = '';
}

function showDashboard() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('dashboard').style.display = 'flex';
  renderAll();
}

/* ══════════ EVENTS ══════════ */
function bindEvents() {
  /* Login form */
  document.getElementById('login-form').addEventListener('submit', e => {
    e.preventDefault();
    const u = document.getElementById('l-user').value.trim();
    const p = document.getElementById('l-pass').value;
    if (login(u, p)) {
      sessionStorage.setItem(SESSION_KEY, 'true');
      document.getElementById('login-error').classList.remove('visible');
      showDashboard();
    } else {
      document.getElementById('login-error').classList.add('visible');
    }
  });

  /* Nav */
  document.querySelectorAll('.sb-link').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      switchView(view);
    });
  });

  /* Filter */
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTable();
    });
  });

  /* Search */
  document.getElementById('search-input').addEventListener('input', e => {
    searchQuery = e.target.value.toLowerCase();
    renderTable();
  });

  /* Add form */
  document.getElementById('add-form').addEventListener('submit', e => {
    e.preventDefault();
    submitAddForm();
  });
}

/* ══════════ VIEWS ══════════ */
function switchView(view) {
  currentView = view;
  document.querySelectorAll('.dash-view').forEach(v => v.classList.remove('active'));
  document.getElementById('view-' + view).classList.add('active');
  document.querySelectorAll('.sb-link').forEach(b => b.classList.remove('active'));
  document.querySelector(`.sb-link[data-view="${view}"]`).classList.add('active');

  const titles = {
    bookings: ['All bookings', 'Every appointment submitted through the website'],
    upcoming: ['Upcoming', 'Confirmed and pending sessions from today onwards'],
    stats:    ['Overview', 'A summary of your bookings and revenue'],
  };
  document.getElementById('dash-title').textContent = titles[view][0];
  document.getElementById('dash-subtitle').textContent = titles[view][1];

  if (view === 'upcoming') renderUpcoming();
  if (view === 'stats') renderStats();
}

/* ══════════ RENDER TABLE ══════════ */
function renderAll() {
  renderTable();
  renderStats();
  renderUpcoming();
}

function getFilteredBookings() {
  return bookings
    .filter(b => {
      if (currentFilter !== 'all' && b.status !== currentFilter) return false;
      if (searchQuery) {
        const hay = `${b.fname} ${b.lname} ${b.service} ${b.email} ${b.phone}`.toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
}

function renderTable() {
  const filtered = getFilteredBookings();
  const tbody = document.getElementById('bookings-tbody');
  const empty = document.getElementById('empty-state');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  tbody.innerHTML = filtered.map(b => `
    <tr>
      <td>
        <div class="client-name">${esc(b.fname)} ${esc(b.lname)}</div>
        <div class="client-email">${esc(b.email)}</div>
      </td>
      <td>${esc(b.service)}</td>
      <td>${formatDate(b.date)}</td>
      <td>${esc(b.time)}</td>
      <td>${esc(b.phone)}</td>
      <td><span class="badge badge-${b.status}">${cap(b.status)}</span></td>
      <td>
        <button class="action-btn" onclick="openDetail('${b.id}')">View</button>
        <button class="action-btn danger" onclick="deleteBooking('${b.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

/* ══════════ UPCOMING ══════════ */
function renderUpcoming() {
  const today = new Date().toISOString().split('T')[0];
  const list = bookings
    .filter(b => b.date >= today && (b.status === 'confirmed' || b.status === 'pending'))
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const el = document.getElementById('upcoming-list');

  if (list.length === 0) {
    el.innerHTML = `<div class="upcoming-empty"><div class="empty-icon">🗓️</div><p>No upcoming appointments.</p></div>`;
    return;
  }

  el.innerHTML = list.map(b => {
    const d = new Date(b.date + 'T00:00:00');
    const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    return `
      <div class="upcoming-card">
        <div class="upcoming-date">
          <div class="up-day">${days[d.getDay()]}</div>
          <div class="up-num">${d.getDate()}</div>
        </div>
        <div class="upcoming-info">
          <div class="upcoming-client">${esc(b.fname)} ${esc(b.lname)}</div>
          <div class="upcoming-svc">${esc(b.service)} · R${b.price} · ${b.duration} min</div>
          <div class="upcoming-time">⏰ ${b.time} &nbsp;·&nbsp; ${esc(b.phone)}</div>
        </div>
        <span class="badge badge-${b.status}">${cap(b.status)}</span>
      </div>
    `;
  }).join('');
}

/* ══════════ STATS ══════════ */
function renderStats() {
  const today = new Date().toISOString().split('T')[0];
  const active = bookings.filter(b => b.status !== 'cancelled');
  const upcoming = bookings.filter(b => b.date >= today && (b.status === 'confirmed' || b.status === 'pending'));
  const revenue = active.filter(b => b.status === 'confirmed' || b.status === 'completed').reduce((s, b) => s + (b.price || 0), 0);

  const counts = {};
  active.forEach(b => { counts[b.service] = (counts[b.service] || 0) + 1; });
  const popular = Object.entries(counts).sort((a,b) => b[1]-a[1])[0];
  const maxCount = popular ? popular[1] : 1;

  document.getElementById('s-total').textContent = bookings.length;
  document.getElementById('s-upcoming').textContent = upcoming.length;
  document.getElementById('s-revenue').textContent = 'R' + revenue.toLocaleString();
  document.getElementById('s-popular').textContent = popular ? popular[0].split(' ')[0] : '—';

  const bd = document.getElementById('service-breakdown');
  bd.innerHTML = `<div class="sb-title">Bookings by service</div>` + Object.entries(counts)
    .sort((a,b) => b[1]-a[1])
    .map(([svc, count]) => `
      <div class="sb-row">
        <div class="sb-label">${svc}</div>
        <div class="sb-bar-wrap"><div class="sb-bar" style="width:${Math.round((count/maxCount)*100)}%"></div></div>
        <div class="sb-count">${count}</div>
      </div>
    `).join('');
}

/* ══════════ DETAIL MODAL ══════════ */
function openDetail(id) {
  const b = bookings.find(x => x.id === id);
  if (!b) return;
  editingId = id;

  document.getElementById('modal-title').textContent = `${b.fname} ${b.lname}`;

  document.getElementById('modal-body').innerHTML = `
    <div class="detail-row"><span class="detail-lbl">Service</span><span class="detail-val">${esc(b.service)}</span></div>
    <div class="detail-row"><span class="detail-lbl">Date</span><span class="detail-val">${formatDate(b.date)}</span></div>
    <div class="detail-row"><span class="detail-lbl">Time</span><span class="detail-val">${esc(b.time)}</span></div>
    <div class="detail-row"><span class="detail-lbl">Duration</span><span class="detail-val">${b.duration} min</span></div>
    <div class="detail-row"><span class="detail-lbl">Price</span><span class="detail-val">R${b.price}</span></div>
    <div class="detail-row"><span class="detail-lbl">Email</span><span class="detail-val"><a href="mailto:${esc(b.email)}" style="color:var(--forest-lt)">${esc(b.email)}</a></span></div>
    <div class="detail-row"><span class="detail-lbl">Phone</span><span class="detail-val"><a href="https://wa.me/${wa(b.phone)}" target="_blank" style="color:var(--forest-lt)">${esc(b.phone)}</a></span></div>
    <div class="detail-row"><span class="detail-lbl">Notes</span><span class="detail-val">${esc(b.notes) || '—'}</span></div>
    <div class="detail-row"><span class="detail-lbl">Submitted</span><span class="detail-val">${formatDateTime(b.submittedAt)}</span></div>
    <div class="detail-row" style="margin-top:16px;">
      <span class="detail-lbl">Status</span>
      <select class="status-select" id="status-select">
        <option value="pending"   ${b.status==='pending'  ?'selected':''}>Pending</option>
        <option value="confirmed" ${b.status==='confirmed'?'selected':''}>Confirmed</option>
        <option value="completed" ${b.status==='completed'?'selected':''}>Completed</option>
        <option value="cancelled" ${b.status==='cancelled'?'selected':''}>Cancelled</option>
      </select>
    </div>
  `;

  document.getElementById('modal-footer').innerHTML = `
    <button class="btn-modal danger" onclick="deleteBooking('${id}');closeModal()">Delete</button>
    <button class="btn-modal" onclick="closeModal()">Cancel</button>
    <button class="btn-modal primary" onclick="saveStatus('${id}')">Save status</button>
  `;

  document.getElementById('modal-overlay').classList.add('open');
  document.getElementById('booking-modal').classList.add('open');
}

function saveStatus(id) {
  const sel = document.getElementById('status-select');
  const b = bookings.find(x => x.id === id);
  if (b && sel) {
    b.status = sel.value;
    saveBookings();
    renderAll();
    closeModal();
  }
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.getElementById('booking-modal').classList.remove('open');
  editingId = null;
}

/* ══════════ ADD MODAL ══════════ */
function openAddModal() {
  document.getElementById('add-overlay').classList.add('open');
  document.getElementById('add-modal').classList.add('open');
  document.getElementById('add-error').classList.remove('visible');
  document.getElementById('add-form').reset();
}

function closeAddModal() {
  document.getElementById('add-overlay').classList.remove('open');
  document.getElementById('add-modal').classList.remove('open');
}

function submitAddForm() {
  const fname   = document.getElementById('a-fname').value.trim();
  const lname   = document.getElementById('a-lname').value.trim();
  const email   = document.getElementById('a-email').value.trim();
  const phone   = document.getElementById('a-phone').value.trim();
  const svcRaw  = document.getElementById('a-service').value;
  const status  = document.getElementById('a-status').value;
  const date    = document.getElementById('a-date').value;
  const time    = document.getElementById('a-time').value;
  const notes   = document.getElementById('a-notes').value.trim();
  const errEl   = document.getElementById('add-error');

  if (!fname || !lname || !svcRaw || !date || !time) {
    errEl.textContent = 'Please fill in name, service, date and time.';
    errEl.classList.add('visible');
    return;
  }

  const parts = svcRaw.split('|');
  const newBooking = {
    id: 'b_' + Date.now(),
    fname, lname, email, phone,
    service: parts[0],
    price: parseInt(parts[1]) || 0,
    duration: parseInt(parts[2]) || 60,
    date, time, notes, status,
    submittedAt: new Date().toISOString(),
  };

  bookings.unshift(newBooking);
  saveBookings();
  renderAll();
  closeAddModal();
}

/* ══════════ DELETE ══════════ */
function deleteBooking(id) {
  if (!confirm('Delete this booking? This cannot be undone.')) return;
  bookings = bookings.filter(b => b.id !== id);
  saveBookings();
  renderAll();
}

/* ══════════ HELPERS ══════════ */
function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function cap(str) { return str ? str[0].toUpperCase() + str.slice(1) : ''; }
function wa(phone) { return (phone || '').replace(/\D/g,''); }

function formatDate(d) {
  if (!d) return '—';
  const dt = new Date(d + 'T00:00:00');
  return dt.toLocaleDateString('en-ZA', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
}
function formatDateTime(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  return dt.toLocaleDateString('en-ZA', { day:'numeric', month:'short', year:'numeric' }) + ' at ' +
         dt.toLocaleTimeString('en-ZA', { hour:'2-digit', minute:'2-digit' });
}
