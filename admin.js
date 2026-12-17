/* =========================================================
   EVIROTERM CORP. — ADMIN DASHBOARD
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  /* ========================================================
     ADMIN SESSION
  ======================================================== */

  const storedAdmin = sessionStorage.getItem('attendifyAdmin');

  if (!storedAdmin) {
    window.location.href = 'index.html';
    return;
  }

  let admin;

  try {
    admin = JSON.parse(storedAdmin);
  } catch (error) {
    console.error('Unable to read administrator session:', error);

    sessionStorage.removeItem('attendifyAdmin');

    window.location.href = 'index.html';

    return;
  }

  /* ========================================================
     ELEMENTS
  ======================================================== */

  const sidebar = document.getElementById('sidebar');

  const mobileMenuButton = document.getElementById('mobileMenuButton');

  const sidebarOverlay = document.getElementById('sidebarOverlay');

  const logoutButton = document.getElementById('logoutButton');

  const headerAdminName = document.getElementById('headerAdminName');

  const headerAdminRole = document.getElementById('headerAdminRole');

  const welcomeAdminName = document.getElementById('welcomeAdminName');

  const adminAvatar = document.getElementById('adminAvatar');

  const currentDate = document.getElementById('currentDate');

  /* ========================================================
     ADMIN INFORMATION
  ======================================================== */

  const fullName =
    `${admin.firstName || ''} ${admin.lastName || ''}`.trim() ||
    'System Administrator';

  const firstName = admin.firstName || 'Administrator';

  const role = admin.role || 'Administrator';

  if (headerAdminName) {
    headerAdminName.textContent = fullName;
  }

  if (headerAdminRole) {
    headerAdminRole.textContent = role;
  }

  if (welcomeAdminName) {
    welcomeAdminName.textContent = firstName;
  }

  if (adminAvatar) {
    const initials = `${(admin.firstName || 'S').charAt(0)}
       ${(admin.lastName || 'A').charAt(0)}`
      .replace(/\s/g, '')
      .toUpperCase();

    adminAvatar.textContent = initials;
  }

  /* ========================================================
     DATE
  ======================================================== */

  if (currentDate) {
    const today = new Date();

    currentDate.textContent = today.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /* ========================================================
     MOBILE SIDEBAR
  ======================================================== */

  if (mobileMenuButton) {
    mobileMenuButton.addEventListener('click', () => {
      sidebar.classList.add('open');

      sidebarOverlay.classList.add('active');
    });
  }

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', closeSidebar);
  }

  function closeSidebar() {
    sidebar.classList.remove('open');

    sidebarOverlay.classList.remove('active');
  }

  /* ========================================================
     LOGOUT
  ======================================================== */

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      sessionStorage.removeItem('attendifyAdmin');

      sessionStorage.removeItem('attendifyReviewAttendance');

      window.location.href = 'index.html';
    });
  }

  /* ========================================================
     DATA
  ======================================================== */

  const accounts = getAccounts();

  const attendance = getAttendance();

  /* ========================================================
     TODAY
  ======================================================== */

  const today = getTodayString();

  const todayAttendance = attendance.filter((record) => record.date === today);

  /* ========================================================
     STATISTICS
  ======================================================== */

  const totalEmployees = accounts.length;

  const presentToday = todayAttendance.filter(
    (record) => record.status === 'Present' || record.status === 'Late'
  ).length;

  const pendingToday = todayAttendance.filter(
    (record) => record.verificationStatus === 'Pending'
  ).length;

  const lateToday = todayAttendance.filter(
    (record) => record.status === 'Late'
  ).length;

  /* ========================================================
     UPDATE STAT CARDS
  ======================================================== */

  setText('totalEmployees', totalEmployees);

  setText('presentToday', presentToday);

  setText('pendingReview', pendingToday);

  setText('lateToday', lateToday);

  /* ========================================================
     PENDING COUNT
  ======================================================== */

  setText('pendingCount', `${pendingToday} pending`);

  /* ========================================================
     ATTENDANCE PROGRESS
  ======================================================== */

  const attendancePercentage =
    totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0;

  setText('attendancePercentage', `${attendancePercentage}%`);

  setText('attendancePresent', presentToday);

  setText('attendanceTotal', totalEmployees);

  const progress = document.getElementById('attendanceProgress');

  if (progress) {
    progress.style.width = `${Math.min(attendancePercentage, 100)}%`;
  }

  /* ========================================================
     VERIFICATION COUNTS
  ======================================================== */

  const approvedCount = todayAttendance.filter(
    (record) => record.verificationStatus === 'Approved'
  ).length;

  const rejectedCount = todayAttendance.filter(
    (record) => record.verificationStatus === 'Rejected'
  ).length;

  setText('approvedCount', approvedCount);

  setText('verificationPendingCount', pendingToday);

  setText('rejectedCount', rejectedCount);

  /* ========================================================
     RENDER PENDING
  ======================================================== */

  renderPendingAttendance(todayAttendance);

  /* ========================================================
     RENDER RECENT
  ======================================================== */

  renderRecentAttendance(attendance);

  /* ========================================================
     NOTIFICATION
  ======================================================== */

  const notificationDot = document.getElementById('notificationDot');

  if (notificationDot) {
    notificationDot.classList.toggle('hidden', pendingToday === 0);
  }

  /* ========================================================
     NAVIGATION PLACEHOLDERS
  ======================================================== */

  const attendanceNav = document.getElementById('attendanceNav');

  const employeesNav = document.getElementById('employeesNav');

  const schedulesNav = document.getElementById('schedulesNav');

  const reportsNav = document.getElementById('reportsNav');

  const settingsNav = document.getElementById('settingsNav');

  /* These pages will be connected later. */

  /* ========================================================
   NAVIGATION
======================================================== */

  if (attendanceNav) {
    attendanceNav.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'admin-attendance.html';
    });
  }

  if (employeesNav) {
    employeesNav.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'admin-employees.html';
    });
  }

  if (schedulesNav) {
    schedulesNav.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'admin-schedules.html';
    });
  }

  if (reportsNav) {
    reportsNav.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'admin-reports.html';
    });
  }

  if (settingsNav) {
    settingsNav.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'admin-settings.html';
    });
  }

  /* ========================================================
     FUNCTIONS
  ======================================================== */

  function getAccounts() {
    const stored = localStorage.getItem('attendifyAccounts');

    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to read employee accounts:', error);

      return [];
    }
  }

  function getAttendance() {
    const stored = localStorage.getItem('attendifyAttendance');

    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to read attendance records:', error);

      return [];
    }
  }

  function getTodayString() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, '0');

    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  function renderPendingAttendance(records) {
    const tbody = document.getElementById('pendingAttendanceBody');

    const emptyState = document.getElementById('pendingEmptyState');

    if (!tbody) {
      return;
    }

    tbody.innerHTML = '';

    const pending = records.filter(
      (record) => record.verificationStatus === 'Pending'
    );

    if (pending.length === 0) {
      if (emptyState) {
        emptyState.classList.add('visible');
      }

      return;
    }

    if (emptyState) {
      emptyState.classList.remove('visible');
    }

    pending.forEach((record) => {
      const row = document.createElement('tr');

      const fullName = `${record.firstName || ''}
         ${record.lastName || ''}`.trim();

      const initials = getInitials(record.firstName, record.lastName);

      const locationText = record.location ? 'Recorded' : 'Not recorded';

      row.innerHTML = `

        <td>

          <div class="employee-cell">

            <div class="employee-avatar">
              ${initials}
            </div>

            <div class="employee-details">

              <strong>
                ${escapeHTML(fullName || record.employeeId || 'Employee')}
              </strong>

              <span>
                ID: ${escapeHTML(record.employeeId || '—')}
              </span>

            </div>

          </div>

        </td>


        <td>
          ${formatDate(record.date)}
        </td>


        <td>
          ${record.timeIn || '—'}
        </td>


        <td>
          ${locationText}
        </td>


        <td>

          <span class="status-badge pending">
            Pending
          </span>

        </td>


        <td>

          <button
            type="button"
            class="review-button"
            data-review-id="${escapeHTML(record.id || '')}"
          >
            Review
          </button>

        </td>

      `;

      tbody.appendChild(row);
    });

    tbody.querySelectorAll('.review-button').forEach((button) => {
      button.addEventListener('click', () => {
        const reviewId = button.dataset.reviewId;

        if (!reviewId) {
          return;
        }

        sessionStorage.setItem('attendifyReviewAttendance', reviewId);
        window.location.href = 'admin-attendance-verify.html';
      });
    });
  }

  function renderRecentAttendance(records) {
    const tbody = document.getElementById('recentAttendanceBody');

    if (!tbody) {
      return;
    }

    tbody.innerHTML = '';

    const recent = [...records]
      .sort(
        (a, b) =>
          new Date(b.submittedAt || b.date) - new Date(a.submittedAt || a.date)
      )
      .slice(0, 5);

    if (recent.length === 0) {
      const row = document.createElement('tr');

      row.innerHTML = `

        <td
          colspan="5"
          style="
            text-align:center;
            padding:30px;
            color:#8b98a5;
          "
        >
          No attendance activity yet.
        </td>

      `;

      tbody.appendChild(row);

      return;
    }

    recent.forEach((record) => {
      const row = document.createElement('tr');

      const fullName = `${record.firstName || ''}
         ${record.lastName || ''}`.trim();

      const verification = record.verificationStatus || 'Pending';

      const statusClass = verification.toLowerCase();

      row.innerHTML = `

        <td>

          <strong>
            ${escapeHTML(fullName || record.employeeId || 'Employee')}
          </strong>

        </td>


        <td>
          ${formatDate(record.date)}
        </td>


        <td>
          ${record.timeIn || '—'}
        </td>


        <td>

          <span
            class="
              status-badge
              ${statusClass}
            "
          >
            ${escapeHTML(verification)}
          </span>

        </td>


        <td>

          <span
            class="
              status-badge
              ${getRecordStatusClass(record)}
          "
          >
            ${escapeHTML(record.status || 'Present')}
          </span>

        </td>

      `;

      tbody.appendChild(row);
    });
  }

  function getRecordStatusClass(record) {
    if (record.status === 'Late') {
      return 'late';
    }

    if (record.status === 'Absent') {
      return 'rejected';
    }

    return 'approved';
  }

  function formatDate(dateString) {
    if (!dateString) {
      return '—';
    }

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function getInitials(firstName, lastName) {
    const first = firstName ? firstName.charAt(0) : '';

    const last = lastName ? lastName.charAt(0) : '';

    return (`${first}${last}` || 'EM').toUpperCase();
  }

  function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
      element.textContent = value;
    }
  }

  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});
