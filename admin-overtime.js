/* =========================================================
   ATTENDIFY — ADMIN OVERTIME MANAGEMENT
   ---------------------------------------------------------
   FRONTEND PROTOTYPE

   Shared storage:
   localStorage → attendifyOvertimeApplications

   Admin session:
   sessionStorage → attendifyAdmin

   BACKEND LATER:
   Replace localStorage with authenticated API requests.
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  /* =======================================================
     ADMIN SESSION
  ======================================================= */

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

  if (!admin || typeof admin !== 'object') {
    sessionStorage.removeItem('attendifyAdmin');
    window.location.href = 'index.html';
    return;
  }

  const adminName =
    admin.name ||
    [admin.firstName, admin.lastName].filter(Boolean).join(' ') ||
    'System Administrator';

  const adminId = admin.adminId || admin.employeeId || admin.id || 'ADMIN';

  /* =======================================================
     ELEMENTS
  ======================================================= */

  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const mobileMenuButton = document.getElementById('mobileMenuButton');
  const logoutButton = document.getElementById('logoutButton');

  const headerAdminName = document.getElementById('headerAdminName');
  const adminAvatar = document.getElementById('adminAvatar');
  const currentDate = document.getElementById('currentDate');

  const adminOTSearch = document.getElementById('adminOTSearch');
  const adminOTTypeFilter = document.getElementById('adminOTTypeFilter');
  const adminOTStatusFilter = document.getElementById('adminOTStatusFilter');

  const adminOTTableBody = document.getElementById('adminOTTableBody');
  const adminOTEmpty = document.getElementById('adminOTEmpty');
  const adminOTRecordCount = document.getElementById('adminOTRecordCount');
  const adminOTFooterCount = document.getElementById('adminOTFooterCount');

  const adminTotalApplications = document.getElementById(
    'adminTotalApplications'
  );
  const adminPendingApplications = document.getElementById(
    'adminPendingApplications'
  );
  const adminApprovedApplications = document.getElementById(
    'adminApprovedApplications'
  );
  const adminRejectedApplications = document.getElementById(
    'adminRejectedApplications'
  );

  /* Modal */

  const overtimeReviewModal = document.getElementById('overtimeReviewModal');
  const overtimeModalBackdrop = document.getElementById(
    'overtimeModalBackdrop'
  );
  const closeOvertimeModal = document.getElementById('closeOvertimeModal');

  const reviewEmployeeAvatar = document.getElementById('reviewEmployeeAvatar');
  const reviewEmployeeName = document.getElementById('reviewEmployeeName');
  const reviewEmployeeId = document.getElementById('reviewEmployeeId');

  const reviewApplicationType = document.getElementById(
    'reviewApplicationType'
  );
  const reviewProjectSite = document.getElementById('reviewProjectSite');
  const reviewOvertimeDate = document.getElementById('reviewOvertimeDate');
  const reviewTimeRange = document.getElementById('reviewTimeRange');
  const reviewRequestedHours = document.getElementById('reviewRequestedHours');
  const reviewActualHours = document.getElementById('reviewActualHours');
  const reviewSubmittedAt = document.getElementById('reviewSubmittedAt');
  const reviewReason = document.getElementById('reviewReason');

  const reviewDailySchedule = document.getElementById('reviewDailySchedule');

  const reviewApprovedTotal = document.getElementById('reviewApprovedTotal');

  const reviewAttachments = document.getElementById('reviewAttachments');

  const overtimeAdminRemarks = document.getElementById('overtimeAdminRemarks');
  const overtimeDecisionMessage = document.getElementById(
    'overtimeDecisionMessage'
  );

  let selectedApplicationId = null;

  /* =======================================================
     HEADER
  ======================================================= */

  if (headerAdminName) {
    headerAdminName.textContent = adminName;
  }

  if (adminAvatar) {
    adminAvatar.textContent = getInitials(adminName);
  }

  if (currentDate) {
    currentDate.textContent = formatDate(getTodayString());
  }

  /* =======================================================
     SIDEBAR
  ======================================================= */

  function openSidebar() {
    sidebar?.classList.add('open');
    sidebarOverlay?.classList.add('active');
  }

  function closeSidebar() {
    sidebar?.classList.remove('open');
    sidebarOverlay?.classList.remove('active');
  }

  mobileMenuButton?.addEventListener('click', openSidebar);
  sidebarOverlay?.addEventListener('click', closeSidebar);

  logoutButton?.addEventListener('click', () => {
    sessionStorage.removeItem('attendifyAdmin');
    sessionStorage.removeItem('attendifyReviewAttendance');

    window.location.href = 'index.html';
  });

  document.getElementById('profileButton')?.addEventListener('click', () => {
    // Profile menu will be implemented separately.
  });

  document
    .getElementById('notificationButton')
    ?.addEventListener('click', () => {
      // Notification center will be implemented separately.
    });

  ['reportsNav', 'settingsNav'].forEach((id) => {
    const element = document.getElementById(id);

    element?.addEventListener('click', (event) => {
      if (element.getAttribute('href') === '#') {
        event.preventDefault();
      }
    });
  });

  /* =======================================================
     STORAGE
  ======================================================= */

  const OVERTIME_STORAGE_KEY = 'attendifyOvertimeApplications';

  function getOvertimeApplications() {
    try {
      const stored = localStorage.getItem(OVERTIME_STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : [];

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to load overtime applications:', error);
      return [];
    }
  }

  function saveOvertimeApplications(applications) {
    localStorage.setItem(OVERTIME_STORAGE_KEY, JSON.stringify(applications));
  }

  /* =======================================================
   MULTI-DAY OT AND ATTACHMENT HELPERS
======================================================= */

  const ATTACHMENT_DB_NAME = 'attendifyFiles';
  const ATTACHMENT_STORE_NAME = 'overtimeAttachments';

  function parseLocalDate(dateString) {
    if (!dateString) return null;

    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  function formatDateRange(application) {
    const start = application.dateRange?.startDate || application.date;

    const end = application.dateRange?.endDate || application.date;

    if (!start) return '—';

    if (!end || start === end) {
      return formatDate(start);
    }

    return `${formatDate(start)} – ${formatDate(end)}`;
  }

  function calculateOTHours(start, end) {
    if (!start || !end) return 0;

    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);

    let startMinutes = sh * 60 + sm;
    let endMinutes = eh * 60 + em;

    if (endMinutes <= startMinutes) {
      endMinutes += 24 * 60;
    }

    return (endMinutes - startMinutes) / 60;
  }

  function getApplicationDailyEntries(application) {
    if (
      Array.isArray(application.dailyEntries) &&
      application.dailyEntries.length
    ) {
      return application.dailyEntries.map((entry) => {
        const calculated = calculateOTHours(entry.startTime, entry.endTime);

        const baseHours =
          application.type === 'Advance OT'
            ? Number(entry.requestedHours ?? entry.hours ?? calculated)
            : Number(entry.actualHours ?? entry.hours ?? calculated);

        return {
          ...entry,
          hours: baseHours,
          requestedHours: application.type === 'Advance OT' ? baseHours : null,
          actualHours: application.type === 'Post-OT Claim' ? baseHours : null,
        };
      });
    }

    // Compatibility with older single-date applications.
    if (application.date && application.startTime && application.endTime) {
      const hours = calculateOTHours(
        application.startTime,
        application.endTime
      );

      return [
        {
          date: application.date,
          startTime: application.startTime,
          endTime: application.endTime,
          hours,
          requestedHours: application.type === 'Advance OT' ? hours : null,
          actualHours: application.type === 'Post-OT Claim' ? hours : null,
        },
      ];
    }

    return [];
  }

  function openAttachmentDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB is unavailable.'));
        return;
      }

      // Open the existing database at its current version; the employee-side
      // app may already have upgraded it (for example, to version 2).
      const request = indexedDB.open(ATTACHMENT_DB_NAME);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function getAttachmentFile(attachmentId) {
    const database = await openAttachmentDatabase();

    return new Promise((resolve, reject) => {
      const transaction = database.transaction(
        ATTACHMENT_STORE_NAME,
        'readonly'
      );

      const request = transaction
        .objectStore(ATTACHMENT_STORE_NAME)
        .get(attachmentId);

      request.onsuccess = () => {
        database.close();
        resolve(request.result || null);
      };

      request.onerror = () => {
        database.close();
        reject(request.error);
      };
    });
  }

  /* =======================================================
   DAILY APPROVAL DISPLAY
======================================================= */

  function updateApprovedTotal() {
    let total = 0;

    reviewDailySchedule
      .querySelectorAll('[data-approve-hours]')
      .forEach((input) => {
        total += Number(input.value) || 0;
      });

    reviewApprovedTotal.textContent = `${total.toFixed(2)} hrs`;
  }

  function renderDailyReview(application) {
    reviewDailySchedule.innerHTML = '';

    const entries = getApplicationDailyEntries(application);
    const previousApprovals = application.approvedDailyEntries || [];

    if (!entries.length) {
      reviewDailySchedule.textContent =
        'No daily overtime schedule details available.';
      reviewApprovedTotal.textContent = '0.00 hrs';
      return;
    }

    const table = document.createElement('table');
    table.className = 'admin-ot-daily-table';

    table.innerHTML = `
    <thead>
      <tr>
        <th>DATE</th>
        <th>TIME</th>
        <th>REQUESTED / ACTUAL</th>
        <th>APPROVED HOURS</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;

    const tbody = table.querySelector('tbody');

    entries.forEach((entry, index) => {
      const baseHours = Number(entry.hours) || 0;

      const previous = previousApprovals.find(
        (item) => item.date === entry.date
      );

      const defaultApproval =
        previous?.approvedHours != null
          ? Number(previous.approvedHours)
          : baseHours;

      const tr = document.createElement('tr');

      const dateCell = document.createElement('td');
      dateCell.textContent = formatDate(entry.date);

      const timeCell = document.createElement('td');
      timeCell.textContent = `${formatTime(entry.startTime)} – ${formatTime(
        entry.endTime
      )}`;

      const hoursCell = document.createElement('td');
      hoursCell.textContent = `${baseHours.toFixed(2)} hrs`;

      const approvalCell = document.createElement('td');

      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = String(baseHours);
      input.step = '0.25';
      input.value = defaultApproval.toFixed(2);
      input.className = 'admin-ot-daily-approval-input';
      input.setAttribute('data-approve-hours', '');
      input.dataset.approveIndex = String(index);

      input.addEventListener('input', updateApprovedTotal);

      approvalCell.appendChild(input);

      tr.append(dateCell, timeCell, hoursCell, approvalCell);
      tbody.appendChild(tr);
    });

    reviewDailySchedule.appendChild(table);
    updateApprovedTotal();
  }

  /* =======================================================
   ATTACHMENT DISPLAY
======================================================= */

  function renderReviewAttachments(application) {
    reviewAttachments.innerHTML = '';

    const attachments = Array.isArray(application.attachments)
      ? application.attachments
      : [];

    if (!attachments.length) {
      const empty = document.createElement('p');
      empty.textContent = 'No attachments submitted.';
      reviewAttachments.appendChild(empty);
      return;
    }

    attachments.forEach((attachment) => {
      const item = document.createElement('div');
      item.className = 'admin-ot-attachment-item';

      const details = document.createElement('div');
      details.className = 'admin-ot-attachment-details';

      const name = document.createElement('strong');
      name.textContent = attachment.name || 'Unnamed file';

      const size = document.createElement('small');
      size.textContent = `${(
        (Number(attachment.size) || 0) /
        (1024 * 1024)
      ).toFixed(2)} MB`;

      details.append(name, size);

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'admin-ot-attachment-button';
      button.textContent = 'Open / Download';
      button.dataset.attachmentId = attachment.id;
      button.dataset.attachmentName = attachment.name || 'attachment';

      item.append(details, button);
      reviewAttachments.appendChild(item);
    });
  }

  /* =======================================================
   ATTACHMENT OPEN / DOWNLOAD
======================================================= */

  reviewAttachments?.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-attachment-id]');

    if (!button) return;

    const attachmentId = button.dataset.attachmentId;
    const fileName = button.dataset.attachmentName || 'attachment';

    // Open a window immediately during the user click.
    const previewWindow = window.open('about:blank', '_blank');

    button.disabled = true;
    button.textContent = 'Loading...';

    try {
      const storedFile = await getAttachmentFile(attachmentId);

      if (!storedFile || !storedFile.blob) {
        previewWindow?.close();
        alert('The attachment could not be found in browser storage.');
        return;
      }

      const fileUrl = URL.createObjectURL(storedFile.blob);
      const fileType = storedFile.type || storedFile.blob.type || '';

      if (fileType === 'application/pdf' || fileType.startsWith('image/')) {
        if (previewWindow) {
          previewWindow.location.href = fileUrl;
        } else {
          const link = document.createElement('a');
          link.href = fileUrl;
          link.download = fileName;
          link.click();
        }
      } else {
        previewWindow?.close();

        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
    } catch (error) {
      console.error('Unable to open attachment:', error);
      previewWindow?.close();
      alert('Unable to open this attachment.');
    } finally {
      button.disabled = false;
      button.textContent = 'Open / Download';
    }
  });

  /* =======================================================
     HELPERS
  ======================================================= */

  function getTodayString() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  function formatDate(dateString) {
    if (!dateString) return '—';

    const date = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function formatDateTime(dateString) {
    if (!dateString) return '—';

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function formatTime(time) {
    if (!time) return '—';

    const [hour, minute] = time.split(':').map(Number);
    const date = new Date();

    date.setHours(hour, minute, 0, 0);

    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function getInitials(name) {
    return String(name || 'Employee')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => {
      const entities = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[character];
    });
  }

  function getStatusClass(status) {
    return String(status || 'Pending')
      .toLowerCase()
      .replace(/\s+/g, '-');
  }

  function getReviewableHours(application) {
    if (application.type === 'Advance OT') {
      return Number(application.requestedHours || 0);
    }

    return Number(application.actualHours || 0);
  }

  function getRequestedDisplay(application) {
    if (application.requestedHours == null) return '—';

    return `${Number(application.requestedHours).toFixed(2)} hrs`;
  }

  function getActualDisplay(application) {
    if (application.actualHours == null) return '—';

    return `${Number(application.actualHours).toFixed(2)} hrs`;
  }

  function getApprovedDisplay(application) {
    if (application.approvedHours == null) return '—';

    return `${Number(application.approvedHours).toFixed(2)} hrs`;
  }

  /* =======================================================
     SUMMARY
  ======================================================= */

  function renderSummary() {
    const applications = getOvertimeApplications();

    adminTotalApplications.textContent = applications.length;

    adminPendingApplications.textContent = applications.filter(
      (item) => item.status === 'Pending'
    ).length;

    adminApprovedApplications.textContent = applications.filter(
      (item) => item.status === 'Approved'
    ).length;

    adminRejectedApplications.textContent = applications.filter(
      (item) => item.status === 'Rejected'
    ).length;
  }

  /* =======================================================
     FILTERS
  ======================================================= */

  function getFilteredApplications() {
    const applications = getOvertimeApplications();

    const search = adminOTSearch.value.trim().toLowerCase();
    const selectedType = adminOTTypeFilter.value;
    const selectedStatus = adminOTStatusFilter.value;

    return applications
      .filter((application) => {
        const employeeName = String(
          application.employeeName || ''
        ).toLowerCase();

        const employeeId = String(application.employeeId || '').toLowerCase();
        const projectSite = String(application.projectSite || '').toLowerCase();

        const matchesSearch =
          !search ||
          employeeName.includes(search) ||
          employeeId.includes(search) ||
          projectSite.includes(search) ||
          String(application.id || '')
            .toLowerCase()
            .includes(search);

        const matchesType =
          selectedType === 'all' || application.type === selectedType;

        const matchesStatus =
          selectedStatus === 'all' || application.status === selectedStatus;

        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) =>
        String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''))
      );
  }

  /* =======================================================
     RENDER TABLE
  ======================================================= */

  function renderTable() {
    const applications = getFilteredApplications();

    adminOTTableBody.innerHTML = '';

    adminOTRecordCount.textContent = `${applications.length} application${
      applications.length === 1 ? '' : 's'
    }`;

    adminOTFooterCount.textContent = `Showing ${
      applications.length
    } application${applications.length === 1 ? '' : 's'}`;

    adminOTEmpty.classList.toggle('visible', applications.length === 0);

    applications.forEach((application) => {
      const employeeName = application.employeeName || 'Unknown Employee';
      const scheduledDays = getApplicationDailyEntries(application).length;

      const isReviewable =
        application.status === 'Pending' ||
        application.status === 'Returned for Revision';

      const timeRange = `${formatTime(application.startTime)} – ${formatTime(
        application.endTime
      )}`;

      const row = document.createElement('tr');

      row.innerHTML = `
        <td>
          <div class="admin-ot-employee-cell">
            <div class="admin-ot-avatar">
              ${escapeHTML(getInitials(employeeName))}
            </div>

            <div>
              <strong>${escapeHTML(employeeName)}</strong>
              <span>ID: ${escapeHTML(application.employeeId || '—')}</span>
            </div>
          </div>
        </td>

        <td>${escapeHTML(application.projectSite || 'Not specified')}</td>
        <td>${escapeHTML(formatDateRange(application))}</td>
        <td>${escapeHTML(application.type || '—')}</td>
        <td>${scheduledDays} day(s)</td>

        <td>${escapeHTML(getRequestedDisplay(application))}</td>

        <td>${escapeHTML(getActualDisplay(application))}</td>

        <td>${escapeHTML(getApprovedDisplay(application))}</td>

        <td>
          <span class="admin-ot-status ${getStatusClass(application.status)}">
            ${escapeHTML(application.status || 'Pending')}
          </span>
        </td>

        <td>
          ${
            isReviewable
              ? `<button
                   type="button"
                   class="admin-ot-review-button"
                   data-review-id="${escapeHTML(application.id)}"
                 >Review</button>`
              : `<span class="admin-ot-reviewed-label">Reviewed</span>`
          }
        </td>
      `;

      adminOTTableBody.appendChild(row);
    });
  }

  /* =======================================================
     OPEN REVIEW MODAL
  ======================================================= */

  function showDecisionMessage(message) {
    overtimeDecisionMessage.textContent = message;
    overtimeDecisionMessage.classList.add('visible');
  }

  function clearDecisionMessage() {
    overtimeDecisionMessage.textContent = '';
    overtimeDecisionMessage.classList.remove('visible');
  }

  /* =======================================================
     openreviewmodal
  ======================================================= */

  function openReviewModal(applicationId) {
    const application = getOvertimeApplications().find(
      (item) => String(item.id) === String(applicationId)
    );

    if (!application) return;

    if (
      application.status !== 'Pending' &&
      application.status !== 'Returned for Revision'
    ) {
      return;
    }

    selectedApplicationId = application.id;

    const employeeName = application.employeeName || 'Unknown Employee';

    reviewEmployeeAvatar.textContent = getInitials(employeeName);
    reviewEmployeeName.textContent = employeeName;

    reviewEmployeeId.textContent = `Employee ID: ${
      application.employeeId || '—'
    }`;

    reviewApplicationType.textContent = application.type || '—';
    reviewProjectSite.textContent = application.projectSite || 'Not specified';
    reviewOvertimeDate.textContent = formatDateRange(application);

    const entries = getApplicationDailyEntries(application);

    reviewTimeRange.textContent = `${entries.length} scheduled day(s)`;

    const totalHours = entries.reduce(
      (sum, entry) => sum + (Number(entry.hours) || 0),
      0
    );

    if (application.type === 'Advance OT') {
      reviewRequestedHours.textContent = `${totalHours.toFixed(2)} hours`;
      reviewActualHours.textContent = '—';
    } else {
      reviewRequestedHours.textContent = '—';
      reviewActualHours.textContent = `${totalHours.toFixed(2)} hours`;
    }

    reviewSubmittedAt.textContent = formatDateTime(application.submittedAt);

    reviewReason.textContent =
      application.reason || 'No justification provided.';

    renderDailyReview(application);
    renderReviewAttachments(application);

    overtimeAdminRemarks.value = application.adminRemarks || '';

    clearDecisionMessage();

    overtimeReviewModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  /* =======================================================
     CLOSE REVIEW MODAL
  ======================================================= */

  function closeReviewModal() {
    overtimeReviewModal.classList.remove('open');
    document.body.style.overflow = '';

    selectedApplicationId = null;
    overtimeDecisionFormReset();
  }

  function overtimeDecisionFormReset() {
    overtimeAdminRemarks.value = '';
    reviewDailySchedule.innerHTML = '';
    reviewAttachments.innerHTML = '';
    reviewApprovedTotal.textContent = '0.00 hrs';
    clearDecisionMessage();
  }

  closeOvertimeModal?.addEventListener('click', closeReviewModal);
  overtimeModalBackdrop?.addEventListener('click', closeReviewModal);

  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      overtimeReviewModal.classList.contains('open')
    ) {
      closeReviewModal();
    }
  });

  /* =======================================================
     TABLE REVIEW BUTTON
  ======================================================= */

  adminOTTableBody?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-review-id]');

    if (!button) return;

    openReviewModal(button.dataset.reviewId);
  });

  /* =======================================================
     SAVE ADMIN DECISION
  ======================================================= */

  function handleDecision(decision) {
    if (!selectedApplicationId) return;

    const applications = getOvertimeApplications();

    const index = applications.findIndex(
      (item) => String(item.id) === String(selectedApplicationId)
    );

    if (index === -1) {
      showDecisionMessage('The selected application could not be found.');
      return;
    }

    const application = applications[index];

    if (
      application.status !== 'Pending' &&
      application.status !== 'Returned for Revision'
    ) {
      showDecisionMessage('This application has already been reviewed.');
      return;
    }

    const remarks = overtimeAdminRemarks.value.trim();

    let approvedHours = null;
    let approvedDailyEntries = null;

    if (decision === 'Approved') {
      const entries = getApplicationDailyEntries(application);

      const inputs = Array.from(
        reviewDailySchedule.querySelectorAll('[data-approve-hours]')
      );

      if (!entries.length || inputs.length !== entries.length) {
        showDecisionMessage(
          'The daily overtime schedule could not be read. Please reopen the application.'
        );
        return;
      }

      approvedDailyEntries = [];
      let totalApproved = 0;

      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const input = inputs[i];

        const maximumHours = Number(entry.hours) || 0;
        const value = Number(input.value);

        if (
          input.value.trim() === '' ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > maximumHours
        ) {
          showDecisionMessage(
            `Check the approved hours for ${formatDate(
              entry.date
            )}. The value must be between 0 and ${maximumHours.toFixed(
              2
            )} hours.`
          );
          return;
        }

        approvedDailyEntries.push({
          date: entry.date,
          startTime: entry.startTime,
          endTime: entry.endTime,
          requestedHours: entry.requestedHours,
          actualHours: entry.actualHours,
          approvedHours: value,
        });

        totalApproved += value;
      }

      if (totalApproved <= 0) {
        showDecisionMessage(
          'At least one date must have approved overtime hours greater than zero.'
        );
        return;
      }

      approvedHours = totalApproved;
    }

    if (
      (decision === 'Rejected' || decision === 'Returned for Revision') &&
      !remarks
    ) {
      showDecisionMessage(
        'Please provide administrator remarks for this decision.'
      );
      return;
    }

    const previousStatus = application.status;
    const now = new Date().toISOString();

    application.status = decision;
    application.approvedHours = approvedHours;
    application.approvedDailyEntries = approvedDailyEntries;

    application.adminRemarks = remarks;
    application.reviewedBy = adminName;
    application.reviewedById = adminId;
    application.reviewedAt = now;
    application.updatedAt = now;

    application.history = Array.isArray(application.history)
      ? application.history
      : [];

    application.history.push({
      action: decision,
      previousStatus,
      by: adminName,
      byId: adminId,
      remarks:
        remarks ||
        `Approved ${approvedHours.toFixed(
          2
        )} total hours across the scheduled dates.`,
      approvedHours,
      approvedDailyEntries,
      timestamp: now,
    });

    try {
      saveOvertimeApplications(applications);

      closeReviewModal();
      renderTable();
      renderSummary();
    } catch (error) {
      console.error('Unable to save overtime decision:', error);

      showDecisionMessage('Unable to save the decision. Please try again.');
    }
  }

  /* =======================================================
     DECISION BUTTONS
  ======================================================= */

  approveOvertimeButton?.addEventListener('click', () => {
    handleDecision('Approved');
  });

  rejectOvertimeButton?.addEventListener('click', () => {
    handleDecision('Rejected');
  });

  returnOvertimeButton?.addEventListener('click', () => {
    handleDecision('Returned for Revision');
  });

  /* =======================================================
     FILTER EVENTS
  ======================================================= */

  adminOTSearch?.addEventListener('input', renderTable);
  adminOTTypeFilter?.addEventListener('change', renderTable);
  adminOTStatusFilter?.addEventListener('change', renderTable);

  /* =======================================================
     REFRESH WHEN PAGE BECOMES ACTIVE
  ======================================================= */

  window.addEventListener('storage', (event) => {
    if (event.key === OVERTIME_STORAGE_KEY) {
      renderTable();
      renderSummary();
    }
  });

  /* =======================================================
     INITIALIZE
  ======================================================= */

  renderTable();
  renderSummary();
});
