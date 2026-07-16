/* ── Prefill booking form if client is logged in ── */
(function prefillIfLoggedIn() {
  try {
    const sid = sessionStorage.getItem('harmony_client_session');
    if (!sid) return;
    const clients = JSON.parse(localStorage.getItem('harmony_clients') || '[]');
    const client  = clients.find(c => c.id === sid);
    if (!client) return;

    window.addEventListener('DOMContentLoaded', () => {
      const fn = document.getElementById('fname');
      const ln = document.getElementById('lname');
      const em = document.getElementById('email');
      const ph = document.getElementById('phone');
      if (fn && !fn.value) fn.value = client.fname;
      if (ln && !ln.value) ln.value = client.lname;
      if (em && !em.value) em.value = client.email;
      if (ph && !ph.value) ph.value = client.phone || '';

      /* Show logged-in indicator in nav */
      const navLink = document.getElementById('nav-account-link');
      if (navLink) {
        navLink.textContent = client.fname + "'s account";
        navLink.title = 'Signed in as ' + client.fname + ' ' + client.lname;
      }
    });
  } catch(e) {}
})();

/* ── Nav scroll behaviour ── */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 20);
});

/* ── Mobile menu ── */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');

hamburger.addEventListener('click', () => {
  mobileMenu.classList.toggle('open');
});

function closeMenu() {
  mobileMenu.classList.remove('open');
}

/* ── Scroll reveal ── */
const reveals = document.querySelectorAll(
  '.svc-card, .hero-card, .about-card, .contact-item, .cta-card, .section-header, .about-text, .booking-form'
);
reveals.forEach(el => el.classList.add('reveal'));

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

reveals.forEach(el => observer.observe(el));

/* ── Pre-fill service from "Book" buttons on service cards ── */
function selectService(name, price, duration) {
  const serviceSelect = document.getElementById('service');
  const bookingSection = document.getElementById('booking');

  // Find the matching option
  for (const opt of serviceSelect.options) {
    if (opt.value.startsWith(name)) {
      serviceSelect.value = opt.value;
      break;
    }
  }

  // Smooth scroll to booking form
  bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Brief highlight
  const form = document.getElementById('booking-form');
  form.style.transition = 'box-shadow .3s';
  form.style.boxShadow = '0 0 0 3px rgba(93,202,165,.4)';
  setTimeout(() => { form.style.boxShadow = ''; }, 1200);
}

/* ── Set min date on date picker to today ── */
(function setMinDate() {
  const dateInput = document.getElementById('bdate');
  if (!dateInput) return;
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  dateInput.min = `${yyyy}-${mm}-${dd}`;
})();

/* ── Form validation & submission ── */
const bookingForm = document.getElementById('booking-form');
const bookingSuccess = document.getElementById('booking-success');

