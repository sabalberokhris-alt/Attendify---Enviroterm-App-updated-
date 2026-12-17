/* ============================================================
   ENVIROTERM ATTENDIFY ADMIN — ATTENDANCE PAGE
   ------------------------------------------------------------
   FRONTEND PROTOTYPE

   DATA SOURCES
   ------------------------------------------------------------
   Employees:
      localStorage → attendifyAccounts

   Attendance:
      localStorage → attendifyAttendance

   BACKEND LATER
   ------------------------------------------------------------
   Replace localStorage reads with API/database requests.

   Example future endpoints:

      GET    /api/employees
      GET    /api/attendance
      GET    /api/attendance/:id
      PUT    /api/attendance/:id

   Employee relationship:

      attendance.employeeId
                ↓
         employees.id

   Do NOT duplicate employee master data unnecessarily
   inside attendance records once the backend exists.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* ============================================================
     ADMIN SESSION
     ============================================================ */

  const adminSession = sessionStorage.getItem('attendifyAdmin');

  if (!adminSession) {
    window.location.href = 'index.html';
    return;
  }

  let admin = {};

  try {
    admin = JSON.parse(adminSession);
  } catch (error) {
    console.error('Unable to read administrator session:', error);

    sessionStorage.removeItem('attendifyAdmin');

    window.location.href = 'index.html';

    return;
  }

  /* ============================================================
     ELEMENTS
     ============================================================ */

  const sidebar = document.getElementById('sidebar');

  const overlay = document.getElementById('sidebarOverlay');

  const mobileMenuButton = document.getElementById('mobileMenuButton');

  const logoutButton = document.getElementById('logoutButton');

  const headerAdminName = document.getElementById('headerAdminName');

  const headerAdminRole = document.getElementById('headerAdminRole');

  const adminAvatar = document.getElementById('adminAvatar');

  const currentDate = document.getElementById('currentDate');

  /* Summary */

  const totalRecords = document.getElementById('totalRecords');

  const presentCount = document.getElementById('presentCount');

  const pendingCount = document.getElementById('pendingCount');

  const lateCount = document.getElementById('lateCount');

  /* Filters */

  const attendanceSearch = document.getElementById('attendanceSearch');

  const dateFilter = document.getElementById('dateFilter');

  const statusFilter = document.getElementById('statusFilter');

  const clearFilters = document.getElementById('clearFilters');

  /* Table */

  const tableBody = document.getElementById('attendanceTableBody');

  const attendanceEmpty = document.getElementById('attendanceEmpty');

  const recordCount = document.getElementById('recordCount');

  const notificationDot = document.getElementById('notificationDot');

  /* ============================================================
     ADMIN PROFILE
     ============================================================ */

  const adminName =
    admin.name ||
    admin.fullName ||
    `${admin.firstName || ''} ${admin.lastName || ''}`.trim() ||
    admin.username ||
    'Administrator';

  const adminRole = admin.role || 'System Administrator';

  if (headerAdminName) {
    headerAdminName.textContent = adminName;
  }

  if (headerAdminRole) {
    headerAdminRole.textContent = adminRole;
  }

  if (adminAvatar) {
    const nameParts = adminName.trim().split(/\s+/).filter(Boolean);

    let initials = 'A';

    if (nameParts.length >= 2) {
      initials =
        nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0);
    } else if (nameParts.length === 1) {
      initials = nameParts[0].charAt(0);
    }

    adminAvatar.textContent = initials.toUpperCase();
  }

  /* ============================================================
     CURRENT DATE
     ============================================================ */

  if (currentDate) {
    const today = new Date();

    currentDate.textContent = today.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /* ============================================================
     MOBILE SIDEBAR
     ============================================================ */

  function openSidebar() {
    if (sidebar) {
      sidebar.classList.add('open');
    }

    if (overlay) {
      overlay.classList.add('active');
    }

    document.body.classList.add('sidebar-open');
  }

  function closeSidebar() {
    if (sidebar) {
      sidebar.classList.remove('open');
    }

    if (overlay) {
      overlay.classList.remove('active');
    }

    document.body.classList.remove('sidebar-open');
  }

  if (mobileMenuButton) {
    mobileMenuButton.addEventListener('click', () => {
      if (sidebar && sidebar.classList.contains('open')) {
        closeSidebar();
      } else {
        openSidebar();
      }
    });
  }

  if (overlay) {
    overlay.addEventListener('click', closeSidebar);
  }

  /* ============================================================
     LOGOUT
     ============================================================ */

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      sessionStorage.removeItem('attendifyAdmin');

      sessionStorage.removeItem('attendifyReviewAttendance');

      window.location.href = 'index.html';
    });
  }

  /* ============================================================
     EMPLOYEE ACCOUNTS
     ------------------------------------------------------------
     This is the important rebuild.

     The Attendance page now recognizes the same employee
     source used by admin.js:

        attendifyAccounts

     This keeps all admin pages synchronized.

     BACKEND LATER:
        Replace this with GET /api/employees
     ============================================================ */

  function getEmployeeAccounts() {
    const stored = localStorage.getItem('attendifyAccounts');

    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to load employee accounts:', error);

      return [];
    }
  }

  /* ============================================================
     ATTENDANCE RECORDS
     ------------------------------------------------------------
     BACKEND LATER:
        Replace with GET /api/attendance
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
     EMPLOYEE ID NORMALIZATION
     ============================================================ */

  function getEmployeeId(employee) {
    return (
      employee.employeeId ||
      employee.id ||
      employee.empId ||
      employee.employeeID ||
      ''
    );
  }

  /* ============================================================
     FIND EMPLOYEE ACCOUNT
     ------------------------------------------------------------
     Attendance records contain employeeId.

     We use that ID to locate the official employee account.
     ============================================================ */

  function findEmployee(employeeId) {
    if (!employeeId) {
      return null;
    }

    const normalizedId = String(employeeId).trim().toLowerCase();

    return (
      employeeAccounts.find((employee) => {
        const accountId = String(getEmployeeId(employee)).trim().toLowerCase();

        return accountId === normalizedId;
      }) || null
    );
  }

  /* ============================================================
     EMPLOYEE NAME
     ============================================================ */

  function getEmployeeName(employee) {
    if (!employee) {
      return '';
    }

    const firstName = employee.firstName || employee.firstname || '';

    const lastName = employee.lastName || employee.lastname || '';

    const combined = `${firstName} ${lastName}`.trim();

    if (combined) {
      return combined;
    }

    return employee.fullName || employee.name || '';
  }

  /* ============================================================
     GET DISPLAY NAME FOR ATTENDANCE RECORD
     ------------------------------------------------------------
     Priority:

     1. Official employee account
     2. Stored attendance name
     3. Employee ID fallback
     ============================================================ */

  function getAttendanceEmployeeName(record) {
    const employee = findEmployee(record.employeeId);

    if (employee) {
      const officialName = getEmployeeName(employee);

      if (officialName) {
        return officialName;
      }
    }

    const storedFirstName = record.firstName || record.employeeFirstName || '';

    const storedLastName = record.lastName || record.employeeLastName || '';

    const storedName = `${storedFirstName} ${storedLastName}`.trim();

    if (storedName) {
      return storedName;
    }

    return (
      record.employeeName ||
      record.name ||
      `Employee ${record.employeeId || ''}`
    ).trim();
  }

  /* ============================================================
     INITIALS
     ============================================================ */

  function getInitials(name) {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);

    if (!parts.length) {
      return 'E';
    }

    if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }

    return (
      parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    ).toUpperCase();
  }

  /* ============================================================
     TODAY STRING
     ============================================================ */

  function getTodayString() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, '0');

    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  /* ============================================================
     VERIFICATION STATUS
     ============================================================ */

  function getVerificationStatus(record) {
    if (record.verificationStatus) {
      return record.verificationStatus;
    }

    if (record.verification && record.verification.status) {
      return record.verification.status;
    }

    return 'Pending';
  }

  /* ============================================================
     ATTENDANCE STATUS
     ============================================================ */

  function getAttendanceStatus(record) {
    return record.status || record.attendanceStatus || 'Present';
  }

  /* ============================================================
     STATUS CLASS
     ============================================================ */

  function statusClass(status) {
    return String(status).toLowerCase().replace(/\s+/g, '-');
  }

  /* ============================================================
     SUMMARY
     ------------------------------------------------------------
     IMPORTANT:

     totalRecords = attendance records

     NOT employee count.

     The Admin Dashboard is responsible for the employee
     count.

     This page is responsible for attendance activity.
     ============================================================ */

  function updateSummary(records) {
    const todayString = getTodayString();

    const todayRecords = records.filter(
      (record) => record.date === todayString
    );

    const todayPresent = todayRecords.filter((record) => {
      const status = getAttendanceStatus(record);

      return status === 'Present' || status === 'Late';
    });

    const todayPending = todayRecords.filter(
      (record) => getVerificationStatus(record) === 'Pending'
    );

    const todayLate = todayRecords.filter(
      (record) => getAttendanceStatus(record) === 'Late'
    );

    if (totalRecords) {
      totalRecords.textContent = records.length;
    }

    if (presentCount) {
      presentCount.textContent = todayPresent.length;
    }

    if (pendingCount) {
      pendingCount.textContent = todayPending.length;
    }

    if (lateCount) {
      lateCount.textContent = todayLate.length;
    }

    /* Notification indicator */

    if (notificationDot) {
      notificationDot.style.display =
        todayPending.length > 0 ? 'block' : 'none';
    }
  }

  /* ============================================================
     FILTER RECORDS
     ============================================================ */

  function filterRecords(records) {
    const search = attendanceSearch
      ? attendanceSearch.value.trim().toLowerCase()
      : '';

    const selectedDate = dateFilter ? dateFilter.value : '';

    const selectedStatus = statusFilter ? statusFilter.value : 'all';

    return records.filter((record) => {
      /* --------------------------------------------
           EMPLOYEE INFORMATION
           -------------------------------------------- */

      const employee = findEmployee(record.employeeId);

      const employeeName = getAttendanceEmployeeName(record).toLowerCase();

      const employeeId = String(
        record.employeeId || getEmployeeId(employee) || ''
      ).toLowerCase();

      const department = employee
        ? String(
            employee.department ||
              employee.departmentName ||
              employee.dept ||
              ''
          ).toLowerCase()
        : '';

      /* --------------------------------------------
           SEARCH

           Search by:
           - employee name
           - employee ID
           - department
           -------------------------------------------- */

      const matchesSearch =
        !search ||
        employeeName.includes(search) ||
        employeeId.includes(search) ||
        department.includes(search);

      /* --------------------------------------------
           DATE
           -------------------------------------------- */

      const matchesDate = !selectedDate || record.date === selectedDate;

      /* --------------------------------------------
           STATUS
           -------------------------------------------- */

      const attendanceStatus = getAttendanceStatus(record);

      const verificationStatus = getVerificationStatus(record);

      let matchesStatus = true;

      if (selectedStatus && selectedStatus !== 'all') {
        matchesStatus =
          attendanceStatus === selectedStatus ||
          verificationStatus === selectedStatus;
      }

      return matchesSearch && matchesDate && matchesStatus;
    });
  }

  /* ============================================================
     FORMAT DATE
     ============================================================ */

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
     RENDER TABLE
     ============================================================ */

  function renderTable() {
    const records = getAttendanceRecords();

    const filteredRecords = filterRecords(records);

    /* --------------------------------------------
       SORT NEWEST FIRST
       -------------------------------------------- */

    filteredRecords.sort((a, b) => {
      const dateA = `${a.date || ''} ${a.timeIn || ''}`;

      const dateB = `${b.date || ''} ${b.timeIn || ''}`;

      return dateB.localeCompare(dateA);
    });

    if (tableBody) {
      tableBody.innerHTML = '';
    }

    /* --------------------------------------------
       EMPTY STATE
       -------------------------------------------- */

    if (!filteredRecords.length) {
      if (attendanceEmpty) {
        attendanceEmpty.classList.add('visible');
      }

      if (recordCount) {
        recordCount.textContent = 'Showing 0 records';
      }

      return;
    }

    if (attendanceEmpty) {
      attendanceEmpty.classList.remove('visible');
    }

    /* --------------------------------------------
       TABLE ROWS
       -------------------------------------------- */

    filteredRecords.forEach((record) => {
      const employeeName = getAttendanceEmployeeName(record);

      const initials = getInitials(employeeName);

      const attendanceStatus = getAttendanceStatus(record);

      const verificationStatus = getVerificationStatus(record);

      const date = record.date ? formatDate(record.date) : '—';

      const timeIn = record.timeIn || '—';

      const timeOut = record.timeOut || '—';

      const row = document.createElement('tr');

      row.innerHTML = `

          <td>

            <div class="employee-cell">

              <div class="employee-avatar">
                ${escapeHTML(initials)}
              </div>

              <div class="employee-details">

                <strong>
                  ${escapeHTML(employeeName)}
                </strong>

                <span>
                  ID:
                  ${escapeHTML(record.employeeId || '—')}
                </span>

              </div>

            </div>

          </td>


          <td>
            ${escapeHTML(date)}
          </td>


          <td>

            <span class="time-value">
              ${escapeHTML(timeIn)}
            </span>

          </td>


          <td>

            ${
              timeOut === '—'
                ? `
                  <span class="time-muted">
                    —
                  </span>
                `
                : `
                  <span class="time-value">
                    ${escapeHTML(timeOut)}
                  </span>
                `
            }

          </td>


          <td>

            <span
              class="attendance-badge
              ${statusClass(attendanceStatus)}"
            >
              ${escapeHTML(attendanceStatus)}
            </span>

          </td>


          <td>

            <span
              class="verification-badge
              ${statusClass(verificationStatus)}"
            >
              ${escapeHTML(verificationStatus)}
            </span>

          </td>


          <td>

            <button
              type="button"
              class="view-button"
              data-id="${escapeHTML(record.id || '')}"
            >
              ${verificationStatus === 'Pending' ? 'Review' : 'View'}
            </button>

          </td>

        `;

      if (tableBody) {
        tableBody.appendChild(row);
      }
    });

    if (recordCount) {
      recordCount.textContent = `Showing ${filteredRecords.length} ${
        filteredRecords.length === 1 ? 'record' : 'records'
      }`;
    }

    /* --------------------------------------------
       ACTION BUTTONS
       -------------------------------------------- */

    if (tableBody) {
      tableBody.querySelectorAll('.view-button').forEach((button) => {
        button.addEventListener('click', () => {
          const recordId = button.dataset.id;

          if (!recordId) {
            return;
          }

          /*
           * BACKEND LATER:
           *
           * Instead of storing the selected
           * record in sessionStorage, we will
           * navigate using the attendance ID
           * and load the record from the API.
           */

          sessionStorage.setItem('attendifyReviewAttendance', recordId);

          window.location.href = 'admin-verification.html';
        });
      });
    }
  }

  /* ============================================================
     FILTER EVENTS
     ============================================================ */

  if (attendanceSearch) {
    attendanceSearch.addEventListener('input', renderTable);
  }

  if (dateFilter) {
    dateFilter.addEventListener('change', renderTable);
  }

  if (statusFilter) {
    statusFilter.addEventListener('change', renderTable);
  }

  if (clearFilters) {
    clearFilters.addEventListener('click', () => {
      if (attendanceSearch) {
        attendanceSearch.value = '';
      }

      if (dateFilter) {
        dateFilter.value = '';
      }

      if (statusFilter) {
        statusFilter.value = 'all';
      }

      renderTable();
    });
  }

  /* ============================================================
     NAVIGATION PLACEHOLDERS
     ------------------------------------------------------------
     Real navigation links are allowed to work normally.

     Only href="#" placeholders are blocked.
     ============================================================ */

  document.querySelectorAll('.sidebar-nav a[href="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
    });
  });

  /* ============================================================
     INITIAL DATA LOAD
     ============================================================ */

  /*
   * Employee accounts are loaded once for this page.
   *
   * If an employee registers while this page is open,
   * a refresh will reload the latest accounts.
   *
   * BACKEND LATER:
   * This becomes API data loaded asynchronously.
   */

  const employeeAccounts = getEmployeeAccounts();

  const attendanceRecords = getAttendanceRecords();

  updateSummary(attendanceRecords);

  renderTable();
});
