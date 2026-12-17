/* ============================================================
   ATTENDIFY ADMIN — SCHEDULE PROPOSALS

   Proposal storage:
   localStorage: attendifyScheduleProposals

   Regular schedule storage:
   localStorage: attendifySchedules

   Temporary override storage:
   localStorage: attendifyScheduleOverrides

   Attachments:
   IndexedDB: attendifyFiles
   Object store: scheduleProposalAttachments

   Supports:
   - Pending proposal review
   - Approve / Reject / Return for Revision
   - Recurring schedule approval
   - Temporary schedule override creation
   - Attachment viewing and downloading
   - Search and status/type filters
   - Admin session and mobile sidebar
============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  /* ============================================================
     AUTHENTICATION
  ============================================================ */

  const ADMIN_SESSION_KEY = 'attendifyAdmin';

  const storedAdmin = sessionStorage.getItem(ADMIN_SESSION_KEY);

  if (!storedAdmin) {
    window.location.href = 'index.html';
    return;
  }

  let admin;

  try {
    admin = JSON.parse(storedAdmin);
  } catch (error) {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.location.href = 'index.html';
    return;
  }

  if (!admin) {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.location.href = 'index.html';
    return;
  }

  /* ============================================================
     STORAGE KEYS
  ============================================================ */

  const PROPOSAL_KEY = 'attendifyScheduleProposals';
  const SCHEDULE_KEY = 'attendifySchedules';
  const OVERRIDE_KEY = 'attendifyScheduleOverrides';
  const ACCOUNT_KEY = 'attendifyAccounts';

  const DB_NAME = 'attendifyFiles';
  const ATTACHMENT_STORE = 'scheduleProposalAttachments';

  const DAYS = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ];

  const DAY_LABELS = {
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday',
    sunday: 'Sunday',
  };

  const $ = (id) => document.getElementById(id);

  /* ============================================================
     ELEMENT REFERENCES
  ============================================================ */

  const tableBody = $('proposalsTableBody');
  const emptyState = $('proposalsEmpty');

  const searchInput = $('proposalSearch');
  const statusFilter = $('proposalStatusFilter');
  const typeFilter = $('proposalTypeFilter');

  const recordCount = $('proposalRecordCount');

  const reviewModal = $('reviewModal');
  const reviewMetadata = $('reviewMetadata');
  const currentScheduleDetails = $('currentScheduleDetails');
  const proposedScheduleDetails = $('proposedScheduleDetails');

  const reviewReason = $('reviewReason');
  const reviewAttachments = $('reviewAttachments');
  const reviewRemarks = $('reviewRemarks');
  const reviewMessage = $('reviewMessage');

  const approveButton = $('approveProposal');
  const rejectButton = $('rejectProposal');
  const returnButton = $('returnProposal');

  /* ============================================================
     GENERAL HELPERS
  ============================================================ */

  function escapeHTML(value) {
    return String(value ?? '').replace(
      /[&<>"']/g,
      (character) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        }[character])
    );
  }

  function readArray(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error(`Unable to read ${key}:`, error);
      return [];
    }
  }

  function saveArray(key, records) {
    localStorage.setItem(key, JSON.stringify(records));
  }

  function formatDate(value) {
    if (!value) return '—';

    const parts = String(value).split('-');

    if (parts.length !== 3) return value;

    const date = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function formatDateTime(value) {
    if (!value) return '—';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '—';

    return date.toLocaleString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function getInitials(name) {
    const parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (!parts.length) return 'E';

    return parts
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  function getEmployeeName(employee) {
    if (!employee) return 'Unknown Employee';

    const fullName = [
      employee.firstName || employee.firstname || '',
      employee.lastName || employee.lastname || '',
    ]
      .filter(Boolean)
      .join(' ')
      .trim();

    return employee.fullName || employee.name || fullName || 'Unknown Employee';
  }

  function getEmployeeId(employee) {
    return (
      employee?.employeeId ||
      employee?.id ||
      employee?.empId ||
      employee?.employeeID ||
      ''
    );
  }

  function getAdminName() {
    const fullName = [admin.firstName || '', admin.lastName || '']
      .filter(Boolean)
      .join(' ')
      .trim();

    return (
      admin.name ||
      admin.fullName ||
      fullName ||
      admin.username ||
      'Administrator'
    );
  }

  function getAdminRole() {
    return admin.role || 'Administrator';
  }

  /* ============================================================
     ADMIN HEADER
  ============================================================ */

  function initializeAdminHeader() {
    const name = getAdminName();
    const role = getAdminRole();

    if ($('headerAdminName')) {
      $('headerAdminName').textContent = name;
    }

    if ($('headerAdminRole')) {
      $('headerAdminRole').textContent = role;
    }

    if ($('adminAvatar')) {
      $('adminAvatar').textContent = getInitials(name);
    }
  }

  initializeAdminHeader();

  /* ============================================================
     EMPLOYEE DIRECTORY
  ============================================================ */

  function getEmployees() {
    const employees = [];

    if (Array.isArray(window.employees)) {
      employees.push(...window.employees);
    }

    const accounts = readArray(ACCOUNT_KEY);

    accounts.forEach((account) => {
      const id = getEmployeeId(account);

      if (!id) return;

      const exists = employees.some(
        (employee) => String(getEmployeeId(employee)) === String(id)
      );

      if (!exists) {
        employees.push(account);
      }
    });

    return employees;
  }

  function findEmployee(employeeId) {
    return getEmployees().find(
      (employee) => String(getEmployeeId(employee)) === String(employeeId)
    );
  }

  function getProposalEmployee(proposal) {
    const employee = findEmployee(proposal.employeeId);

    return {
      name:
        getEmployeeName(employee) !== 'Unknown Employee'
          ? getEmployeeName(employee)
          : proposal.employeeName || 'Unknown Employee',

      id: proposal.employeeId || '—',

      department:
        proposal.department ||
        employee?.department ||
        employee?.departmentName ||
        employee?.dept ||
        '—',

      position:
        proposal.position || employee?.position || employee?.jobTitle || '—',
    };
  }

  /* ============================================================
     PROPOSAL STORAGE
  ============================================================ */

  function getProposals() {
    return readArray(PROPOSAL_KEY);
  }

  function saveProposals(proposals) {
    saveArray(PROPOSAL_KEY, proposals);
  }

  let proposals = getProposals();
  let selectedProposalId = null;

  /* ============================================================
     STATUS HELPERS
  ============================================================ */

  function normalizeStatus(status) {
    const value = String(status || 'Pending')
      .trim()
      .toLowerCase();

    if (value === 'returned' || value === 'returned for revision') {
      return 'Returned for Revision';
    }

    if (value === 'approved') return 'Approved';
    if (value === 'rejected') return 'Rejected';

    return 'Pending';
  }

  function getStatusClass(status) {
    const normalized = normalizeStatus(status);

    if (normalized === 'Returned for Revision') return 'returned';

    return normalized.toLowerCase();
  }

  function getStatusLabel(status) {
    return normalizeStatus(status);
  }

  /* ============================================================
     SUMMARY CARDS
  ============================================================ */

  function updateSummary() {
    const counts = {
      Pending: 0,
      Approved: 0,
      Rejected: 0,
      Returned: 0,
    };

    proposals.forEach((proposal) => {
      const status = normalizeStatus(proposal.status);

      if (status === 'Returned for Revision') {
        counts.Returned++;
      } else if (counts[status] !== undefined) {
        counts[status]++;
      }
    });

    $('statPending').textContent = counts.Pending;
    $('statApproved').textContent = counts.Approved;
    $('statRejected').textContent = counts.Rejected;
    $('statReturned').textContent = counts.Returned;
  }

  /* ============================================================
     PROPOSAL PERIOD
  ============================================================ */

  function getProposalPeriod(proposal) {
    const start = formatDate(proposal.effectiveDate);

    if (proposal.type === 'Temporary') {
      return `${start} – ${formatDate(proposal.endDate)}`;
    }

    return `From ${start} · Ongoing`;
  }

  /* ============================================================
     FILTERING
  ============================================================ */

  function getFilteredProposals() {
    const search = searchInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;
    const selectedType = typeFilter.value;

    return proposals
      .filter((proposal) => {
        const employee = getProposalEmployee(proposal);

        const searchable = [
          proposal.id,
          employee.name,
          employee.id,
          employee.department,
          proposal.reason,
        ]
          .join(' ')
          .toLowerCase();

        const matchesSearch = !search || searchable.includes(search);

        let matchesStatus = true;

        if (selectedStatus !== 'all') {
          const currentStatus = normalizeStatus(proposal.status);

          matchesStatus =
            selectedStatus === 'Returned'
              ? currentStatus === 'Returned for Revision'
              : currentStatus === selectedStatus;
        }

        const matchesType =
          selectedType === 'all' || proposal.type === selectedType;

        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) => {
        return new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0);
      });
  }

  /* ============================================================
     TABLE RENDERING
  ============================================================ */

  function renderProposals() {
    proposals = getProposals();

    updateSummary();

    const filtered = getFilteredProposals();

    tableBody.innerHTML = '';

    filtered.forEach((proposal) => {
      const employee = getProposalEmployee(proposal);

      const status = normalizeStatus(proposal.status);

      const row = document.createElement('tr');

      row.innerHTML = `
        <td>
          <div class="proposal-employee">
            <div class="proposal-avatar">
              ${escapeHTML(getInitials(employee.name))}
            </div>

            <div class="proposal-employee-info">
              <strong>${escapeHTML(employee.name)}</strong>
              <span>${escapeHTML(employee.id)}</span>
            </div>
          </div>
        </td>

        <td>
          <span class="proposal-type ${String(proposal.type).toLowerCase()}">
            ${escapeHTML(proposal.type || '—')}
          </span>
        </td>

        <td>${escapeHTML(getProposalPeriod(proposal))}</td>

        <td>${escapeHTML(
          formatDate(String(proposal.submittedAt || '').slice(0, 10))
        )}</td>

        <td>
          <span class="proposal-status ${getStatusClass(status)}">
            ${escapeHTML(getStatusLabel(status))}
          </span>
        </td>

        <td>
          <button
            type="button"
            class="view-proposal-btn"
            data-proposal-id="${escapeHTML(proposal.id)}">
            Review
          </button>
        </td>
      `;

      tableBody.appendChild(row);
    });

    emptyState.hidden = filtered.length > 0;

    recordCount.textContent = `${filtered.length} proposal${
      filtered.length === 1 ? '' : 's'
    }`;
  }

  /* ============================================================
     WEEKLY SCHEDULE DISPLAY
  ============================================================ */

  function getDaySchedule(schedule, day) {
    return (
      schedule?.[day] || {
        shift: 'Off',
        start: null,
        end: null,
      }
    );
  }

  function renderScheduleTable(schedule) {
    if (!schedule || typeof schedule !== 'object') {
      return '<p>No schedule details available.</p>';
    }

    const rows = DAYS.map((day) => {
      const item = getDaySchedule(schedule, day);

      const isOff =
        !item.shift || item.shift === 'Off' || item.shift === 'Rest Day';

      const time = isOff
        ? 'Rest Day'
        : `${item.start || '—'} – ${item.end || '—'}`;

      return `
        <tr>
          <td>${DAY_LABELS[day]}</td>
          <td class="${isOff ? 'rest-day' : ''}">
            ${escapeHTML(isOff ? 'Off' : item.shift)}
          </td>
          <td>${escapeHTML(time)}</td>
        </tr>
      `;
    }).join('');

    return `
      <div class="review-schedule">
        <table>
          <thead>
            <tr>
              <th>Day</th>
              <th>Shift</th>
              <th>Working Hours</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  /* ============================================================
     CURRENT SCHEDULE
  ============================================================ */

  function getCurrentSchedule(employeeId) {
    const schedules = readArray(SCHEDULE_KEY);

    return (
      schedules.find(
        (schedule) => String(schedule.employeeId) === String(employeeId)
      ) || null
    );
  }

  function renderCurrentSchedule(employeeId) {
    const schedule = getCurrentSchedule(employeeId);

    if (!schedule) {
      currentScheduleDetails.innerHTML =
        '<p>No regular schedule is currently assigned.</p>';
      return;
    }

    currentScheduleDetails.innerHTML = `
      <div class="metadata-item" style="margin-bottom:12px;">
        <span>Schedule Type</span>
        <strong>${escapeHTML(schedule.scheduleType || '—')}</strong>
      </div>

      ${renderScheduleTable(schedule)}

      <div class="review-metadata" style="margin-top:12px;">
        <div class="metadata-item">
          <span>Daily Hours</span>
          <strong>${escapeHTML(schedule.dailyHours ?? '—')}</strong>
        </div>

        <div class="metadata-item">
          <span>Work Location</span>
          <strong>${escapeHTML(schedule.workLocation || '—')}</strong>
        </div>

        <div class="metadata-item">
          <span>Break Period</span>
          <strong>${escapeHTML(schedule.breakStart || '—')} – ${escapeHTML(
      schedule.breakEnd || '—'
    )}</strong>
        </div>
      </div>
    `;
  }

  /* ============================================================
     PROPOSED SCHEDULE
  ============================================================ */

  function renderProposedSchedule(proposal) {
    proposedScheduleDetails.innerHTML = `
      ${renderScheduleTable(proposal.schedule)}

      <div class="review-metadata" style="margin-top:12px;">
        <div class="metadata-item">
          <span>Work Pattern</span>
          <strong>${escapeHTML(proposal.workPattern || '—')}</strong>
        </div>

        <div class="metadata-item">
          <span>Daily Hours</span>
          <strong>${escapeHTML(proposal.dailyHours ?? '—')}</strong>
        </div>

        <div class="metadata-item">
          <span>Work Location</span>
          <strong>${escapeHTML(proposal.workLocation || '—')}</strong>
        </div>

        <div class="metadata-item">
          <span>Break Starts</span>
          <strong>${escapeHTML(proposal.breakStart || '—')}</strong>
        </div>

        <div class="metadata-item">
          <span>Break Ends</span>
          <strong>${escapeHTML(proposal.breakEnd || '—')}</strong>
        </div>

        <div class="metadata-item">
          <span>Effective Date</span>
          <strong>${escapeHTML(formatDate(proposal.effectiveDate))}</strong>
        </div>
      </div>
    `;
  }

  /* ============================================================
     INDEXEDDB ATTACHMENTS

     IMPORTANT:
     Do not specify a database version here.
     The employee proposal page already opens version 2.
  ============================================================ */

  function openAttachmentDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB is not supported.'));
        return;
      }

      const request = indexedDB.open(DB_NAME);

      request.onsuccess = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(ATTACHMENT_STORE)) {
          db.close();

          reject(
            new Error('The schedule proposal attachment store was not found.')
          );

          return;
        }

        resolve(db);
      };

      request.onerror = () => reject(request.error);
    });
  }

  async function getAttachment(attachmentId) {
    const db = await openAttachmentDB();

    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(ATTACHMENT_STORE, 'readonly');

        const request = transaction
          .objectStore(ATTACHMENT_STORE)
          .get(attachmentId);

        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }

  let attachmentObjectURLs = [];

  function clearAttachmentURLs() {
    attachmentObjectURLs.forEach((url) => URL.revokeObjectURL(url));
    attachmentObjectURLs = [];
  }

  async function renderAttachments(proposal) {
    clearAttachmentURLs();

    const attachments = Array.isArray(proposal.attachments)
      ? proposal.attachments
      : [];

    if (!attachments.length) {
      reviewAttachments.innerHTML =
        '<p>No supporting attachments were submitted.</p>';
      return;
    }

    reviewAttachments.innerHTML = '<p>Loading attachments...</p>';

    const container = document.createElement('div');
    container.className = 'attachment-list';

    for (const attachment of attachments) {
      const item = document.createElement('div');
      item.className = 'attachment-item';

      const name = document.createElement('span');
      name.textContent = attachment.name || 'Attachment';

      const link = document.createElement('a');
      link.href = '#';
      link.textContent = 'Load file';
      link.addEventListener('click', async (event) => {
        event.preventDefault();

        link.textContent = 'Loading...';

        try {
          const record = await getAttachment(attachment.id);

          if (!record || !record.blob) {
            throw new Error('Attachment file not found.');
          }

          const url = URL.createObjectURL(record.blob);
          attachmentObjectURLs.push(url);

          const downloadLink = document.createElement('a');
          downloadLink.href = url;
          downloadLink.download =
            record.name || attachment.name || 'attachment';
          downloadLink.target = '_blank';
          downloadLink.rel = 'noopener';

          document.body.appendChild(downloadLink);
          downloadLink.click();
          downloadLink.remove();

          link.textContent = 'Open / Download';
        } catch (error) {
          console.error('Attachment error:', error);
          link.textContent = 'Unavailable';
          alert(error.message || 'Unable to open this attachment.');
        }
      });

      item.append(name, link);
      container.appendChild(item);
    }

    reviewAttachments.innerHTML = '';
    reviewAttachments.appendChild(container);
  }

  /* ============================================================
     OPEN REVIEW MODAL
  ============================================================ */

  async function openReview(proposalId) {
    proposals = getProposals();

    const proposal = proposals.find(
      (item) => String(item.id) === String(proposalId)
    );

    if (!proposal) return;

    selectedProposalId = proposal.id;

    const employee = getProposalEmployee(proposal);

    $('reviewTitle').textContent = `Proposal ${proposal.id}`;

    $('reviewSubtitle').textContent = `${employee.name} · ${employee.id}`;

    reviewMetadata.innerHTML = `
      <div class="metadata-item">
        <span>Employee</span>
        <strong>${escapeHTML(employee.name)}</strong>
      </div>

      <div class="metadata-item">
        <span>Employee ID</span>
        <strong>${escapeHTML(employee.id)}</strong>
      </div>

      <div class="metadata-item">
        <span>Department</span>
        <strong>${escapeHTML(employee.department)}</strong>
      </div>

      <div class="metadata-item">
        <span>Position</span>
        <strong>${escapeHTML(employee.position)}</strong>
      </div>

      <div class="metadata-item">
        <span>Proposal Type</span>
        <strong>${escapeHTML(proposal.type || '—')}</strong>
      </div>

      <div class="metadata-item">
        <span>Status</span>
        <strong>${escapeHTML(normalizeStatus(proposal.status))}</strong>
      </div>

      <div class="metadata-item">
        <span>Effective Period</span>
        <strong>${escapeHTML(getProposalPeriod(proposal))}</strong>
      </div>

      <div class="metadata-item">
        <span>Submitted</span>
        <strong>${escapeHTML(formatDateTime(proposal.submittedAt))}</strong>
      </div>
    `;

    renderCurrentSchedule(proposal.employeeId);
    renderProposedSchedule(proposal);

    reviewReason.textContent = proposal.reason || 'No reason provided.';

    reviewRemarks.value = proposal.adminRemarks || '';
    reviewMessage.textContent = '';

    const isPending = normalizeStatus(proposal.status) === 'Pending';

    approveButton.hidden = !isPending;
    rejectButton.hidden = !isPending;
    returnButton.hidden = !isPending;

    reviewRemarks.disabled = !isPending;

    if (!isPending) {
      reviewMessage.textContent = 'This proposal has already been reviewed.';
    }

    reviewModal.hidden = false;
    document.body.style.overflow = 'hidden';

    await renderAttachments(proposal);
  }

  /* ============================================================
     CLOSE REVIEW MODAL
  ============================================================ */

  function closeReview() {
    reviewModal.hidden = true;
    document.body.style.overflow = '';

    selectedProposalId = null;

    clearAttachmentURLs();
  }

  $('closeReviewModal').addEventListener('click', closeReview);
  $('cancelReview').addEventListener('click', closeReview);

  reviewModal
    .querySelector('[data-close-modal]')
    .addEventListener('click', closeReview);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !reviewModal.hidden) {
      closeReview();
    }
  });

  /* ============================================================
     CREATE REGULAR SCHEDULE OBJECT
     Matches admin-schedules.js record structure.
  ============================================================ */

  function createScheduleFromProposal(proposal, existingSchedule) {
    const schedule = {
      ...(existingSchedule || {}),

      id: existingSchedule?.id || `SCH-${Date.now()}`,

      employeeId: proposal.employeeId,

      scheduleType: existingSchedule?.scheduleType || 'Fixed Schedule',

      workPattern: proposal.workPattern || 'Monday – Friday',

      dailyHours: Number(proposal.dailyHours ?? 8),

      breakStart: proposal.breakStart || null,
      breakEnd: proposal.breakEnd || null,

      workLocation: proposal.workLocation || 'Office',

      effectiveFrom: proposal.effectiveDate || null,
      effectiveUntil: null,

      createdAt: existingSchedule?.createdAt || new Date().toISOString(),

      updatedAt: new Date().toISOString(),

      updatedBy: getAdminName(),
    };

    DAYS.forEach((day) => {
      const item = getDaySchedule(proposal.schedule, day);

      schedule[day] = {
        shift: item.shift || 'Off',
        start: item.shift === 'Off' ? null : item.start || null,
        end: item.shift === 'Off' ? null : item.end || null,
      };
    });

    return schedule;
  }

  /* ============================================================
     APPLY RECURRING APPROVAL
     
     Updates the existing regular schedule.
     If no schedule exists, creates one.
  ============================================================ */

  function applyRecurringSchedule(proposal) {
    const schedules = readArray(SCHEDULE_KEY);

    const existingIndex = schedules.findIndex(
      (schedule) => String(schedule.employeeId) === String(proposal.employeeId)
    );

    const existingSchedule =
      existingIndex >= 0 ? schedules[existingIndex] : null;

    const updatedSchedule = createScheduleFromProposal(
      proposal,
      existingSchedule
    );

    if (existingIndex >= 0) {
      schedules[existingIndex] = updatedSchedule;
    } else {
      schedules.push(updatedSchedule);
    }

    saveArray(SCHEDULE_KEY, schedules);
  }

  /* ============================================================
     APPLY TEMPORARY APPROVAL

     Saves a separate date-range override.
     Does not overwrite attendifySchedules.
  ============================================================ */

  function applyTemporaryOverride(proposal) {
    const overrides = readArray(OVERRIDE_KEY);

    const override = {
      id: `OVR-${Date.now()}`,

      proposalId: proposal.id,

      employeeId: proposal.employeeId,

      type: 'Temporary',

      effectiveDate: proposal.effectiveDate,
      endDate: proposal.endDate,

      workPattern: proposal.workPattern || 'Monday – Friday',

      workLocation: proposal.workLocation || 'Office',

      dailyHours: Number(proposal.dailyHours ?? 8),

      breakStart: proposal.breakStart || null,
      breakEnd: proposal.breakEnd || null,

      schedule: proposal.schedule,

      status: 'Active',

      createdAt: new Date().toISOString(),

      createdBy: getAdminName(),
    };

    overrides.push(override);

    saveArray(OVERRIDE_KEY, overrides);
  }

  /* ============================================================
     PROPOSAL DECISION
  ============================================================ */

  function processDecision(decision) {
    proposals = getProposals();

    const index = proposals.findIndex(
      (proposal) => String(proposal.id) === String(selectedProposalId)
    );

    if (index === -1) {
      reviewMessage.textContent = 'Proposal could not be found.';
      return;
    }

    const proposal = proposals[index];

    if (normalizeStatus(proposal.status) !== 'Pending') {
      reviewMessage.textContent = 'This proposal has already been reviewed.';
      return;
    }

    const remarks = reviewRemarks.value.trim();

    if (
      (decision === 'Rejected' || decision === 'Returned for Revision') &&
      !remarks
    ) {
      reviewMessage.textContent =
        'Please provide admin remarks before proceeding.';
      reviewRemarks.focus();
      return;
    }

    if (decision === 'Approved') {
      if (proposal.type === 'Temporary') {
        if (!proposal.endDate || proposal.endDate < proposal.effectiveDate) {
          reviewMessage.textContent =
            'The proposal has an invalid temporary date range.';
          return;
        }

        applyTemporaryOverride(proposal);
      } else if (proposal.type === 'Recurring') {
        applyRecurringSchedule(proposal);
      } else {
        reviewMessage.textContent =
          'Unknown proposal type. Approval was cancelled.';
        return;
      }
    }

    proposal.status = decision;
    proposal.adminRemarks = remarks;
    proposal.reviewedAt = new Date().toISOString();
    proposal.reviewedBy = getAdminName();

    proposal.history = Array.isArray(proposal.history) ? proposal.history : [];

    proposal.history.push({
      action: decision,
      by: getAdminName(),
      remarks,
      timestamp: proposal.reviewedAt,
    });

    proposals[index] = proposal;

    saveProposals(proposals);

    renderProposals();

    closeReview();

    const messages = {
      Approved: 'Proposal approved successfully.',
      Rejected: 'Proposal rejected.',
      'Returned for Revision':
        'Proposal returned to the employee for revision.',
    };

    alert(messages[decision] || 'Proposal updated.');
  }

  /* ============================================================
     DECISION BUTTONS
  ============================================================ */

  approveButton.addEventListener('click', () => {
    const confirmed = window.confirm(
      'Approve this schedule proposal?\n\n' +
        'The employee schedule or temporary override will be updated.'
    );

    if (confirmed) {
      processDecision('Approved');
    }
  });

  rejectButton.addEventListener('click', () => {
    processDecision('Rejected');
  });

  returnButton.addEventListener('click', () => {
    processDecision('Returned for Revision');
  });

  /* ============================================================
     TABLE ACTIONS
  ============================================================ */

  tableBody.addEventListener('click', (event) => {
    const button = event.target.closest('[data-proposal-id]');

    if (!button) return;

    openReview(button.dataset.proposalId);
  });

  /* ============================================================
     FILTER EVENTS
  ============================================================ */

  searchInput.addEventListener('input', renderProposals);
  statusFilter.addEventListener('change', renderProposals);
  typeFilter.addEventListener('change', renderProposals);

  $('clearProposalFilters').addEventListener('click', () => {
    searchInput.value = '';
    statusFilter.value = 'all';
    typeFilter.value = 'all';

    renderProposals();
  });

  $('refreshProposals').addEventListener('click', () => {
    proposals = getProposals();
    renderProposals();
  });

  /* ============================================================
     LOGOUT
  ============================================================ */

  $('logoutButton').addEventListener('click', () => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    sessionStorage.removeItem('attendifyReviewAttendance');

    window.location.href = 'index.html';
  });

  /* ============================================================
     MOBILE SIDEBAR
  ============================================================ */

  const sidebar = $('sidebar');
  const overlay = $('sidebarOverlay');
  const menuButton = $('mobileMenuButton');

  menuButton?.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });

  overlay?.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  });

  /* ============================================================
     CROSS-TAB UPDATES
  ============================================================ */

  window.addEventListener('storage', (event) => {
    if (
      event.key === PROPOSAL_KEY ||
      event.key === SCHEDULE_KEY ||
      event.key === OVERRIDE_KEY
    ) {
      proposals = getProposals();
      renderProposals();
    }
  });

  /* ============================================================
     INITIAL LOAD
  ============================================================ */

  renderProposals();
});
