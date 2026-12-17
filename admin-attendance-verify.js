/* ============================================================
   ATTENDIFY ADMIN — ATTENDANCE VERIFICATION
   File: admin-attendance-verify.js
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
  const mobileMenuButton = document.getElementById('mobileMenuButton');
  const sidebarOverlay = document.getElementById('sidebarOverlay');

  const logoutButton = document.getElementById('logoutButton');

  const headerAdminName = document.getElementById('headerAdminName');
  const headerAdminRole = document.getElementById('headerAdminRole');
  const adminAvatar = document.getElementById('adminAvatar');
  const currentDate = document.getElementById('currentDate');

  const backToAttendanceButton = document.getElementById(
    'backToAttendanceButton'
  );

  const cancelVerificationButton = document.getElementById(
    'cancelVerificationButton'
  );

  const verificationMessage = document.getElementById('verificationMessage');

  const verificationStatusBadge = document.getElementById(
    'verificationStatusBadge'
  );

  const decisionDescription = document.getElementById('decisionDescription');

  /* ============================================================
     EMPLOYEE ELEMENTS
  ============================================================ */

  const employeeAvatar = document.getElementById('employeeAvatar');

  const employeeName = document.getElementById('employeeName');

  const employeeEmail = document.getElementById('employeeEmail');

  const employeeId = document.getElementById('employeeId');

  const employeeDepartment = document.getElementById('employeeDepartment');

  const employeePosition = document.getElementById('employeePosition');

  /* ============================================================
     ATTENDANCE ELEMENTS
  ============================================================ */

  const attendanceRecordId = document.getElementById('attendanceRecordId');

  const attendanceDate = document.getElementById('attendanceDate');

  const attendanceTimeIn = document.getElementById('attendanceTimeIn');

  const attendanceTimeOut = document.getElementById('attendanceTimeOut');

  const attendanceStatus = document.getElementById('attendanceStatus');

  const attendanceSubmittedAt = document.getElementById(
    'attendanceSubmittedAt'
  );

  const locationStatus = document.getElementById('locationStatus');

  /* ============================================================
     SELFIE ELEMENTS
  ============================================================ */

  const attendanceSelfie = document.getElementById('attendanceSelfie');

  const selfiePlaceholder = document.getElementById('selfiePlaceholder');

  /* ============================================================
     LOCATION ELEMENTS
  ============================================================ */

  const locationStatusIcon = document.getElementById('locationStatusIcon');

  const locationStatusTitle = document.getElementById('locationStatusTitle');

  const locationStatusDescription = document.getElementById(
    'locationStatusDescription'
  );

  const locationLatitude = document.getElementById('locationLatitude');

  const locationLongitude = document.getElementById('locationLongitude');

  const locationAccuracy = document.getElementById('locationAccuracy');

  const locationCapturedAt = document.getElementById('locationCapturedAt');

  const locationMapButton = document.getElementById('locationMapButton');

  /* ============================================================
     REVIEW ELEMENTS
  ============================================================ */

  const reviewRemarks = document.getElementById('reviewRemarks');

  const remarksCounter = document.getElementById('remarksCounter');

  /* ============================================================
     ACTION BUTTONS
  ============================================================ */

  const approveAttendanceButton = document.getElementById(
    'approveAttendanceButton'
  );

  const rejectAttendanceButton = document.getElementById(
    'rejectAttendanceButton'
  );

  const finalApproveButton = document.getElementById('finalApproveButton');

  const finalRejectButton = document.getElementById('finalRejectButton');

  const actionBarTitle = document.getElementById('actionBarTitle');

  const actionBarDescription = document.getElementById('actionBarDescription');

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
    const nameParts = adminName.trim().split(/\s+/);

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
      month: 'long',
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

    if (sidebarOverlay) {
      sidebarOverlay.classList.add('active');
    }

    document.body.classList.add('sidebar-open');
  }

  function closeSidebar() {
    if (sidebar) {
      sidebar.classList.remove('open');
    }

    if (sidebarOverlay) {
      sidebarOverlay.classList.remove('active');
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

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', closeSidebar);
  }

  /* ============================================================
     NAVIGATION
  ============================================================ */

  const attendanceNav = document.getElementById('attendanceNav');

  const employeesNav = document.getElementById('employeesNav');

  const schedulesNav = document.getElementById('schedulesNav');

  const reportsNav = document.getElementById('reportsNav');

  const settingsNav = document.getElementById('settingsNav');

  if (attendanceNav) {
    attendanceNav.addEventListener('click', () => {
      window.location.href = 'admin-attendance.html';
    });
  }

  if (employeesNav) {
    employeesNav.addEventListener('click', () => {
      window.location.href = 'admin-employees.html';
    });
  }

  if (schedulesNav) {
    schedulesNav.addEventListener('click', () => {
      window.location.href = 'admin-schedules.html';
    });
  }

  if (reportsNav) {
    reportsNav.addEventListener('click', (event) => {
      if (reportsNav.getAttribute('href') === '#') {
        event.preventDefault();
      }
    });
  }

  if (settingsNav) {
    settingsNav.addEventListener('click', (event) => {
      if (settingsNav.getAttribute('href') === '#') {
        event.preventDefault();
      }
    });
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
     BACK TO ATTENDANCE
  ============================================================ */

  function goBackToAttendance() {
    window.location.href = 'admin-attendance.html';
  }

  if (backToAttendanceButton) {
    backToAttendanceButton.addEventListener('click', goBackToAttendance);
  }

  if (cancelVerificationButton) {
    cancelVerificationButton.addEventListener('click', goBackToAttendance);
  }

  /* ============================================================
     GET SELECTED ATTENDANCE RECORD
     
     CURRENT PROTOTYPE:
     The Attendance page stores the selected record ID in:

     sessionStorage:
     attendifyReviewAttendance

     BACKEND LATER:
     We will eventually use something like:

     /api/attendance/:id
  ============================================================ */

  const reviewAttendanceId = sessionStorage.getItem(
    'attendifyReviewAttendance'
  );

  if (!reviewAttendanceId) {
    showMessage('No attendance record was selected for review.', 'error');

    disableDecisionButtons();

    return;
  }

  /* ============================================================
     LOAD DATA
  ============================================================ */

  const accounts = getAccounts();
  const attendance = getAttendance();

  const record = attendance.find(
    (item) => String(item.id) === String(reviewAttendanceId)
  );

  if (!record) {
    showMessage('The selected attendance record could not be found.', 'error');

    disableDecisionButtons();

    return;
  }

  /* ============================================================
     EMPLOYEE LOOKUP
  ============================================================ */

  const account = accounts.find(
    (item) => String(item.employeeId) === String(record.employeeId)
  );

  /* ============================================================
     RENDER RECORD
  ============================================================ */

  renderRecord(record, account);

  /* ============================================================
     REMARK COUNTER
  ============================================================ */

  if (reviewRemarks && remarksCounter) {
    reviewRemarks.addEventListener('input', () => {
      remarksCounter.textContent = `${reviewRemarks.value.length} / 500`;
    });
  }

  /* ============================================================
     APPROVE BUTTONS
  ============================================================ */

  if (approveAttendanceButton) {
    approveAttendanceButton.addEventListener('click', () =>
      handleDecision('Approved')
    );
  }

  if (finalApproveButton) {
    finalApproveButton.addEventListener('click', () =>
      handleDecision('Approved')
    );
  }

  /* ============================================================
     REJECT BUTTONS
  ============================================================ */

  if (rejectAttendanceButton) {
    rejectAttendanceButton.addEventListener('click', () =>
      handleDecision('Rejected')
    );
  }

  if (finalRejectButton) {
    finalRejectButton.addEventListener('click', () =>
      handleDecision('Rejected')
    );
  }

  /* ============================================================
     FUNCTIONS
  ============================================================ */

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

  /* ============================================================
     RENDER RECORD
  ============================================================ */

  function renderRecord(record, account) {
    const firstName = account?.firstName || record.firstName || '';

    const lastName = account?.lastName || record.lastName || '';

    const fullName =
      `${firstName} ${lastName}`.trim() || record.employeeId || 'Employee';

    /* ----------------------------------------------------------
       EMPLOYEE
    ---------------------------------------------------------- */

    setText(employeeName, fullName);

    setText(
      employeeEmail,
      account?.email || record.email || 'No email available'
    );

    setText(employeeId, record.employeeId || '—');

    setText(
      employeeDepartment,
      account?.department || record.department || 'Unassigned'
    );

    setText(employeePosition, account?.position || record.position || '—');

    if (employeeAvatar) {
      employeeAvatar.textContent = getInitials(firstName, lastName);
    }

    /* ----------------------------------------------------------
       ATTENDANCE
    ---------------------------------------------------------- */

    setText(attendanceRecordId, record.id || '—');

    setText(attendanceDate, formatDate(record.date));

    setText(attendanceTimeIn, record.timeIn || '—');

    setText(attendanceTimeOut, record.timeOut || '—');

    setText(attendanceStatus, record.status || 'Present');

    setText(attendanceSubmittedAt, formatDateTime(record.submittedAt));

    setText(
      locationStatus,
      record.locationStatus || (record.location ? 'Recorded' : 'Not Available')
    );

    /* ----------------------------------------------------------
       VERIFICATION
    ---------------------------------------------------------- */

    const verificationStatus =
      record.verificationStatus || record.verification?.status || 'Pending';

    updateVerificationStatus(verificationStatus);

    /* ----------------------------------------------------------
       SELFIE
    ---------------------------------------------------------- */

    renderSelfie(record);

    /* ----------------------------------------------------------
       LOCATION
    ---------------------------------------------------------- */

    renderLocation(record);

    /* ----------------------------------------------------------
       EXISTING REMARKS
    ---------------------------------------------------------- */

    const existingRemarks =
      record.verification?.remarks ||
      record.reviewRemarks ||
      record.remarks ||
      '';

    if (reviewRemarks) {
      reviewRemarks.value = existingRemarks;

      if (remarksCounter) {
        remarksCounter.textContent = `${existingRemarks.length} / 500`;
      }
    }
  }

  /* ============================================================
     UPDATE VERIFICATION STATUS
  ============================================================ */

  function updateVerificationStatus(status) {
    const normalized = String(status || 'Pending').toLowerCase();

    if (verificationStatusBadge) {
      verificationStatusBadge.textContent = capitalize(status);

      verificationStatusBadge.className = 'verification-status-badge';

      if (normalized === 'approved') {
        verificationStatusBadge.classList.add('approved');
      } else if (normalized === 'rejected') {
        verificationStatusBadge.classList.add('rejected');
      } else {
        verificationStatusBadge.classList.add('pending');
      }
    }

    if (normalized === 'approved') {
      if (decisionDescription) {
        decisionDescription.textContent =
          'This attendance submission has been approved.';
      }

      if (actionBarTitle) {
        actionBarTitle.textContent = 'Attendance Approved';
      }

      if (actionBarDescription) {
        actionBarDescription.textContent =
          'This attendance record has already been verified.';
      }

      disableDecisionButtons();
    } else if (normalized === 'rejected') {
      if (decisionDescription) {
        decisionDescription.textContent =
          'This attendance submission has been rejected.';
      }

      if (actionBarTitle) {
        actionBarTitle.textContent = 'Attendance Rejected';
      }

      if (actionBarDescription) {
        actionBarDescription.textContent =
          'This attendance record has already been reviewed.';
      }

      disableDecisionButtons();
    } else {
      if (decisionDescription) {
        decisionDescription.textContent =
          'This attendance submission is waiting for administrator verification.';
      }

      if (actionBarTitle) {
        actionBarTitle.textContent = 'Attendance Pending Review';
      }

      if (actionBarDescription) {
        actionBarDescription.textContent =
          'Review the submitted evidence before making a decision.';
      }
    }
  }

  /* ============================================================
     RENDER SELFIE
  ============================================================ */

  function renderSelfie(record) {
    const selfie =
      record.selfie || record.photo || record.selfieImage || record.attachment;

    if (selfie && typeof selfie === 'string') {
      if (attendanceSelfie) {
        attendanceSelfie.src = selfie;

        attendanceSelfie.classList.remove('hidden');
      }

      if (selfiePlaceholder) {
        selfiePlaceholder.classList.add('hidden');
      }

      return;
    }

    if (attendanceSelfie) {
      attendanceSelfie.src = '';

      attendanceSelfie.classList.add('hidden');
    }

    if (selfiePlaceholder) {
      selfiePlaceholder.classList.remove('hidden');
    }
  }

  /* ============================================================
     RENDER LOCATION
  ============================================================ */

  function renderLocation(record) {
    const location = record.location;

    if (!location || typeof location !== 'object') {
      setText(locationStatus, 'Not Available');

      setText(locationLatitude, '—');

      setText(locationLongitude, '—');

      setText(locationAccuracy, '—');

      setText(locationCapturedAt, '—');

      if (locationStatusIcon) {
        locationStatusIcon.textContent = '!';
      }

      if (locationStatusTitle) {
        locationStatusTitle.textContent = 'Location Not Available';
      }

      if (locationStatusDescription) {
        locationStatusDescription.textContent =
          'No GPS information was attached to this record.';
      }

      if (locationMapButton) {
        locationMapButton.classList.add('hidden');
      }

      return;
    }

    setText(locationStatus, 'Recorded');

    setText(locationLatitude, formatCoordinate(location.latitude));

    setText(locationLongitude, formatCoordinate(location.longitude));

    setText(
      locationAccuracy,
      location.accuracy ? `${Math.round(location.accuracy)} meters` : '—'
    );

    setText(locationCapturedAt, formatDateTime(location.capturedAt));

    if (locationStatusIcon) {
      locationStatusIcon.textContent = '✓';
    }

    if (locationStatusTitle) {
      locationStatusTitle.textContent = 'Location Recorded';
    }

    if (locationStatusDescription) {
      locationStatusDescription.textContent =
        'GPS information was captured during time in.';
    }

    /* ----------------------------------------------------------
       GOOGLE MAPS LINK

       Prototype only.

       BACKEND / PRODUCTION:
       This should eventually use a proper map provider or
       organization-approved map service.
    ---------------------------------------------------------- */

    if (
      locationMapButton &&
      typeof location.latitude === 'number' &&
      typeof location.longitude === 'number'
    ) {
      const lat = location.latitude;

      const lng = location.longitude;

      locationMapButton.href = `https://www.google.com/maps?q=${lat},${lng}`;

      locationMapButton.classList.remove('hidden');
    }
  }

  /* ============================================================
     HANDLE APPROVE / REJECT
  ============================================================ */

  function handleDecision(decision) {
    if (!record) {
      return;
    }

    const currentStatus =
      record.verificationStatus || record.verification?.status || 'Pending';

    if (currentStatus === 'Approved' || currentStatus === 'Rejected') {
      showMessage('This attendance record has already been reviewed.', 'error');

      return;
    }

    const action = decision === 'Approved' ? 'approve' : 'reject';

    const confirmationMessage =
      decision === 'Approved'
        ? 'Approve this attendance submission?'
        : 'Reject this attendance submission?';

    if (!window.confirm(confirmationMessage)) {
      return;
    }

    const remarks = reviewRemarks?.value.trim() || '';

    /* ----------------------------------------------------------
       REJECTION REMARKS
    ---------------------------------------------------------- */

    if (decision === 'Rejected' && !remarks) {
      showMessage(
        'Please provide review remarks explaining why this attendance submission is being rejected.',
        'error'
      );

      if (reviewRemarks) {
        reviewRemarks.focus();
      }

      return;
    }

    /* ==========================================================
       CURRENT PROTOTYPE — LOCAL STORAGE
       
       THIS IS ONE OF THE MAIN BACKEND REPLACEMENT POINTS.
       
       LATER:

       PUT /api/attendance/:id

       or preferably:

       POST /api/attendance/:id/verify
    ========================================================== */

    const attendanceRecords = getAttendance();

    const recordIndex = attendanceRecords.findIndex(
      (item) => String(item.id) === String(record.id)
    );

    if (recordIndex === -1) {
      showMessage('Unable to update the attendance record.', 'error');

      return;
    }

    const now = new Date().toISOString();

    const reviewedBy =
      admin.username ||
      admin.name ||
      admin.fullName ||
      `${admin.firstName || ''} ${admin.lastName || ''}`.trim() ||
      'Administrator';

    /* ----------------------------------------------------------
       UPDATE RECORD
    ---------------------------------------------------------- */

    attendanceRecords[recordIndex] = {
      ...attendanceRecords[recordIndex],

      verificationStatus: decision,

      verification: {
        ...(attendanceRecords[recordIndex].verification || {}),

        status: decision,

        reviewedBy: reviewedBy,

        reviewedAt: now,

        remarks: remarks,
      },
    };

    /* ----------------------------------------------------------
       SAVE
    ---------------------------------------------------------- */

    localStorage.setItem(
      'attendifyAttendance',
      JSON.stringify(attendanceRecords)
    );

    /* ----------------------------------------------------------
       UPDATE CURRENT PAGE RECORD
    ---------------------------------------------------------- */

    record.verificationStatus = decision;

    record.verification = {
      ...(record.verification || {}),
      status: decision,
      reviewedBy: reviewedBy,
      reviewedAt: now,
      remarks: remarks,
    };

    /* ----------------------------------------------------------
       UPDATE UI
    ---------------------------------------------------------- */

    updateVerificationStatus(decision);

    showMessage(
      decision === 'Approved'
        ? 'Attendance has been approved successfully.'
        : 'Attendance has been rejected successfully.',
      'success'
    );

    /* ==========================================================
       FUTURE SYSTEM-WIDE REFRESH
       
       Because all prototype pages read from:

       attendifyAttendance

       the updated record is already available to:

       - admin.js
       - admin-attendance.js
       - dashboard.js
       - myattendance.js

       Once we move to backend, those pages will instead
       request the latest data from the API.
    ========================================================== */

    setTimeout(() => {
      window.location.href = 'admin-attendance.html';
    }, 1000);
  }

  /* ============================================================
     DISABLE DECISION BUTTONS
  ============================================================ */

  function disableDecisionButtons() {
    [
      approveAttendanceButton,
      rejectAttendanceButton,
      finalApproveButton,
      finalRejectButton,
    ].forEach((button) => {
      if (button) {
        button.disabled = true;
      }
    });
  }

  /* ============================================================
     MESSAGE
  ============================================================ */

  function showMessage(message, type = '') {
    if (!verificationMessage) {
      return;
    }

    verificationMessage.textContent = message;

    verificationMessage.className = 'verification-message';

    if (type) {
      verificationMessage.classList.add(type);
    }

    verificationMessage.classList.remove('hidden');
  }

  /* ============================================================
     HELPERS
  ============================================================ */

  function setText(element, value) {
    if (!element) {
      return;
    }

    element.textContent = value ?? '—';
  }

  function getInitials(firstName, lastName) {
    const first = firstName ? firstName.charAt(0) : '';

    const last = lastName ? lastName.charAt(0) : '';

    return (`${first}${last}` || 'EM').toUpperCase();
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

  function formatDateTime(value) {
    if (!value) {
      return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function formatCoordinate(value) {
    if (value === null || value === undefined || value === '') {
      return '—';
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return String(value);
    }

    return number.toFixed(6);
  }

  function capitalize(value) {
    if (!value) {
      return '';
    }

    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  }
});