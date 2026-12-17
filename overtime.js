/* =========================================================
   ATTENDIFY — EMPLOYEE OVERTIME APPLICATIONS
   ---------------------------------------------------------
   FRONTEND PROTOTYPE

   Shared storage:
   localStorage → attendifyOvertimeApplications

   Employee session:
   sessionStorage → attendifyCurrentUser

   BACKEND LATER:
   Replace localStorage with authenticated API requests.
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  /* =======================================================
     EMPLOYEE SESSION
  ======================================================= */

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

  const employeeName = [employee.firstName, employee.lastName]
    .filter(Boolean)
    .join(' ');

  /* =======================================================
     ELEMENTS
  ======================================================= */

  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const mobileMenuButton = document.getElementById('mobileMenuButton');
  const logoutButton = document.getElementById('logoutButton');

  const headerEmployeeName = document.getElementById('headerEmployeeName');
  const headerAvatar = document.getElementById('headerAvatar');
  const currentDate = document.getElementById('currentDate');

  const overtimeForm = document.getElementById('overtimeForm');
  const overtimeType = document.getElementById('overtimeType');
  const overtimeProjectSite = document.getElementById('overtimeProjectSite');
  const overtimeStartDate = document.getElementById('overtimeStartDate');
  const overtimeEndDate = document.getElementById('overtimeEndDate');
  const overtimeDailySchedule = document.getElementById(
    'overtimeDailySchedule'
  );
  const overtimeAttachments = document.getElementById('overtimeAttachments');
  const overtimeAttachmentList = document.getElementById(
    'overtimeAttachmentList'
  );
  const calculatedHours = document.getElementById('calculatedHours');
  const hoursDescription = document.getElementById('hoursDescription');
  const overtimeReason = document.getElementById('overtimeReason');
  const reasonCounter = document.getElementById('reasonCounter');
  const overtimeTypeHint = document.getElementById('overtimeTypeHint');
  const overtimeFormMessage = document.getElementById('overtimeFormMessage');

  const overtimeSearch = document.getElementById('overtimeSearch');
  const overtimeStatusFilter = document.getElementById('overtimeStatusFilter');
  const overtimeTableBody = document.getElementById('overtimeTableBody');
  const overtimeEmpty = document.getElementById('overtimeEmpty');
  const overtimeRecordCount = document.getElementById('overtimeRecordCount');

  const totalApplications = document.getElementById('totalApplications');
  const pendingApplications = document.getElementById('pendingApplications');
  const approvedApplications = document.getElementById('approvedApplications');
  const rejectedApplications = document.getElementById('rejectedApplications');
  let editingApplicationId = null;
  let isSubmittingForm = false;
  let selectedAttachments = [];
  const MAX_ATTACHMENT_COUNT = 5;
  const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
  const ALLOWED_ATTACHMENT_TYPES = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
  ];

  /* =======================================================
     HEADER
  ======================================================= */

  if (headerEmployeeName) {
    headerEmployeeName.textContent = employeeName;
  }

  if (headerAvatar) {
    headerAvatar.textContent = getInitials(employeeName);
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
    sessionStorage.removeItem('attendifyCurrentUser');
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
     ATTACHMENT STORAGE — INDEXEDDB
  ======================================================= */

  const ATTACHMENT_DB_NAME = 'attendifyFiles';
  const ATTACHMENT_STORE_NAME = 'overtimeAttachments';

  function openAttachmentDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('This browser does not support file storage.'));
        return;
      }

      const request = indexedDB.open(ATTACHMENT_DB_NAME, 1);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(ATTACHMENT_STORE_NAME)) {
          database.createObjectStore(ATTACHMENT_STORE_NAME, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveAttachmentFile(id, file) {
    const database = await openAttachmentDatabase();

    return new Promise((resolve, reject) => {
      const transaction = database.transaction(
        ATTACHMENT_STORE_NAME,
        'readwrite'
      );
      transaction.objectStore(ATTACHMENT_STORE_NAME).put({
        id,
        name: file.name,
        type: file.type,
        size: file.size,
        blob: file,
      });

      transaction.oncomplete = () => {
        database.close();
        resolve();
      };

      transaction.onerror = () => {
        database.close();
        reject(transaction.error);
      };
    });
  }

  async function deleteAttachmentFile(id) {
    const database = await openAttachmentDatabase();

    return new Promise((resolve, reject) => {
      const transaction = database.transaction(
        ATTACHMENT_STORE_NAME,
        'readwrite'
      );
      transaction.objectStore(ATTACHMENT_STORE_NAME).delete(id);

      transaction.oncomplete = () => {
        database.close();
        resolve();
      };

      transaction.onerror = () => {
        database.close();
        reject(transaction.error);
      };
    });
  }

  function createAttachmentId() {
    return `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function renderAttachmentList() {
    overtimeAttachmentList.innerHTML = '';

    if (!selectedAttachments.length) {
      const empty = document.createElement('p');
      empty.className = 'overtime-attachment-empty';
      empty.textContent = 'No files attached.';
      overtimeAttachmentList.appendChild(empty);
      return;
    }

    selectedAttachments.forEach((attachment, index) => {
      const item = document.createElement('div');
      item.className = 'overtime-attachment-item';

      const details = document.createElement('div');
      details.className = 'overtime-attachment-details';

      const name = document.createElement('strong');
      name.textContent = attachment.name;

      const size = document.createElement('small');
      size.textContent = `${(attachment.size / (1024 * 1024)).toFixed(2)} MB`;

      details.append(name, size);

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'overtime-attachment-remove';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () => {
        selectedAttachments.splice(index, 1);
        renderAttachmentList();
      });

      item.append(details, remove);
      overtimeAttachmentList.appendChild(item);
    });
  }

  overtimeAttachments?.addEventListener('change', () => {
    const incomingFiles = Array.from(overtimeAttachments.files || []);
    const currentCount = selectedAttachments.length;

    for (const file of incomingFiles) {
      if (selectedAttachments.length >= MAX_ATTACHMENT_COUNT) {
        showFormMessage(
          `You can attach a maximum of ${MAX_ATTACHMENT_COUNT} files.`,
          'error'
        );
        break;
      }

      const allowedType = ALLOWED_ATTACHMENT_TYPES.includes(file.type);
      const allowedExtension = /\\.(pdf|doc|docx|jpe?g|png)$/i.test(file.name);

      if (!allowedType && !allowedExtension) {
        showFormMessage(
          `"${file.name}" is not an accepted file type.`,
          'error'
        );
        continue;
      }

      if (file.size > MAX_ATTACHMENT_SIZE) {
        showFormMessage(
          `"${file.name}" exceeds the 10 MB file-size limit.`,
          'error'
        );
        continue;
      }

      selectedAttachments.push({
        id: createAttachmentId(),
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        file,
        isNew: true,
      });
    }

    overtimeAttachments.value = '';
    renderAttachmentList();

    if (selectedAttachments.length > currentCount) {
      clearFormMessage();
    }
  });

  function getMyApplications() {
    return getOvertimeApplications()
      .filter(
        (application) =>
          String(application.employeeId) === String(employee.employeeId)
      )
      .sort((a, b) =>
        String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''))
      );
  }

  /* =======================================================
     DATE AND TIME HELPERS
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

  function calculateHours(start, end) {
    if (!start || !end) return 0;

    const [startHour, startMinute] = start.split(':').map(Number);
    const [endHour, endMinute] = end.split(':').map(Number);

    let startMinutes = startHour * 60 + startMinute;
    let endMinutes = endHour * 60 + endMinute;

    // Supports overnight overtime.
    if (endMinutes <= startMinutes) {
      endMinutes += 24 * 60;
    }

    return (endMinutes - startMinutes) / 60;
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

  /* =======================================================
     DATE RANGE AND DAILY SCHEDULE
  ======================================================= */

  function parseLocalDate(dateString) {
    if (!dateString) return null;
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  function formatDateInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getDateRange(startDate, endDate) {
    const start = parseLocalDate(startDate);
    const end = parseLocalDate(endDate);
    const dates = [];

    if (!start || !end || end < start) return dates;

    const cursor = new Date(start);

    while (cursor <= end && dates.length <= 90) {
      dates.push(formatDateInput(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    return dates;
  }

  function getDailyScheduleRows() {
    return Array.from(
      overtimeDailySchedule.querySelectorAll('.overtime-daily-row')
    );
  }

  function updateCalculatedHours() {
    let total = 0;

    getDailyScheduleRows().forEach((row) => {
      const enabled = row.querySelector('[data-ot-active]')?.checked;
      const start = row.querySelector('[data-ot-start]')?.value;
      const end = row.querySelector('[data-ot-end]')?.value;
      const hours = enabled ? calculateHours(start, end) : 0;

      const hoursOutput = row.querySelector('[data-ot-hours]');
      if (hoursOutput) hoursOutput.textContent = hours.toFixed(2);

      total += hours;
    });

    calculatedHours.textContent = total.toFixed(2);
  }

  function renderDailySchedule(entries = []) {
    const startDate = overtimeStartDate.value;
    const endDate = overtimeEndDate.value;
    const dates = getDateRange(startDate, endDate);

    overtimeDailySchedule.innerHTML = '';

    if (!dates.length) {
      const placeholder = document.createElement('div');
      placeholder.className = 'overtime-schedule-placeholder';
      placeholder.textContent =
        'Select a valid start date and end date to generate daily schedules.';
      overtimeDailySchedule.appendChild(placeholder);
      calculatedHours.textContent = '0.00';
      return;
    }

    if (dates.length > 90) {
      const warning = document.createElement('div');
      warning.className = 'overtime-schedule-placeholder';
      warning.textContent =
        'Please select a period of 90 days or fewer per application.';
      overtimeDailySchedule.appendChild(warning);
      calculatedHours.textContent = '0.00';
      return;
    }

    dates.forEach((date) => {
      const existing = entries.find((entry) => entry.date === date);
      const row = document.createElement('div');
      row.className = 'overtime-daily-row';
      row.dataset.date = date;

      const dateLabel = document.createElement('div');
      dateLabel.className = 'overtime-daily-date';
      dateLabel.textContent = formatDate(date);

      const includeLabel = document.createElement('label');
      includeLabel.className = 'overtime-daily-toggle';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = existing ? true : false;
      checkbox.setAttribute('data-ot-active', '');

      const toggleText = document.createElement('span');
      toggleText.textContent = 'OT scheduled';
      includeLabel.append(checkbox, toggleText);

      const startGroup = document.createElement('div');
      startGroup.className = 'overtime-daily-time-group';
      const startLabel = document.createElement('label');
      startLabel.textContent = 'Start';
      const startInput = document.createElement('input');
      startInput.type = 'time';
      startInput.value = existing?.startTime || '';
      startInput.setAttribute('data-ot-start', '');
      startInput.disabled = !checkbox.checked;
      startGroup.append(startLabel, startInput);

      const endGroup = document.createElement('div');
      endGroup.className = 'overtime-daily-time-group';
      const endLabel = document.createElement('label');
      endLabel.textContent = 'End';
      const endInput = document.createElement('input');
      endInput.type = 'time';
      endInput.value = existing?.endTime || '';
      endInput.setAttribute('data-ot-end', '');
      endInput.disabled = !checkbox.checked;
      endGroup.append(endLabel, endInput);

      const hours = document.createElement('div');
      hours.className = 'overtime-daily-hours';
      hours.innerHTML =
        '<small>Hours</small><strong data-ot-hours>0.00</strong>';

      checkbox.addEventListener('change', () => {
        startInput.disabled = !checkbox.checked;
        endInput.disabled = !checkbox.checked;
        updateCalculatedHours();
      });

      startInput.addEventListener('input', updateCalculatedHours);
      endInput.addEventListener('input', updateCalculatedHours);

      row.append(dateLabel, includeLabel, startGroup, endGroup, hours);
      overtimeDailySchedule.appendChild(row);
    });

    updateCalculatedHours();
  }

  function updateApplicationType() {
    const isPostOT = overtimeType.value === 'Post-OT Claim';

    if (overtimeTypeHint) {
      overtimeTypeHint.textContent = isPostOT
        ? 'Enter the actual overtime dates and hours already worked.'
        : 'Request approval before performing overtime work.';
    }

    if (hoursDescription) {
      hoursDescription.textContent = isPostOT
        ? 'Calculated actual overtime duration across the selected dates. Administrator approval is still required.'
        : 'Calculated requested overtime duration across the selected dates. Approval is not automatic.';
    }

    if (overtimeStartDate && overtimeEndDate) {
      const today = getTodayString();
      overtimeStartDate.min = isPostOT ? '' : today;
      overtimeEndDate.min = isPostOT ? '' : today;
      overtimeStartDate.max = isPostOT ? today : '';
      overtimeEndDate.max = isPostOT ? today : '';
    }

    updateCalculatedHours();
  }

  overtimeType?.addEventListener('change', updateApplicationType);

  overtimeStartDate?.addEventListener('change', () => {
    if (
      overtimeEndDate.value &&
      overtimeEndDate.value < overtimeStartDate.value
    ) {
      overtimeEndDate.value = overtimeStartDate.value;
    }
    renderDailySchedule();
  });

  overtimeEndDate?.addEventListener('change', () => {
    if (
      overtimeStartDate.value &&
      overtimeEndDate.value < overtimeStartDate.value
    ) {
      overtimeStartDate.value = overtimeEndDate.value;
    }
    renderDailySchedule();
  });

  /* =======================================================
     REASON COUNTER
  ======================================================= */

  overtimeReason?.addEventListener('input', () => {
    reasonCounter.textContent = `${overtimeReason.value.length} / 1000`;
  });

  /* =======================================================
     FORM MESSAGE
  ======================================================= */

  function showFormMessage(message, type) {
    overtimeFormMessage.textContent = message;
    overtimeFormMessage.className = `overtime-form-message visible ${type}`;
  }

  function clearFormMessage() {
    overtimeFormMessage.textContent = '';
    overtimeFormMessage.className = 'overtime-form-message';
  }

  /* =======================================================
     SUBMIT APPLICATION
  ======================================================= */

  overtimeForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormMessage();

    const type = overtimeType.value;
    const projectSite = overtimeProjectSite.value.trim();
    const startDate = overtimeStartDate.value;
    const endDate = overtimeEndDate.value;
    const reason = overtimeReason.value.trim();

    if (!projectSite || !startDate || !endDate || !reason) {
      showFormMessage(
        'Please complete all required fields, including the project or site.',
        'error'
      );
      return;
    }

    if (endDate < startDate) {
      showFormMessage(
        'The end date cannot be earlier than the start date.',
        'error'
      );
      return;
    }

    const dates = getDateRange(startDate, endDate);

    if (!dates.length || dates.length > 90) {
      showFormMessage(
        'Please select a valid overtime period of 90 days or fewer.',
        'error'
      );
      return;
    }

    if (type === 'Advance OT' && startDate < getTodayString()) {
      showFormMessage(
        'Advance OT applications must start today or on a future date.',
        'error'
      );
      return;
    }

    if (type === 'Post-OT Claim' && endDate > getTodayString()) {
      showFormMessage(
        'Post-OT claims can only include dates up to today.',
        'error'
      );
      return;
    }

    const dailyEntries = [];
    let totalHours = 0;
    let invalidDailyEntry = false;

    getDailyScheduleRows().forEach((row) => {
      const active = row.querySelector('[data-ot-active]')?.checked;
      if (!active) return;

      const date = row.dataset.date;
      const startTime = row.querySelector('[data-ot-start]')?.value;
      const endTime = row.querySelector('[data-ot-end]')?.value;
      const hours = calculateHours(startTime, endTime);

      if (!startTime || !endTime || hours <= 0 || hours > 24) {
        invalidDailyEntry = true;
        return;
      }

      totalHours += hours;

      dailyEntries.push({
        date,
        startTime,
        endTime,
        hours,
        requestedHours: type === 'Advance OT' ? hours : null,
        actualHours: type === 'Post-OT Claim' ? hours : null,
        approvedHours: null,
      });
    });

    if (invalidDailyEntry) {
      showFormMessage(
        'Please enter valid start and end times for every selected overtime date.',
        'error'
      );
      return;
    }

    if (!dailyEntries.length) {
      showFormMessage(
        'Select at least one date with an overtime schedule.',
        'error'
      );
      return;
    }

    if (reason.length < 10) {
      showFormMessage(
        'Please provide a more detailed justification (at least 10 characters).',
        'error'
      );
      return;
    }

    const applications = getOvertimeApplications();
    const isRevision = Boolean(editingApplicationId);
    let existing = null;

    if (isRevision) {
      const index = applications.findIndex(
        (item) =>
          item.id === editingApplicationId &&
          String(item.employeeId) === String(employee.employeeId)
      );

      if (
        index === -1 ||
        applications[index].status !== 'Returned for Revision'
      ) {
        showFormMessage('This application can no longer be revised.', 'error');
        return;
      }

      existing = applications[index];
    }

    try {
      const previousAttachments = existing?.attachments || [];
      const savedAttachments = [];

      for (const attachment of selectedAttachments) {
        if (attachment.isNew && attachment.file) {
          await saveAttachmentFile(attachment.id, attachment.file);
        }

        savedAttachments.push({
          id: attachment.id,
          name: attachment.name,
          type: attachment.type,
          size: attachment.size,
        });
      }

      const now = new Date().toISOString();

      if (isRevision) {
        existing.projectSite = projectSite;
        existing.type = type;
        existing.date = startDate;
        existing.dateRange = { startDate, endDate };
        existing.dailyEntries = dailyEntries;
        existing.startTime = dailyEntries[0]?.startTime || null;
        existing.endTime =
          dailyEntries[dailyEntries.length - 1]?.endTime || null;
        existing.requestedHours = type === 'Advance OT' ? totalHours : null;
        existing.actualHours = type === 'Post-OT Claim' ? totalHours : null;
        existing.approvedHours = null;
        existing.reason = reason;
        existing.attachments = savedAttachments;
        existing.status = 'Pending';
        existing.adminRemarks = '';
        existing.reviewedBy = '';
        existing.reviewedAt = null;
        existing.updatedAt = now;
        existing.history = existing.history || [];
        existing.history.push({
          action: 'Resubmitted',
          by: employeeName,
          remarks: 'Employee revised and resubmitted the application.',
          timestamp: now,
        });
      } else {
        applications.push({
          id: `OT-${Date.now()}`,
          employeeId: employee.employeeId,
          employeeName,
          department: employee.department || '',
          position: employee.position || '',
          projectSite,
          type,
          date: startDate,
          dateRange: { startDate, endDate },
          dailyEntries,
          startTime: dailyEntries[0]?.startTime || null,
          endTime: dailyEntries[dailyEntries.length - 1]?.endTime || null,
          requestedHours: type === 'Advance OT' ? totalHours : null,
          actualHours: type === 'Post-OT Claim' ? totalHours : null,
          approvedHours: null,
          reason,
          attachments: savedAttachments,
          status: 'Pending',
          adminRemarks: '',
          reviewedBy: '',
          reviewedAt: null,
          history: [
            {
              action: 'Submitted',
              by: employeeName,
              remarks: 'Application submitted.',
              timestamp: now,
            },
          ],
          submittedAt: now,
          updatedAt: now,
        });
      }

      saveOvertimeApplications(applications);

      // Remove files that the employee removed while revising.
      const retainedIds = new Set(savedAttachments.map((item) => item.id));
      for (const oldAttachment of previousAttachments) {
        if (!retainedIds.has(oldAttachment.id)) {
          await deleteAttachmentFile(oldAttachment.id).catch((error) => {
            console.warn('Unable to remove an old attachment:', error);
          });
        }
      }

      editingApplicationId = null;
      selectedAttachments = [];
      isSubmittingForm = true;
      overtimeForm.reset();
      setTimeout(() => {
        isSubmittingForm = false;
      }, 0);
      overtimeAttachments.value = '';
      renderAttachmentList();
      reasonCounter.textContent = '0 / 1000';
      calculatedHours.textContent = '0.00';
      document.getElementById('submitOvertimeButton').textContent =
        'Submit Application →';
      overtimeDailySchedule.innerHTML =
        '<div class="overtime-schedule-placeholder">Select a start date and end date to generate daily schedules.</div>';

      updateApplicationType();

      showFormMessage(
        isRevision
          ? 'Your revised application has been resubmitted successfully.'
          : `Your ${type} application has been submitted successfully.`,
        'success'
      );

      renderApplications();
      renderSummary();
    } catch (error) {
      console.error('Unable to submit overtime application:', error);
      showFormMessage(
        'Your application could not be saved. Please try again. If the problem continues, check your browser storage.',
        'error'
      );
    }
  });

  /* =======================================================
     STATUS DISPLAY
  ======================================================= */

  function getStatusClass(status) {
    return String(status || 'Pending')
      .toLowerCase()
      .replace(/\s+/g, '-');
  }

  function getHoursDisplay(application) {
    if (application.type === 'Advance OT') {
      return Number(application.requestedHours || 0).toFixed(2);
    }

    return '—';
  }

  /* =======================================================
     RENDER APPLICATION HISTORY
  ======================================================= */

  function renderApplications() {
    const applications = getMyApplications();

    const search = overtimeSearch.value.trim().toLowerCase();
    const selectedStatus = overtimeStatusFilter.value;

    const filtered = applications.filter((application) => {
      const matchesSearch =
        !search ||
        String(application.date).includes(search) ||
        String(application.type).toLowerCase().includes(search) ||
        String(application.projectSite || '')
          .toLowerCase()
          .includes(search) ||
        String(application.id).toLowerCase().includes(search);

      const matchesStatus =
        selectedStatus === 'all' || application.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });

    overtimeTableBody.innerHTML = '';

    overtimeRecordCount.textContent = `${filtered.length} application${
      filtered.length === 1 ? '' : 's'
    }`;

    overtimeEmpty.classList.toggle('visible', filtered.length === 0);

    filtered.forEach((application) => {
      const periodStart = application.dateRange?.startDate || application.date;
      const periodEnd = application.dateRange?.endDate || application.date;
      const dateDisplay =
        periodStart === periodEnd
          ? formatDate(periodStart)
          : `${formatDate(periodStart)} – ${formatDate(periodEnd)}`;
      const timeRange = application.dailyEntries?.length
        ? `${application.dailyEntries.length} scheduled day(s)`
        : `${formatTime(application.startTime)} – ${formatTime(
            application.endTime
          )}`;

      const requested =
        application.requestedHours != null
          ? Number(application.requestedHours).toFixed(2)
          : '—';

      const actual =
        application.actualHours != null
          ? Number(application.actualHours).toFixed(2)
          : '—';

      const approved =
        application.approvedHours != null
          ? Number(application.approvedHours).toFixed(2)
          : '—';

      const remarks = application.adminRemarks || '—';

      // Show Revise button only when admin returns the application
      const actionButton =
        application.status === 'Returned for Revision'
          ? `<button
             type="button"
             class="overtime-revise-button"
             data-revise-id="${escapeHTML(application.id)}">
             Revise
           </button>`
          : '—';

      const row = document.createElement('tr');

      row.innerHTML = `
      <td><strong>${escapeHTML(dateDisplay)}</strong></td>
      <td>${escapeHTML(application.projectSite || '—')}</td>
      <td>${escapeHTML(application.type)}</td>
      <td>${escapeHTML(timeRange)}</td>
      <td>${requested} hrs</td>
      <td>${actual === '—' ? '—' : `${actual} hrs`}</td>
      <td>${approved === '—' ? '—' : `${approved} hrs`}</td>
      <td>
        <span class="overtime-status ${getStatusClass(application.status)}">
          ${escapeHTML(application.status)}
        </span>
      </td>
      <td>
        <div class="overtime-remarks" title="${escapeHTML(remarks)}">
          ${escapeHTML(remarks)}
        </div>
      </td>
      <td>${actionButton}</td>
    `;

      overtimeTableBody.appendChild(row);
    });
  }

  /* =======================================================
     SUMMARY
  ======================================================= */

  function renderSummary() {
    const applications = getMyApplications();

    totalApplications.textContent = applications.length;

    pendingApplications.textContent = applications.filter(
      (item) => item.status === 'Pending'
    ).length;

    approvedApplications.textContent = applications.filter(
      (item) => item.status === 'Approved'
    ).length;

    rejectedApplications.textContent = applications.filter(
      (item) => item.status === 'Rejected'
    ).length;
  }

  /* =======================================================
   REVISION BUTTON CLICK HANDLER
======================================================= */

  overtimeTableBody?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-revise-id]');

    if (!button) return;

    const application = getMyApplications().find(
      (item) => item.id === button.dataset.reviseId
    );

    if (!application || application.status !== 'Returned for Revision') {
      return;
    }

    editingApplicationId = application.id;

    overtimeType.value = application.type;
    overtimeStartDate.value =
      application.dateRange?.startDate || application.date;
    overtimeEndDate.value = application.dateRange?.endDate || application.date;
    overtimeReason.value = application.reason || '';

    const revisionEntries = application.dailyEntries?.length
      ? application.dailyEntries
      : application.startTime && application.endTime
      ? [
          {
            date: application.date,
            startTime: application.startTime,
            endTime: application.endTime,
            hours: calculateHours(application.startTime, application.endTime),
          },
        ]
      : [];

    renderDailySchedule(revisionEntries);
    selectedAttachments = (application.attachments || []).map((attachment) => ({
      ...attachment,
      isNew: false,
    }));
    renderAttachmentList();

    reasonCounter.textContent = `${overtimeReason.value.length} / 1000`;

    document.getElementById('submitOvertimeButton').textContent =
      'Resubmit Revised Application →';

    updateApplicationType();

    overtimeForm.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });

    showFormMessage(
      'Review the administrator remarks, correct your application, and resubmit.',
      'success'
    );
  });

  /* =======================================================
     FILTER EVENTS
  ======================================================= */

  overtimeSearch?.addEventListener('input', renderApplications);
  overtimeStatusFilter?.addEventListener('change', renderApplications);

  /* =======================================================
     RESET FORM
  ======================================================= */

  overtimeForm?.addEventListener('reset', () => {
    setTimeout(() => {
      editingApplicationId = null;
      selectedAttachments = [];
      overtimeAttachments.value = '';
      renderAttachmentList();
      document.getElementById('submitOvertimeButton').textContent =
        'Submit Application →';
      if (!isSubmittingForm) clearFormMessage();
      reasonCounter.textContent = '0 / 1000';
      calculatedHours.textContent = '0.00';
      overtimeDailySchedule.innerHTML =
        '<div class="overtime-schedule-placeholder">Select a start date and end date to generate daily schedules.</div>';
      updateApplicationType();
    }, 0);
  });

  /* =======================================================
     INITIALIZE
  ======================================================= */

  updateApplicationType();
  renderDailySchedule();
  renderAttachmentList();
  renderApplications();
  renderSummary();
});
