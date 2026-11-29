/**
 * Happenstance — Admin / Host Desk Dashboard Logic
 */
document.addEventListener('DOMContentLoaded', () => {
  const webAppUrl = (window.HAPPENSTANCE_CONFIG && window.HAPPENSTANCE_CONFIG.GOOGLE_SHEET_WEBAPP_URL) || '';
  const isDemoMode = !webAppUrl || webAppUrl === 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL';
  const DEMO_PASSCODE = 'happenstance2026';

  const gateEl = document.getElementById('admin-gate');
  const dashboardEl = document.getElementById('admin-dashboard');
  const loginForm = document.getElementById('admin-login-form');
  const passcodeInput = document.getElementById('admin-passcode');
  const loginBtn = document.getElementById('login-btn');
  const loginStatus = document.getElementById('login-status');
  const logoutBtn = document.getElementById('logout-btn');

  const demoBanner = document.getElementById('demo-banner');
  const dashboardStatus = document.getElementById('dashboard-status');
  const tbody = document.getElementById('reservations-tbody');

  const metricTotal = document.getElementById('metric-total');
  const metricGuests = document.getElementById('metric-guests');
  const metricPending = document.getElementById('metric-pending');
  const metricConfirmed = document.getElementById('metric-confirmed');

  const filterSearch = document.getElementById('filter-search');
  const filterDate = document.getElementById('filter-date');
  const filterStatus = document.getElementById('filter-status');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const refreshBtn = document.getElementById('refresh-btn');
  const exportCsvBtn = document.getElementById('export-csv-btn');

  let adminKey = sessionStorage.getItem('happenstance_admin_key') || '';
  let allReservations = [];

  const SAMPLE_RESERVATIONS = [
    {
      rowIndex: 2,
      timestamp: new Date().toISOString(),
      name: 'Rhea Deshmukh',
      phone: '+91 98201 44510',
      email: 'rhea.d@example.com',
      preferredDate: '2026-12-01',
      preferredTime: '8:00 PM',
      guests: 4,
      seatingPreference: 'The Canopy Garden (Outdoor)',
      otherInfo: 'Anniversary dinner, 1 vegetarian guest',
      status: 'Confirmed',
    },
    {
      rowIndex: 3,
      timestamp: new Date().toISOString(),
      name: 'Kabir Malhotra',
      phone: '+91 98192 77320',
      email: 'kabir.m@example.com',
      preferredDate: '2026-12-02',
      preferredTime: '1:00 PM',
      guests: 2,
      seatingPreference: 'Main Dining Room (Indoor)',
      otherInfo: 'No shellfish allergy',
      status: 'Pending',
    },
    {
      rowIndex: 4,
      timestamp: new Date().toISOString(),
      name: 'Ananya Nair',
      phone: '+91 99204 11890',
      email: 'ananya.nair@example.com',
      preferredDate: '2026-12-06',
      preferredTime: '12:30 PM (Sunday Brunch)',
      guests: 6,
      seatingPreference: "Chef's Table (7 days ahead)",
      otherInfo: "Interested in Chef's Tasting Menu for 6",
      status: 'Pending',
    },
  ];

  function setStatus(el, message, type) {
    el.textContent = message;
    el.className = message ? `form-status ${type === 'success' ? 'is-success' : 'is-error'}` : 'form-status';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function updateMetrics(rows) {
    metricTotal.textContent = rows.length;
    metricGuests.textContent = rows.reduce((sum, r) => sum + (Number(r.guests) || 0), 0);
    metricPending.textContent = rows.filter((r) => r.status === 'Pending').length;
    metricConfirmed.textContent = rows.filter((r) => r.status === 'Confirmed').length;
  }

  function getFilteredReservations() {
    const query = filterSearch.value.trim().toLowerCase();
    const dateVal = filterDate.value;
    const statusVal = filterStatus.value;

    return allReservations.filter((r) => {
      const matchesQuery =
        !query ||
        r.name.toLowerCase().includes(query) ||
        r.phone.toLowerCase().includes(query) ||
        r.email.toLowerCase().includes(query) ||
        r.seatingPreference.toLowerCase().includes(query) ||
        r.otherInfo.toLowerCase().includes(query);

      const matchesDate = !dateVal || r.preferredDate.startsWith(dateVal);
      const matchesStatus = statusVal === 'all' || r.status === statusVal;

      return matchesQuery && matchesDate && matchesStatus;
    });
  }

  function renderTable() {
    const filtered = getFilteredReservations();
    updateMetrics(filtered);

    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No reservations match the current filters.</td></tr>';
      return;
    }

    const statuses = ['Pending', 'Confirmed', 'Seated', 'Cancelled'];

    tbody.innerHTML = filtered
      .map((r) => {
        const options = statuses
          .map((s) => `<option value="${s}" ${r.status === s ? 'selected' : ''}>${s}</option>`)
          .join('');

        return `
          <tr>
            <td>
              <div class="cell-primary">${escapeHtml(r.preferredDate || '—')}</div>
              <div class="cell-sub">${escapeHtml(r.preferredTime || '—')}</div>
            </td>
            <td>
              <div class="cell-primary">${escapeHtml(r.name)}</div>
            </td>
            <td>
              <div class="cell-primary">${escapeHtml(r.phone)}</div>
              <div class="cell-sub">${escapeHtml(r.email)}</div>
            </td>
            <td><strong>${escapeHtml(r.guests)}</strong></td>
            <td>${escapeHtml(r.seatingPreference)}</td>
            <td class="notes-cell">${escapeHtml(r.otherInfo || '—')}</td>
            <td>
              <select
                class="status-select status-${escapeHtml(r.status.toLowerCase())}"
                data-row="${r.rowIndex}"
                aria-label="Status for ${escapeHtml(r.name)}"
              >
                ${options}
              </select>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadReservations(key) {
    setStatus(dashboardStatus, '', 'success');

    if (isDemoMode) {
      if (key !== DEMO_PASSCODE) {
        throw new Error('Invalid admin passcode.');
      }
      demoBanner.classList.remove('is-hidden');
      const DEMO_KEY = 'happenstance_demo_reservations';
      const stored = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]');
      allReservations = [...stored, ...SAMPLE_RESERVATIONS.map((item) => ({ ...item }))];
      renderTable();
      return;
    }

    demoBanner.classList.add('is-hidden');
    const url = `${webAppUrl}?key=${encodeURIComponent(key)}`;
    const response = await fetch(url);
    const result = await response.json();

    if (result.status !== 'success') {
      throw new Error(result.message || 'Unable to fetch reservations.');
    }

    allReservations = result.reservations || [];
    renderTable();
  }

  async function handleStatusChange(rowIndex, newStatus, selectEl) {
    const target = allReservations.find((r) => r.rowIndex === rowIndex);
    const prevStatus = target ? target.status : 'Pending';

    if (isDemoMode) {
      if (target) target.status = newStatus;
      const DEMO_KEY = 'happenstance_demo_reservations';
      const stored = JSON.parse(localStorage.getItem(DEMO_KEY) || '[]');
      const storedTarget = stored.find((r) => r.rowIndex === rowIndex);
      if (storedTarget) {
        storedTarget.status = newStatus;
        localStorage.setItem(DEMO_KEY, JSON.stringify(stored));
      }
      renderTable();
      setStatus(dashboardStatus, `Preview: updated ${target ? target.name : 'booking'} to ${newStatus}.`, 'success');
      return;
    }

    selectEl.disabled = true;
    try {
      const response = await fetch(webAppUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'updateStatus',
          adminKey,
          rowIndex,
          status: newStatus,
        }),
      });
      const result = await response.json();
      if (result.status !== 'success') {
        throw new Error(result.message || 'Status update failed.');
      }
      if (target) target.status = newStatus;
      renderTable();
      setStatus(dashboardStatus, `Updated ${target ? target.name : 'booking'} to ${newStatus}.`, 'success');
    } catch (err) {
      selectEl.value = prevStatus;
      setStatus(dashboardStatus, err.message || 'Could not update status.', 'error');
    } finally {
      selectEl.disabled = false;
    }
  }

  function showDashboard() {
    gateEl.classList.add('is-hidden');
    dashboardEl.classList.remove('is-hidden');
    logoutBtn.classList.remove('is-hidden');
  }

  function showGate() {
    sessionStorage.removeItem('happenstance_admin_key');
    adminKey = '';
    dashboardEl.classList.add('is-hidden');
    logoutBtn.classList.add('is-hidden');
    gateEl.classList.remove('is-hidden');
    passcodeInput.value = '';
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      setStatus(loginStatus, '', 'success');
      const entered = passcodeInput.value.trim();
      if (!entered) return;

      loginBtn.disabled = true;
      loginBtn.textContent = 'Checking...';

      try {
        await loadReservations(entered);
        adminKey = entered;
        sessionStorage.setItem('happenstance_admin_key', entered);
        showDashboard();
      } catch (err) {
        setStatus(loginStatus, err.message || 'Unable to unlock host desk.', 'error');
      } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Unlock Host Desk';
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', showGate);
  }

  if (tbody) {
    tbody.addEventListener('change', (e) => {
      const select = e.target.closest('.status-select');
      if (!select) return;
      const rowIndex = Number(select.dataset.row);
      handleStatusChange(rowIndex, select.value, select);
    });
  }

  [filterSearch, filterDate, filterStatus].forEach((el) => {
    if (el) el.addEventListener('input', renderTable);
  });

  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener('click', () => {
      filterSearch.value = '';
      filterDate.value = '';
      filterStatus.value = 'all';
      renderTable();
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.textContent = 'Refreshing...';
      try {
        await loadReservations(adminKey);
        setStatus(dashboardStatus, 'Reservations synced.', 'success');
      } catch (err) {
        setStatus(dashboardStatus, err.message || 'Refresh failed.', 'error');
      } finally {
        refreshBtn.disabled = false;
        refreshBtn.textContent = 'Refresh';
      }
    });
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      const rows = getFilteredReservations();
      const headers = ['Date', 'Time', 'Name', 'Phone', 'Email', 'Guests', 'Seating', 'Notes', 'Status'];
      const csvLines = [
        headers.join(','),
        ...rows.map((r) =>
          [r.preferredDate, r.preferredTime, r.name, r.phone, r.email, r.guests, r.seatingPreference, r.otherInfo, r.status]
            .map((val) => `"${String(val || '').replace(/"/g, '""')}"`)
            .join(',')
        ),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `happenstance-reservations-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // Auto-unlock if passcode already in sessionStorage
  if (adminKey) {
    loadReservations(adminKey)
      .then(showDashboard)
      .catch(showGate);
  }
});
