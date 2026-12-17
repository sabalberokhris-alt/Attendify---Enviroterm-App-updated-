/* =========================================================
   ENVIROTERM CORP - EMPLOYEE DASHBOARD
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  /* =====================================================
         GET LOGGED-IN EMPLOYEE
      ===================================================== */

  const storedUser = sessionStorage.getItem('attendifyCurrentUser');

  /*
   * If there is no active login session,
   * prevent access to the dashboard.
   */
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

  /* =====================================================
         VALIDATE SESSION
      ===================================================== */

  if (!employee || !employee.employeeId || !employee.firstName) {
    sessionStorage.removeItem('attendifyCurrentUser');

    window.location.href = 'index.html';
    return;
  }

  /* =====================================================
         EMPLOYEE INFORMATION
      ===================================================== */

  const fullName = [employee.firstName, employee.lastName]
    .filter(Boolean)
    .join(' ');

  /* =====================================================
         HEADER EMPLOYEE NAME
      ===================================================== */

  const headerEmployeeName = document.getElementById('headerEmployeeName');

  if (headerEmployeeName) {
    headerEmployeeName.textContent = fullName;
  }

  /* =====================================================
         WELCOME NAME
      ===================================================== */

  const welcomeName = document.getElementById('welcomeName');

  if (welcomeName) {
    welcomeName.textContent = employee.firstName;
  }

  /* =====================================================
         CURRENT DATE
      ===================================================== */

  const currentDate = document.getElementById('currentDate');

  if (currentDate) {
    currentDate.textContent = formatDisplayDate(getTodayString());
  }

  /* =====================================================
         ATTENDANCE ELEMENTS
      ===================================================== */

  const attendanceTitle = document.getElementById('attendanceTitle');

  const attendanceDescription = document.getElementById(
    'attendanceDescription'
  );

  const timeInButton = document.getElementById('timeInButton');

  const timeInValue = document.getElementById('timeInValue');

  const timeInStatus = document.getElementById('timeInStatus');

  const timeOutValue = document.getElementById('timeOutValue');

  const verificationValue = document.getElementById('verificationValue');

  const verificationSubtext = document.getElementById('verificationSubtext');

  const locationValue = document.getElementById('locationValue');

  const attendanceTableBody = document.getElementById('attendanceTableBody');

  /* =====================================================
         LOAD ATTENDANCE RECORDS
      ===================================================== */

  function getAttendanceRecords() {
    const storedAttendance = localStorage.getItem('attendifyAttendance');

    if (!storedAttendance) {
      return [];
    }

    try {
      const records = JSON.parse(storedAttendance);

      return Array.isArray(records) ? records : [];
    } catch (error) {
      console.error('Unable to read attendance records:', error);

      return [];
    }
  }

  /* =====================================================
         TODAY'S DATE
      ===================================================== */

  function getTodayString() {
    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, '0');

    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  /* =====================================================
         GET VERIFICATION STATUS
      ===================================================== */

  function getVerificationStatus(record) {
    if (record.verificationStatus) {
      return record.verificationStatus;
    }

    if (record.verification?.status) {
      return record.verification.status;
    }

    return 'Pending';
  }

  /* =====================================================
         GET ATTENDANCE STATUS
      ===================================================== */

  function getAttendanceStatus(record) {
    return record.status || 'Present';
  }

  /* =====================================================
         LOAD TODAY'S ATTENDANCE
      ===================================================== */

  function loadTodayAttendance() {
    const records = getAttendanceRecords();

    const today = getTodayString();

    /*
     * Only use attendance belonging to
     * the currently logged-in employee.
     */
    const employeeRecords = records.filter(
      (record) => String(record.employeeId) === String(employee.employeeId)
    );

    /*
     * Find today's record.
     *
     * If there are multiple records today,
     * use the newest one.
     */
    const todayRecords = employeeRecords
      .filter((record) => record.date === today)
      .sort((a, b) => {
        const dateA = `${a.date || ''} ${a.timeIn || ''}`;

        const dateB = `${b.date || ''} ${b.timeIn || ''}`;

        return dateB.localeCompare(dateA);
      });

    const todayRecord = todayRecords[0] || null;

    updateTodayUI(todayRecord);

    renderRecentAttendance(employeeRecords);
  }

  /* =====================================================
         UPDATE TODAY'S DASHBOARD
      ===================================================== */

  function updateTodayUI(record) {
    /*
     * No attendance submitted today
     */
    if (!record) {
      if (attendanceTitle) {
        attendanceTitle.textContent = "You haven't timed in yet";
      }

      if (attendanceDescription) {
        attendanceDescription.textContent =
          'Complete your attendance verification to record your time in.';
      }

      if (timeInButton) {
        timeInButton.disabled = false;
        timeInButton.style.display = '';
      }

      if (timeInValue) {
        timeInValue.textContent = '--:--';
      }

      if (timeInStatus) {
        timeInStatus.textContent = 'Not recorded';
      }

      if (timeOutValue) {
        timeOutValue.textContent = '--:--';
      }

      if (verificationValue) {
        verificationValue.textContent = 'Pending';
        verificationValue.className = 'summary-value summary-status pending';
      }

      if (verificationSubtext) {
        verificationSubtext.textContent = 'No submission today';
      }

      if (locationValue) {
        locationValue.textContent = 'Not checked';
      }

      return;
    }

    /* =================================================
           RECORD EXISTS
         ================================================= */

    const verificationStatus = getVerificationStatus(record);

    const attendanceStatus = getAttendanceStatus(record);

    /* =================================================
           TIME IN
         ================================================= */

    if (timeInValue) {
      timeInValue.textContent = formatTime(record.timeIn);
    }

    if (timeInStatus) {
      if (attendanceStatus === 'Late') {
        timeInStatus.textContent = 'Late arrival';
      } else {
        timeInStatus.textContent = 'Recorded';
      }
    }

    /* =================================================
           TIME OUT
         ================================================= */

    if (timeOutValue) {
      timeOutValue.textContent = record.timeOut
        ? formatTime(record.timeOut)
        : '--:--';
    }

    /* =================================================
           LOCATION
         ================================================= */

    if (locationValue) {
      if (record.location) {
        locationValue.textContent = 'Verified';
      } else {
        locationValue.textContent = 'Not checked';
      }
    }

    /* =================================================
           VERIFICATION
         ================================================= */

    updateVerificationUI(verificationStatus, record);

    /* =================================================
           ATTENDANCE HERO
         ================================================= */

    updateAttendanceHero(verificationStatus, attendanceStatus, record);

    /*
     * Attendance has already been submitted,
     * so prevent another Time In submission.
     */
    if (timeInButton) {
      timeInButton.disabled = true;
      timeInButton.style.display = 'none';
    }
  }

  /* =====================================================
         UPDATE VERIFICATION CARD
      ===================================================== */

  function updateVerificationUI(status, record) {
    if (!verificationValue) {
      return;
    }

    /*
     * Reset classes while preserving
     * the existing dashboard classes.
     */
    verificationValue.className = 'summary-value summary-status';

    switch (status) {
      case 'Approved':
        verificationValue.textContent = 'Approved';

        verificationValue.classList.add('approved');

        if (verificationSubtext) {
          verificationSubtext.textContent = 'Attendance verified';
        }

        break;

      case 'Rejected':
        verificationValue.textContent = 'Rejected';

        verificationValue.classList.add('rejected');

        if (verificationSubtext) {
          const remarks = record.verification?.remarks;

          verificationSubtext.textContent = remarks
            ? remarks
            : 'Attendance was rejected';
        }

        break;

      case 'Pending':
      default:
        verificationValue.textContent = 'Pending';

        verificationValue.classList.add('pending');

        if (verificationSubtext) {
          verificationSubtext.textContent = 'Awaiting administrator review';
        }

        break;
    }
  }

  /* =====================================================
         UPDATE ATTENDANCE HERO
      ===================================================== */

  function updateAttendanceHero(verificationStatus, attendanceStatus, record) {
    if (!attendanceTitle || !attendanceDescription) {
      return;
    }

    /*
     * APPROVED
     */
    if (verificationStatus === 'Approved') {
      attendanceTitle.textContent =
        attendanceStatus === 'Late'
          ? 'Your attendance was approved'
          : 'Your attendance is approved';

      attendanceDescription.textContent =
        'Your attendance submission has been reviewed and approved by an administrator.';

      return;
    }

    /*
     * REJECTED
     */
    if (verificationStatus === 'Rejected') {
      attendanceTitle.textContent = 'Your attendance was rejected';

      const remarks = record.verification?.remarks;

      attendanceDescription.textContent = remarks
        ? `Administrator remarks: ${remarks}`
        : 'Your attendance submission was rejected by an administrator.';

      return;
    }

    /*
     * PENDING
     */
    attendanceTitle.textContent = 'Attendance submitted';

    attendanceDescription.textContent =
      'Your attendance has been submitted and is awaiting administrator verification.';
  }

  /* =====================================================
         RECENT ATTENDANCE
      ===================================================== */

  function renderRecentAttendance(records) {
    if (!attendanceTableBody) {
      return;
    }

    attendanceTableBody.innerHTML = '';

    /*
     * Newest attendance first
     */
    const recentRecords = [...records]
      .sort((a, b) => {
        const dateA = `${a.date || ''} ${a.timeIn || ''}`;

        const dateB = `${b.date || ''} ${b.timeIn || ''}`;

        return dateB.localeCompare(dateA);
      })
      .slice(0, 5);

    /*
     * No records
     */
    if (recentRecords.length === 0) {
      const row = document.createElement('tr');

      row.innerHTML = `
          <td colspan="5" class="empty-attendance">
            No attendance records yet.
          </td>
        `;

      attendanceTableBody.appendChild(row);

      return;
    }

    recentRecords.forEach((record) => {
      const row = document.createElement('tr');

      const verificationStatus = getVerificationStatus(record);

      const attendanceStatus = getAttendanceStatus(record);

      const workHours = calculateWorkHours(record.timeIn, record.timeOut);

      row.innerHTML = `
          <td>
            <strong>
              ${formatDisplayDate(record.date)}
            </strong>
          </td>
  
          <td>
            ${formatTime(record.timeIn)}
          </td>
  
          <td>
            ${record.timeOut ? formatTime(record.timeOut) : '--:--'}
          </td>
  
          <td>
            ${workHours}
          </td>
  
          <td>
            <span class="status-badge ${getStatusClass(
              verificationStatus,
              attendanceStatus
            )}">
              ${verificationStatus}
            </span>
          </td>
        `;

      attendanceTableBody.appendChild(row);
    });
  }

  /* =====================================================
         STATUS CLASS
      ===================================================== */

  function getStatusClass(verificationStatus, attendanceStatus) {
    if (verificationStatus === 'Approved') {
      return 'approved';
    }

    if (verificationStatus === 'Rejected') {
      return 'rejected';
    }

    if (attendanceStatus === 'Late') {
      return 'late';
    }

    return 'pending';
  }

  /* =====================================================
         FORMAT DATE
      ===================================================== */

  function formatDisplayDate(dateString) {
    if (!dateString) {
      return '—';
    }

    const parts = dateString.split('-');

    if (parts.length !== 3) {
      return dateString;
    }

    const date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /* =====================================================
       FORMAT TIME
     ===================================================== */

  function formatTime(timeString) {
    if (!timeString) {
      return '--:--';
    }

    const value = String(timeString).trim();

    // Already formatted with AM/PM
    if (/[ap]m$/i.test(value)) {
      return value;
    }

    // Convert 24-hour HH:MM to 12-hour format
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

  /* =====================================================
         CALCULATE WORK HOURS
      ===================================================== */

  function calculateWorkHours(timeIn, timeOut) {
    if (!timeIn || !timeOut) {
      return '—';
    }

    const [inHour, inMinute] = timeIn.split(':').map(Number);

    const [outHour, outMinute] = timeOut.split(':').map(Number);

    const startMinutes = inHour * 60 + inMinute;

    const endMinutes = outHour * 60 + outMinute;

    const difference = endMinutes - startMinutes;

    if (difference <= 0) {
      return '—';
    }

    const hours = Math.floor(difference / 60);

    const minutes = difference % 60;

    return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  }

  /* =====================================================
         TIME IN BUTTON
      ===================================================== */

  if (timeInButton) {
    timeInButton.addEventListener('click', () => {
      window.location.href = 'verification.html';
    });
  }

  /* =====================================================
         LOGOUT
      ===================================================== */

  const logoutButton = document.getElementById('logoutButton');

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      sessionStorage.removeItem('attendifyCurrentUser');

      window.location.href = 'index.html';
    });
  }

  /* =====================================================
         MOBILE SIDEBAR
      ===================================================== */

  const mobileMenuButton = document.getElementById('mobileMenuButton');

  const sidebar = document.getElementById('sidebar');

  const sidebarOverlay = document.getElementById('sidebarOverlay');

  if (mobileMenuButton && sidebar) {
    mobileMenuButton.addEventListener('click', () => {
      sidebar.classList.toggle('active');

      if (sidebarOverlay) {
        sidebarOverlay.classList.toggle('active');
      }
    });
  }

  /* =====================================================
         CLOSE MOBILE SIDEBAR
      ===================================================== */

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => {
      sidebar.classList.remove('active');

      sidebarOverlay.classList.remove('active');
    });
  }

  /* =====================================================
         INITIAL LOAD
      ===================================================== */

  loadTodayAttendance();
});
