/**
 * Happenstance — Landing Page Interactions & Google Sheets Reservation Handler
 *
 * Configure your Google Apps Script Web App URL in config.js.
 * See README.md and google-apps-script.js for setup instructions.
 */
const GOOGLE_SHEET_WEBAPP_URL =
  (window.HAPPENSTANCE_CONFIG && window.HAPPENSTANCE_CONFIG.GOOGLE_SHEET_WEBAPP_URL) ||
  'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Navigation Toggle
  const navToggle = document.querySelector('.nav-toggle');
  const primaryNav = document.getElementById('primary-nav');

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        primaryNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // 2. Menu Category Filter Tabs
  const tabs = document.querySelectorAll('.menu-tab');
  const menuGroups = document.querySelectorAll('.menu-group');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const category = tab.dataset.category;

      tabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      menuGroups.forEach((group) => {
        const matches = category === 'all' || group.dataset.group === category;
        group.classList.toggle('is-hidden', !matches);
      });
    });
  });

  // 3. Reservation Form Setup & Validation
  const form = document.getElementById('reservation-form');
  const dateInput = document.getElementById('res-date');
  const submitBtn = document.getElementById('submit-btn');
  const statusEl = document.getElementById('form-status');

  if (dateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${yyyy}-${mm}-${dd}`;
  }

  function showStatus(message, type) {
    statusEl.textContent = message;
    statusEl.className = `form-status ${type === 'success' ? 'is-success' : 'is-error'}`;
  }

  function isMonday(dateStr) {
    if (!dateStr) return false;
    const [year, month, day] = dateStr.split('-').map(Number);
    const d = new Date(year, month - 1, day);
    return d.getDay() === 1;
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      statusEl.textContent = '';
      statusEl.className = 'form-status';

      const data = {
        name: form.name.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        preferredDate: form.preferredDate.value,
        preferredTime: form.preferredTime.value,
        guests: form.guests.value,
        seatingPreference: form.seatingPreference.value,
        otherInfo: form.otherInfo.value.trim(),
      };

      if (!data.name || !data.phone || !data.email || !data.preferredDate || !data.preferredTime || !data.guests) {
        showStatus('Please fill in all required fields before submitting.', 'error');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        showStatus('Please enter a valid email address.', 'error');
        return;
      }

      if (isMonday(data.preferredDate)) {
        showStatus('Happenstance is closed on Mondays. Please choose another day (Tuesday – Sunday).', 'error');
        return;
      }

      if (GOOGLE_SHEET_WEBAPP_URL === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL') {
        const DEMO_KEY = 'happenstance_demo_reservations';
        const existing = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]');
        existing.unshift({
          rowIndex: Date.now(),
          timestamp: new Date().toISOString(),
          name: data.name,
          phone: data.phone,
          email: data.email,
          preferredDate: data.preferredDate,
          preferredTime: data.preferredTime,
          guests: Number(data.guests),
          seatingPreference: data.seatingPreference,
          otherInfo: data.otherInfo,
          status: 'Pending',
        });
        localStorage.setItem(DEMO_KEY, JSON.stringify(existing));
        showStatus(
          `Thank you, ${data.name}. Your table request for ${data.guests} guest(s) on ${data.preferredDate} at ${data.preferredTime} is saved (Preview Mode — visible in Host Desk).`,
          'success'
        );
        form.reset();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving Reservation...';

      try {
        // Use text/plain to avoid CORS preflight with Google Apps Script Web Apps
        const response = await fetch(GOOGLE_SHEET_WEBAPP_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(data),
        });

        const result = await response.json();

        if (result.status === 'success') {
          showStatus(
            `Thank you, ${data.name}. Your table request for ${data.guests} guest(s) on ${data.preferredDate} at ${data.preferredTime} has been recorded.`,
            'success'
          );
          form.reset();
        } else {
          throw new Error(result.message || 'Unable to record reservation.');
        }
      } catch (err) {
        showStatus(
          'We could not reach the reservation sheet right now. Please email hello@happenstancepowai.in or try again.',
          'error'
        );
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Request Reservation';
      }
    });
  }
});
