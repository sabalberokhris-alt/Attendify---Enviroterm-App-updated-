document.addEventListener('DOMContentLoaded', () => {
  const SESSION_KEY = 'attendifyCurrentUser';
  const PROPOSAL_KEY = 'attendifyScheduleProposals';
  const DB_NAME = 'attendifyFiles';
  const DB_VERSION = 2;
  const STORE_NAME = 'scheduleProposalAttachments';
  const RETURNED = 'Returned for Revision';

  const $ = (id) => document.getElementById(id);

  const storedUser = sessionStorage.getItem(SESSION_KEY);

  if (!storedUser) {
    location.href = 'index.html';
    return;
  }

  let employee;

  try {
    employee = JSON.parse(storedUser);
  } catch (error) {
    sessionStorage.removeItem(SESSION_KEY);
    location.href = 'index.html';
    return;
  }

  if (!employee?.employeeId) {
    location.href = 'index.html';
    return;
  }

  const employeeId = String(employee.employeeId);

  const fullName =
    [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
    employee.name ||
    employeeId;

  $('headerEmployeeName').textContent = fullName;

  const form = $('proposalForm');
  const type = $('proposalType');
  const startDate = $('effectiveDate');
  const endDate = $('endDate');
  const fileInput = $('proposalAttachments');
  const submitButton = form.querySelector('[type="submit"]');

  let selectedFiles = [];
  let editingProposalId = null;

  const today = new Date();

  const localDate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(date.getDate()).padStart(2, '0')}`;

  const todayString = localDate(today);

  /* =========================================================
     PROPOSAL STORAGE
  ========================================================= */

  function readProposals() {
    try {
      const data = JSON.parse(localStorage.getItem(PROPOSAL_KEY) || '[]');

      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('Could not read schedule proposals:', error);
      return [];
    }
  }

  function saveProposals(items) {
    localStorage.setItem(PROPOSAL_KEY, JSON.stringify(items));
  }

  /* =========================================================
     INDEXEDDB ATTACHMENT STORAGE
  ========================================================= */

  function openDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        return reject(
          new Error('This browser does not support local attachment storage.')
        );
      }

      // Version 2 is intentional.
      // Do not downgrade the shared Attendify database.
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
          });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveAttachments(proposalId, files) {
    if (!files.length) return [];

    const db = await openDB();
    const saved = [];

    try {
      for (const file of files) {
        const unique = window.crypto?.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

        const id = `${proposalId}-${unique}`;

        await new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');

          tx.objectStore(STORE_NAME).put({
            id,
            proposalId,
            name: file.name,
            type: file.type || 'application/octet-stream',
            size: file.size,
            blob: file,
          });

          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
          tx.onabort = () =>
            reject(tx.error || new Error('Attachment save was cancelled.'));
        });

        saved.push({
          id,
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
        });
      }

      return saved;
    } finally {
      db.close();
    }
  }

  /* =========================================================
     HELPERS
  ========================================================= */

  function escapeHTML(value) {
    return String(value ?? '').replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        }[c])
    );
  }

  function statusClass(status) {
    return String(status || 'pending')
      .toLowerCase()
      .replaceAll(' ', '-');
  }

  function formatDate(value) {
    if (!value) return '—';

    const d = new Date(`${value}T00:00:00`);

    return Number.isNaN(d.getTime())
      ? value
      : d.toLocaleDateString('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
  }

  function showMessage(message, isError = false) {
    $('formMessage').textContent = message;
    $('formMessage').classList.toggle('error', isError);
  }

  function makeProposalId() {
    return `SP-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
  }

  /* =========================================================
     RENDER EMPLOYEE PROPOSALS
  ========================================================= */

  function renderMine() {
    const filter = $('myProposalFilter').value;

    const rows = readProposals()
      .filter((p) => String(p.employeeId) === employeeId)
      .filter((p) => filter === 'All' || p.status === filter)
      .sort(
        (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0)
      );

    $('myProposalsBody').innerHTML = rows
      .map((p) => {
        const period =
          p.type === 'Temporary'
            ? `${formatDate(p.effectiveDate)} – ${formatDate(p.endDate)}`
            : `From ${formatDate(p.effectiveDate)} · Ongoing`;

        const action =
          p.status === RETURNED
            ? `<button
             type="button"
             class="revise-proposal-button"
             data-revise-id="${escapeHTML(p.id)}">
             Revise
           </button>`
            : '—';

        return `
        <tr>
          <td>${escapeHTML(p.id)}</td>
          <td>${escapeHTML(p.type)}</td>
          <td>${escapeHTML(period)}</td>
          <td>${formatDate((p.submittedAt || '').slice(0, 10))}</td>

          <td>
            <span class="status-pill ${statusClass(p.status)}">
              ${escapeHTML(p.status)}
            </span>
          </td>

          <td>${escapeHTML(p.adminRemarks || '—')}</td>
          <td>${action}</td>
        </tr>
      `;
      })
      .join('');

    $('myProposalsEmpty').hidden = rows.length > 0;
  }

  /* =========================================================
     PROPOSAL TYPE
  ========================================================= */

  function toggleEndDate() {
    const temporary = type.value === 'Temporary';

    $('endDateField').hidden = !temporary;
    endDate.required = temporary;

    if (!temporary) {
      endDate.value = '';
    }
  }

  type.addEventListener('change', toggleEndDate);

  startDate.min = todayString;
  endDate.min = todayString;

  toggleEndDate();

  startDate.addEventListener('change', () => {
    endDate.min = startDate.value || todayString;
  });

  /* =========================================================
     REASON CHARACTER COUNTER
  ========================================================= */

  $('proposalReason').addEventListener('input', (e) => {
    $('reasonCount').textContent = e.target.value.length;
  });

  /* =========================================================
     ATTACHMENT PREVIEW
  ========================================================= */

  function renderAttachmentPreview(existing = []) {
    const oldFiles = existing.length
      ? `
        <p class="existing-attachments-note">
          ${existing.length} existing attachment(s) will be retained.
          You may add more files below.
        </p>
      `
      : '';

    const newFiles = selectedFiles
      .map(
        (file) =>
          `
        <span class="attachment-chip">
          ${escapeHTML(file.name)}
          · ${(file.size / 1024 / 1024).toFixed(2)} MB
        </span>
      `
      )
      .join('');

    $('attachmentList').innerHTML = oldFiles + newFiles;
  }

  fileInput.addEventListener('change', () => {
    selectedFiles = Array.from(fileInput.files || []);
    renderAttachmentPreview();
  });

  /* =========================================================
     COPY MONDAY SCHEDULE
  ========================================================= */

  $('copyMondayButton').addEventListener('click', () => {
    const monday = document.querySelector('[data-day="monday"]');

    ['tuesday', 'wednesday', 'thursday', 'friday'].forEach((day) => {
      const row = document.querySelector(`[data-day="${day}"]`);

      row.querySelector('.day-shift').value =
        monday.querySelector('.day-shift').value;

      row.querySelector('.day-start').value =
        monday.querySelector('.day-start').value;

      row.querySelector('.day-end').value =
        monday.querySelector('.day-end').value;
    });
  });

  /* =========================================================
     COLLECT PROPOSED WEEKLY SCHEDULE
  ========================================================= */

  function collectSchedule() {
    const schedule = {};

    document.querySelectorAll('.shift-row').forEach((row) => {
      const day = row.dataset.day;
      const shift = row.querySelector('.day-shift').value;

      schedule[day] =
        shift === 'Off'
          ? {
              shift: 'Off',
              start: null,
              end: null,
            }
          : {
              shift,
              start: row.querySelector('.day-start').value,
              end: row.querySelector('.day-end').value,
            };
    });

    return schedule;
  }

  /* =========================================================
     SCHEDULE VALIDATION
  ========================================================= */

  function validateSchedule(schedule) {
    for (const [day, shift] of Object.entries(schedule)) {
      if (
        shift.shift !== 'Off' &&
        (!shift.start || !shift.end || shift.start === shift.end)
      ) {
        return `${
          day[0].toUpperCase() + day.slice(1)
        } needs valid start and end times.`;
      }
    }

    return Object.values(schedule).some((s) => s.shift !== 'Off')
      ? ''
      : 'Please select at least one working day.';
  }

  /* =========================================================
     RETURN TO NORMAL FORM MODE
  ========================================================= */

  function setNormalMode() {
    editingProposalId = null;

    if ($('revisionNotice')) {
      $('revisionNotice').hidden = true;
    }

    const heading = form.querySelector('.proposal-card-heading h3');
    const description = form.querySelector('.proposal-card-heading p');

    if (heading) {
      heading.textContent = 'Submit a proposal';
    }

    if (description) {
      description.textContent =
        'Complete the details below and send your request for review.';
    }

    submitButton.innerHTML = 'Submit proposal <span>→</span>';

    startDate.min = todayString;
    endDate.min = todayString;
  }

  /* =========================================================
     LOAD EXISTING PROPOSAL FOR REVISION
  ========================================================= */

  function loadProposalForRevision(p) {
    editingProposalId = p.id;

    type.value = p.type || 'Temporary';

    toggleEndDate();

    startDate.value = p.effectiveDate || '';
    endDate.value = p.endDate || '';

    // Permit the original effective date if it has since passed.
    startDate.min = '';
    endDate.min = startDate.value || '';

    $('workPattern').value = p.workPattern || 'Monday – Friday';
    $('workLocation').value = p.workLocation || 'Office';
    $('dailyHours').value = p.dailyHours ?? 8;

    $('breakStart').value = p.breakStart || '12:00';
    $('breakEnd').value = p.breakEnd || '13:00';

    // Restore weekly schedule.
    document.querySelectorAll('.shift-row').forEach((row) => {
      const saved = p.schedule?.[row.dataset.day];

      if (!saved) return;

      row.querySelector('.day-shift').value = saved.shift || 'Off';
      row.querySelector('.day-start').value = saved.start || '';
      row.querySelector('.day-end').value = saved.end || '';
    });

    // Restore reason.
    $('proposalReason').value = p.reason || '';
    $('reasonCount').textContent = $('proposalReason').value.length;

    // Clear newly selected files.
    // Existing attachments remain linked to the proposal.
    selectedFiles = [];
    fileInput.value = '';

    renderAttachmentPreview(Array.isArray(p.attachments) ? p.attachments : []);

    // Display administrator feedback.
    if ($('revisionNotice')) {
      $('revisionRemarks').textContent =
        p.adminRemarks || 'Please review and update your proposal.';

      $('revisionNotice').hidden = false;
    }

    const heading = form.querySelector('.proposal-card-heading h3');
    const description = form.querySelector('.proposal-card-heading p');

    if (heading) {
      heading.textContent = 'Revise your proposal';
    }

    if (description) {
      description.textContent = `Update proposal ${p.id} based on the administrator's feedback.`;
    }

    submitButton.innerHTML = 'Resubmit proposal <span>→</span>';

    showMessage('');

    form.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  /* =========================================================
     REVISION BUTTON
  ========================================================= */

  $('myProposalsBody').addEventListener('click', (event) => {
    const button = event.target.closest('[data-revise-id]');

    if (!button) return;

    const p = readProposals().find(
      (item) =>
        String(item.id) === button.dataset.reviseId &&
        String(item.employeeId) === employeeId &&
        item.status === RETURNED
    );

    if (p) {
      loadProposalForRevision(p);
    } else {
      renderMine();
    }
  });

  /* =========================================================
     CANCEL REVISION
  ========================================================= */

  $('cancelRevisionButton')?.addEventListener('click', () => {
    form.reset();

    selectedFiles = [];
    fileInput.value = '';

    $('attachmentList').innerHTML = '';
    $('reasonCount').textContent = '0';

    setNormalMode();
    toggleEndDate();

    showMessage('');
    renderMine();
  });

  /* =========================================================
     RESET FORM
  ========================================================= */

  form.addEventListener('reset', () => {
    setTimeout(() => {
      selectedFiles = [];

      $('attachmentList').innerHTML = '';
      $('reasonCount').textContent = '0';

      setNormalMode();
      toggleEndDate();
    }, 0);
  });

  /* =========================================================
     SUBMIT / RESUBMIT PROPOSAL
  ========================================================= */

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    showMessage('');

    // Validate effective date.
    if (!startDate.value) {
      return showMessage('Please select an effective date.', true);
    }

    // Validate temporary end date.
    if (type.value === 'Temporary') {
      if (!endDate.value) {
        return showMessage(
          'Please select an end date for a temporary proposal.',
          true
        );
      }

      if (endDate.value < startDate.value) {
        return showMessage(
          'End date must be on or after the effective date.',
          true
        );
      }
    }

    // Validate attachments.
    if (selectedFiles.some((file) => file.size > 8 * 1024 * 1024)) {
      return showMessage('Each attachment must be 8 MB or smaller.', true);
    }

    // Validate schedule.
    const schedule = collectSchedule();
    const invalid = validateSchedule(schedule);

    if (invalid) {
      return showMessage(invalid, true);
    }

    const wasRevision = Boolean(editingProposalId);

    submitButton.disabled = true;
    submitButton.textContent = wasRevision
      ? 'Resubmitting...'
      : 'Submitting...';

    try {
      const proposals = readProposals();
      const now = new Date().toISOString();

      let updated;

      /* -----------------------------------------
         REVISION / RESUBMISSION
      ----------------------------------------- */

      if (wasRevision) {
        const index = proposals.findIndex(
          (p) =>
            String(p.id) === String(editingProposalId) &&
            String(p.employeeId) === employeeId &&
            p.status === RETURNED
        );

        if (index < 0) {
          throw new Error(
            'This proposal is no longer available for revision. Refresh the page and check its latest status.'
          );
        }

        const original = proposals[index];

        // Save additional attachments using the original proposal ID.
        const addedAttachments = await saveAttachments(
          original.id,
          selectedFiles
        );

        const history = Array.isArray(original.history)
          ? [...original.history]
          : [];

        history.push({
          action: 'Resubmitted',
          date: now,
          by: employeeId,
          remarks: 'Employee revised and resubmitted the proposal.',
        });

        updated = {
          ...original,

          type: type.value,

          effectiveDate: startDate.value,

          endDate: type.value === 'Temporary' ? endDate.value : null,

          workPattern: $('workPattern').value,
          workLocation: $('workLocation').value,

          dailyHours: Number($('dailyHours').value || 8),

          breakStart: $('breakStart').value,
          breakEnd: $('breakEnd').value,

          schedule,

          reason: $('proposalReason').value.trim(),

          // Retain old attachments and append new ones.
          attachments: [
            ...(Array.isArray(original.attachments)
              ? original.attachments
              : []),
            ...addedAttachments,
          ],

          status: 'Pending',

          adminRemarks: '',

          reviewedAt: null,
          reviewedBy: null,

          updatedAt: now,

          history,
        };

        // Replace the original proposal instead of creating a duplicate.
        proposals[index] = updated;
      } else {

      /* -----------------------------------------
         NEW PROPOSAL
      ----------------------------------------- */
        const id = makeProposalId();

        const attachments = await saveAttachments(id, selectedFiles);

        updated = {
          id,

          employeeId,
          employeeName: fullName,

          department: employee.department || employee.departmentName || '—',

          position: employee.position || employee.jobTitle || '—',

          type: type.value,

          effectiveDate: startDate.value,

          endDate: type.value === 'Temporary' ? endDate.value : null,

          workPattern: $('workPattern').value,
          workLocation: $('workLocation').value,

          dailyHours: Number($('dailyHours').value || 8),

          breakStart: $('breakStart').value,
          breakEnd: $('breakEnd').value,

          schedule,

          reason: $('proposalReason').value.trim(),

          attachments,

          status: 'Pending',

          adminRemarks: '',

          submittedAt: now,

          reviewedAt: null,
          reviewedBy: null,

          history: [
            {
              action: 'Submitted',
              date: now,
              by: employeeId,
              remarks: 'Employee submitted the proposal.',
            },
          ],
        };

        proposals.push(updated);
      }

      /* -----------------------------------------
         SAVE AND REFRESH
      ----------------------------------------- */

      saveProposals(proposals);

      form.reset();

      selectedFiles = [];
      fileInput.value = '';

      $('attachmentList').innerHTML = '';
      $('reasonCount').textContent = '0';

      setNormalMode();
      toggleEndDate();

      renderMine();

      showMessage(
        wasRevision
          ? 'Proposal resubmitted successfully.'
          : 'Proposal submitted successfully.'
      );
    } catch (error) {
      console.error('Could not save schedule proposal:', error);

      showMessage(
        error.message ||
          'Something went wrong while saving your proposal. Please try again.',
        true
      );
    } finally {
      submitButton.disabled = false;

      submitButton.innerHTML = editingProposalId
        ? 'Resubmit proposal <span>→</span>'
        : 'Submit proposal <span>→</span>';
    }
  });

  /* =========================================================
     FILTER
  ========================================================= */

  $('myProposalFilter').addEventListener('change', renderMine);

  /* =========================================================
     LOGOUT
  ========================================================= */

  $('logoutButton').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    location.href = 'index.html';
  });

  /* =========================================================
     MOBILE SIDEBAR
  ========================================================= */

  const menu = $('mobileMenuButton');
  const sidebar = $('sidebar');
  const overlay = $('sidebarOverlay');

  menu?.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });

  overlay?.addEventListener('click', () => {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  });

  /* =========================================================
     CROSS-TAB UPDATES
  ========================================================= */

  window.addEventListener('storage', (event) => {
    if (event.key === PROPOSAL_KEY) {
      renderMine();
    }
  });

  /* =========================================================
     INITIAL LOAD
  ========================================================= */

  renderMine();
});