function showError(fieldId, errId, show) {
  const field = document.getElementById(fieldId);
  const err = document.getElementById(errId);
  if (show) {
    field.classList.add('error');
    err.classList.add('visible');
  } else {
    field.classList.remove('error');
    err.classList.remove('visible');
  }
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

bookingForm.addEventListener('submit', function (e) {
  e.preventDefault();

  const fname   = document.getElementById('fname').value.trim();
  const lname   = document.getElementById('lname').value.trim();
  const email   = document.getElementById('email').value.trim();
  const phone   = document.getElementById('phone').value.trim();
  const service = document.getElementById('service').value;
  const bdate   = document.getElementById('bdate').value;
  const btime   = document.getElementById('btime').value;

  let valid = true;

  showError('fname',   'fname-err',   !fname);   if (!fname)                   valid = false;
  showError('lname',   'lname-err',   !lname);   if (!lname)                   valid = false;
  showError('email',   'email-err',   !validateEmail(email)); if (!validateEmail(email)) valid = false;
  showError('phone',   'phone-err',   !phone);   if (!phone)                   valid = false;
  showError('service', 'service-err', !service); if (!service)                 valid = false;
  showError('bdate',   'bdate-err',   !bdate);   if (!bdate)                   valid = false;
  showError('btime',   'btime-err',   !btime);   if (!btime)                   valid = false;

  if (!valid) return;

  const submitBtn = bookingForm.querySelector('button[type="submit"]');
  submitBtn.textContent = 'Sending…';
  submitBtn.disabled = true;

  // ── Read the Formspree endpoint from the form's data attribute ──
  const formspreeId = bookingForm.dataset.formspree;
  if (!formspreeId || formspreeId === 'YOUR_FORM_ID') {
    alert('⚠️ Formspree not configured yet.\n\nOpen index.html and replace YOUR_FORM_ID with your Formspree form ID.\nSee the setup banner at the top of the booking section.');
    submitBtn.textContent = 'Send booking request';
    submitBtn.disabled = false;
    return;
  }

  const notes = document.getElementById('notes').value.trim();

  const payload = {
    'First name':  fname,
    'Last name':   lname,
    'Email':       email,
    'Phone / WhatsApp': phone,
    'Service':     service,
    'Date':        bdate,
    'Time':        btime,
    'Notes':       notes || '—',
    '_subject':    `New booking request — ${service.split(' —')[0]} — ${fname} ${lname}`,
    '_replyto':    email,
  };

  fetch(`https://formspree.io/f/${formspreeId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(payload),
  })
  .then(res => res.json())
  .then(data => {
    if (data.ok || data.next) {
      // Save to localStorage for admin dashboard
      const svcMeta = {
        'Swedish Massage':   { price: 380, duration: 60 },
        'Deep Tissue':       { price: 420, duration: 75 },
        'Hot Stone Massage': { price: 480, duration: 90 },
        'Facial':            { price: 280, duration: 45 },
        'Manicure':          { price: 180, duration: 40 },
        'Pedicure':          { price: 200, duration: 50 },
      };
      const serviceName = service.split(' —')[0];
      const meta = svcMeta[serviceName] || { price: 0, duration: 60 };
      const booking = {
        id: 'b_' + Date.now(),
        fname, lname, email, phone,
        service: serviceName,
        price: meta.price,
        duration: meta.duration,
        date: bdate,
        time: btime,
        notes: document.getElementById('notes').value.trim() || '',
        status: 'pending',
        submittedAt: new Date().toISOString(),
      };
      try {
        const stored = JSON.parse(localStorage.getItem('harmony_bookings') || '[]');
        stored.unshift(booking);
        localStorage.setItem('harmony_bookings', JSON.stringify(stored));
      } catch(e) {}

      document.getElementById('success-name').textContent = fname;
      document.getElementById('success-service').textContent = serviceName.toLowerCase();
      bookingForm.style.display = 'none';
      bookingSuccess.classList.add('visible');
      bookingSuccess.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      const msg = (data.errors && data.errors.map(e => e.message).join(', ')) || 'Submission failed.';
      alert('Sorry, something went wrong: ' + msg);
      submitBtn.textContent = 'Send booking request';
      submitBtn.disabled = false;
    }
  })
  .catch(() => {
    alert('Network error — please check your connection and try again.');
    submitBtn.textContent = 'Send booking request';
    submitBtn.disabled = false;
  });
});

// Clear error on input
['fname','lname','email','phone','service','bdate','btime'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('input', () => {
    el.classList.remove('error');
    const err = document.getElementById(id + '-err');
    if (err) err.classList.remove('visible');
  });
});

/* ── Reset form ── */
function resetForm() {
  bookingForm.reset();
  bookingForm.style.display = '';
  bookingSuccess.classList.remove('visible');
  const submitBtn = bookingForm.querySelector('button[type="submit"]');
  submitBtn.textContent = 'Send booking request';
  submitBtn.disabled = false;
  document.getElementById('booking').scrollIntoView({ behavior: 'smooth' });
}

/* ── Active nav link on scroll ── */
const sections = document.querySelectorAll('section[id], footer[id]');
const navAnchors = document.querySelectorAll('.nav-links a');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navAnchors.forEach(a => {
        a.style.color = '';
        a.style.fontWeight = '';
      });
      const active = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
      if (active && !active.classList.contains('book-cta')) {
        active.style.color = 'var(--forest)';
        active.style.fontWeight = '500';
      }
    }
  });
}, { threshold: 0.4 });

document.querySelectorAll('section[id]').forEach(s => sectionObserver.observe(s));
