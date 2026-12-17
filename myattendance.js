/* ============================================================
   ENVIROTERM ATTENDIFY EMPLOYEE — MY ATTENDANCE
   ------------------------------------------------------------
   DATA SOURCE
      localStorage → attendifyAttendance

   EMPLOYEE SESSION
      sessionStorage → attendifyCurrentUser

   This page displays only the attendance records belonging
   to the currently logged-in employee.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* ============================================================
       AUTHENTICATION / SESSION
       ============================================================ */

  const storedUser = sessionStorage.getItem('attendifyCurrentUser');

  if (!storedUser) {
    window.location.href = 'index.html';
    return;
  }

  let employee;

  try {
    employee = JSON.parse(storedUser);
  } catch (error) {
    console.error('Unable to read employee session:', error);

    sessionStorage.removeItem('attendifyCurrentUser');
    window.location.href = 'index.html';
    return;
  }

  if (!employee || !employee.employeeId || !employee.firstName) {
    sessionStorage.removeItem('attendifyCurrentUser');
    window.location.href = 'index.html';
    return;
  }

  /* ============================================================
       ELEMENTS
       ============================================================ */

  const headerEmployeeName = document.getElementById('headerEmployeeName');

  const headerAvatar = document.getElementById('headerAvatar');

  const currentDate = document.getElementById('currentDate');

  /* Statistics */
  const presentCount = document.getElementById('presentCount');

  const lateCount = document.getElementById('lateCount');

  const absentCount = document.getElementById('absentCount');

  const workHoursCount = document.getElementById('workHoursCount');

  /* Filters */
  const monthFilter = document.getElementById('monthFilter');

  const statusFilter = document.getElementById('statusFilter');

  /* Table */
  const tableBody = document.getElementById('attendanceTableBody');

  const emptyState = document.getElementById('attendanceEmptyState');

  const recordCount = document.getElementById('recordCount');

  const paginationInfo = document.getElementById('paginationInfo');

  /* Navigation */
  const logoutButton = document.getElementById('logoutButton');

  const mobileMenuButton = document.getElementById('mobileMenuButton');

  const sidebar = document.getElementById('sidebar');

  const sidebarOverlay = document.getElementById('sidebarOverlay');

  /* ============================================================
       EMPLOYEE INFORMATION
       ============================================================ */

  const fullName = [employee.firstName, employee.lastName]
    .filter(Boolean)
    .join(' ');

  if (headerEmployeeName) {
    headerEmployeeName.textContent = fullName;
  }

  /* ============================================================
       EMPLOYEE AVATAR
       ============================================================ */

  if (headerAvatar) {
    const firstInitial = employee.firstName ? employee.firstName.charAt(0) : '';

    const lastInitial = employee.lastName ? employee.lastName.charAt(0) : '';

    headerAvatar.textContent = (firstInitial + lastInitial).toUpperCase();
  }

  /* ============================================================
       CURRENT DATE
       ============================================================ */

  if (currentDate) {
    const today = new Date();

    currentDate.textContent = today.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /* ============================================================
       DATA
       ============================================================ */

  function getAttendanceRecords() {
    const stored = localStorage.getItem('attendifyAttendance');

    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to load attendance records:', error);

      return [];
    }
  }

  /* ============================================================
       GET CURRENT EMPLOYEE RECORDS
       ============================================================ */

  function getMyAttendanceRecords() {
    const employeeId = String(employee.employeeId).trim().toLowerCase();

    return getAttendanceRecords().filter((record) => {
      const recordEmployeeId = String(record.employeeId || '')
        .trim()
        .toLowerCase();

      return recordEmployeeId === employeeId;
    });
  }

  /* ============================================================
       STATUS HELPERS
       ============================================================ */

  function getAttendanceStatus(record) {
    return record.status || record.attendanceStatus || 'Present';
  }

  function getVerificationStatus(record) {
    return (
      record.verificationStatus || record.verification?.status || 'Pending'
    );
  }

  /* ============================================================
       DATE HELPERS
       ============================================================ */

  function getTodayString() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, '0');

    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  function formatDate(dateString) {
    if (!dateString) {
      return '—';
    }

    const parts = String(dateString).split('-');

    if (parts.length !== 3) {
      return dateString;
    }

    const date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /* ============================================================
       TIME HELPERS
       ------------------------------------------------------------
       Prevents duplicate AM / PM formatting.
       ============================================================ */

  function formatTime(timeString) {
    if (!timeString) {
      return '—';
    }

    const value = String(timeString).trim();

    /* Already formatted with AM / PM */
    if (/[ap]m$/i.test(value)) {
      return value;
    }

    const parts = value.split(':');

    if (parts.length < 2) {
      return value;
    }

    let hours = Number(parts[0]);

    const minutes = parts[1];

    if (Number.isNaN(hours)) {
      return value;
    }

    const period = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;

    if (hours === 0) {
      hours = 12;
    }

    return `${hours}:${minutes} ${period}`;
  }

  /* ============================================================
       TIME TO MINUTES
       ============================================================ */

  function timeToMinutes(timeString) {
    if (!timeString) {
      return null;
    }

    const value = String(timeString).trim().toUpperCase();

    /* ----------------------------------------------------------
         12-HOUR FORMAT
         Example: 8:03 AM
         ---------------------------------------------------------- */

    const twelveHourMatch = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);

    if (twelveHourMatch) {
      let hours = Number(twelveHourMatch[1]);

      const minutes = Number(twelveHourMatch[2]);

      const period = twelveHourMatch[3];

      if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        return null;
      }

      if (hours === 12) {
        hours = 0;
      }

      if (period === 'PM') {
        hours += 12;
      }

      return hours * 60 + minutes;
    }

    /* ----------------------------------------------------------
         24-HOUR FORMAT
         Example: 08:03
         ---------------------------------------------------------- */

    const twentyFourHourMatch = value.match(/^(\d{1,2}):(\d{2})$/);

    if (twentyFourHourMatch) {
      const hours = Number(twentyFourHourMatch[1]);

      const minutes = Number(twentyFourHourMatch[2]);

      if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        return null;
      }

      return hours * 60 + minutes;
    }

    return null;
  }

  /* ============================================================
       WORK HOURS
       ============================================================ */

  function getWorkMinutes(record) {
    if (!record.timeIn || !record.timeOut) {
      return 0;
    }

    const timeIn = timeToMinutes(record.timeIn);

    const timeOut = timeToMinutes(record.timeOut);

    if (timeIn === null || timeOut === null) {
      return 0;
    }

    let difference = timeOut - timeIn;

    /*
     * Handles overnight records.
     * Example:
     * 10:00 PM → 6:00 AM
     */
    if (difference < 0) {
      difference += 24 * 60;
    }

    return difference;
  }

  function formatWorkMinutes(minutes) {
    if (!minutes || minutes <= 0) {
      return '0h 00m';
    }

    const hours = Math.floor(minutes / 60);

    const remainingMinutes = minutes % 60;

    return `${hours}h ${String(remainingMinutes).padStart(2, '0')}m`;
  }

  /* ============================================================
       STATUS NORMALIZATION
       ============================================================ */

  function normalizeStatus(value) {
    return String(value || '')
      .trim()
      .toLowerCase();
  }

  /* ============================================================
       STATISTICS
       ============================================================ */

  function updateStatistics(records) {
    let present = 0;
    let late = 0;
    let absent = 0;
    let totalWorkMinutes = 0;

    records.forEach((record) => {
      const attendanceStatus = normalizeStatus(getAttendanceStatus(record));

      if (attendanceStatus === 'present') {
        present++;
      }

      if (attendanceStatus === 'late') {
        late++;
      }

      if (attendanceStatus === 'absent') {
        absent++;
      }

      /*
       * Only completed attendance records
       * contribute to total work hours.
       */
      if (record.timeIn && record.timeOut) {
        totalWorkMinutes += getWorkMinutes(record);
      }
    });

    if (presentCount) {
      presentCount.textContent = present;
    }

    if (lateCount) {
      lateCount.textContent = late;
    }

    if (absentCount) {
      absentCount.textContent = absent;
    }

    if (workHoursCount) {
      workHoursCount.textContent = formatWorkMinutes(totalWorkMinutes);
    }
  }

  /* ============================================================
       MONTH FILTER
       ============================================================ */

  function populateMonthFilter(records) {
    if (!monthFilter) {
      return;
    }

    const currentValue = monthFilter.value;

    const months = [
      ...new Set(
        records
          .map((record) => {
            if (!record.date) {
              return null;
            }

            return String(record.date).slice(0, 7);
          })
          .filter(Boolean)
      ),
    ]
      .sort()
      .reverse();

    monthFilter.innerHTML = '';

    const allOption = document.createElement('option');

    allOption.value = 'all';
    allOption.textContent = 'All months';

    monthFilter.appendChild(allOption);

    months.forEach((month) => {
      const option = document.createElement('option');

      option.value = month;

      const parts = month.split('-');

      if (parts.length === 2) {
        const date = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);

        option.textContent = date.toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        });
      } else {
        option.textContent = month;
      }

      monthFilter.appendChild(option);
    });

    /*
     * Preserve the selected filter if it
     * still exists.
     */
    const matchingOption = [...monthFilter.options].find(
      (option) => option.value === currentValue
    );

    if (matchingOption) {
      monthFilter.value = currentValue;
    } else {
      monthFilter.value = 'all';
    }
  }

  /* ============================================================
       FILTER RECORDS
       ============================================================ */

  function getFilteredRecords(records) {
    const selectedMonth = monthFilter ? monthFilter.value : 'all';

    const selectedStatus = statusFilter ? statusFilter.value : 'all';

    return records.filter((record) => {
      /* --------------------------------------------------------
           MONTH
           -------------------------------------------------------- */

      const recordMonth = record.date ? String(record.date).slice(0, 7) : '';

      const monthMatches =
        selectedMonth === 'all' || recordMonth === selectedMonth;

      if (!monthMatches) {
        return false;
      }

      /* --------------------------------------------------------
           STATUS
           -------------------------------------------------------- */

      if (selectedStatus && selectedStatus !== 'all') {
        const attendanceStatus = normalizeStatus(getAttendanceStatus(record));

        const verificationStatus = normalizeStatus(
          getVerificationStatus(record)
        );

        /*
         * The filter understands both
         * attendance status and verification
         * status.
         */
        const statusMatches =
          attendanceStatus === selectedStatus ||
          verificationStatus === selectedStatus;

        if (!statusMatches) {
          return false;
        }
      }

      return true;
    });
  }

  /* ============================================================
       HTML ESCAPING
       ============================================================ */

  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ============================================================
       BADGE CLASS
       ============================================================ */

  function getVerificationBadgeClass(status) {
    const normalized = normalizeStatus(status);

    if (normalized === 'approved') {
      return 'verified';
    }

    if (normalized === 'rejected') {
      return 'rejected';
    }

    return 'pending';
  }

  function getStatusBadgeClass(status) {
    const normalized = normalizeStatus(status);

    if (normalized === 'late') {
      return 'late';
    }

    if (normalized === 'absent') {
      return 'absent';
    }

    if (normalized === 'rejected') {
      return 'rejected';
    }

    return 'approved';
  }

  /* ============================================================
       RENDER TABLE
       ============================================================ */

  function renderTable(records) {
    const filteredRecords = getFilteredRecords(records);

    /* ----------------------------------------------------------
         SORT NEWEST FIRST
         ---------------------------------------------------------- */

    filteredRecords.sort((a, b) => {
      const dateA = `${a.date || ''} ${a.timeIn || ''}`;

      const dateB = `${b.date || ''} ${b.timeIn || ''}`;

      return dateB.localeCompare(dateA);
    });

    if (tableBody) {
      tableBody.innerHTML = '';
    }

    /* ----------------------------------------------------------
         EMPTY STATE
         ---------------------------------------------------------- */

    if (!filteredRecords.length) {
      if (emptyState) {
        emptyState.style.display = 'flex';
      }

      if (tableBody) {
        tableBody.classList.add('is-empty');
      }

      if (recordCount) {
        recordCount.textContent = '0 records';
      }

      if (paginationInfo) {
        paginationInfo.textContent = 'Showing 0 of 0 records';
      }

      return;
    }

    if (emptyState) {
      emptyState.style.display = 'none';
    }

    if (tableBody) {
      tableBody.classList.remove('is-empty');
    }

    /* ----------------------------------------------------------
         CREATE ROWS
         ---------------------------------------------------------- */

    filteredRecords.forEach((record) => {
      const attendanceStatus = getAttendanceStatus(record);

      const verificationStatus = getVerificationStatus(record);

      const workMinutes = getWorkMinutes(record);

      const formattedWorkHours =
        record.timeIn && record.timeOut ? formatWorkMinutes(workMinutes) : '—';

      const verificationClass = getVerificationBadgeClass(verificationStatus);

      const statusClass = getStatusBadgeClass(attendanceStatus);

      const row = document.createElement('tr');

      row.dataset.month = record.date ? String(record.date).slice(0, 7) : '';

      row.dataset.status = normalizeStatus(attendanceStatus);

      row.innerHTML = `
          <td>
            <strong>
              ${escapeHTML(formatDate(record.date))}
            </strong>
          </td>
  
          <td>
            ${escapeHTML(formatTime(record.timeIn))}
          </td>
  
          <td>
            ${escapeHTML(formatTime(record.timeOut))}
          </td>
  
          <td>
            ${escapeHTML(formattedWorkHours)}
          </td>
  
          <td>
            <span class="verification-badge ${verificationClass}">
              ${
                normalizeStatus(verificationStatus) === 'approved'
                  ? '✓ Verified'
                  : escapeHTML(verificationStatus)
              }
            </span>
          </td>
  
          <td>
            <span class="status-badge ${statusClass}">
              ${escapeHTML(attendanceStatus)}
            </span>
          </td>
        `;

      if (tableBody) {
        tableBody.appendChild(row);
      }
    });

    /* ----------------------------------------------------------
         RECORD COUNT
         ---------------------------------------------------------- */

    const count = filteredRecords.length;

    if (recordCount) {
      recordCount.textContent = `${count} ${
        count === 1 ? 'record' : 'records'
      }`;
    }

    if (paginationInfo) {
      paginationInfo.textContent = `Showing 1–${count} of ${count} records`;
    }
  }

  /* ============================================================
       REFRESH PAGE DATA
       ============================================================ */

  function refreshAttendancePage() {
    const records = getMyAttendanceRecords();

    /*
     * Rebuild the month list from actual
     * attendance data.
     */
    populateMonthFilter(records);

    /*
     * Calculate employee statistics.
     */
    updateStatistics(records);

    /*
     * Render filtered attendance history.
     */
    renderTable(records);
  }

  /* ============================================================
       FILTER EVENTS
       ============================================================ */

  if (monthFilter) {
    monthFilter.addEventListener('change', () => {
      renderTable(getMyAttendanceRecords());
    });
  }

  if (statusFilter) {
    statusFilter.addEventListener('change', () => {
      renderTable(getMyAttendanceRecords());
    });
  }

  /* ============================================================
       LOGOUT
       ============================================================ */

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      sessionStorage.removeItem('attendifyCurrentUser');

      window.location.href = 'index.html';
    });
  }

  /* ============================================================
       MOBILE SIDEBAR
       ============================================================ */

  if (mobileMenuButton && sidebar) {
    mobileMenuButton.addEventListener('click', () => {
      sidebar.classList.toggle('open');

      if (sidebarOverlay) {
        sidebarOverlay.classList.toggle('active');
      }
    });
  }

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      sidebarOverlay.classList.remove('active');
    });
  }

  /* ----------------------------------------------------------
       CLOSE SIDEBAR AFTER NAVIGATION
       ---------------------------------------------------------- */

  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      if (window.innerWidth <= 850 && sidebar) {
        sidebar.classList.remove('open');

        if (sidebarOverlay) {
          sidebarOverlay.classList.remove('active');
        }
      }
    });
  });

  /* ============================================================
       INITIALIZE
       ============================================================ */

  refreshAttendancePage();

  /* ============================================================
       OPTIONAL LIVE REFRESH
       ------------------------------------------------------------
       If Admin approves/rejects attendance in
       another browser tab/window, storage events
       can refresh this page automatically.
       ============================================================ */

  window.addEventListener('storage', (event) => {
    if (event.key === 'attendifyAttendance') {
      refreshAttendancePage();
    }
  });
});
