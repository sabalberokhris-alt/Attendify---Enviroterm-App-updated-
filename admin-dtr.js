/* ============================================================
   ATTENDIFY ADMIN — DTR MANAGEMENT
   Reads original attendance, schedules and approved overtime.
   Admin corrections are stored as a separate audit overlay:
   localStorage → attendifyDTRCorrections
   Original attendifyAttendance entries are never overwritten.
============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const SESSION_KEY = 'attendifyAdmin';
  const ATTENDANCE_KEY = 'attendifyAttendance';
  const ACCOUNTS_KEY = 'attendifyAccounts';
  const SCHEDULE_KEY = 'attendifySchedules';
  const OVERTIME_KEY = 'attendifyOvertimeApplications';
  const CORRECTION_KEY = 'attendifyDTRCorrections';

  let admin = {};
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) {
      location.href = 'index.html';
      return;
    }
    admin = JSON.parse(raw);
  } catch (error) {
    sessionStorage.removeItem(SESSION_KEY);
    location.href = 'index.html';
    return;
  }

  const $ = (id) => document.getElementById(id);
  const els = {
    sidebar: $('sidebar'),
    overlay: $('sidebarOverlay'),
    menu: $('mobileMenuButton'),
    logout: $('logoutButton'),
    adminName: $('headerAdminName'),
    adminRole: $('headerAdminRole'),
    avatar: $('adminAvatar'),
    today: $('currentDate'),
    periodPanel: document.querySelector('.dtr-period-panel'),
    month: $('periodMonth'),
    start: $('periodStart'),
    end: $('periodEnd'),
    apply: $('applyPeriodButton'),
    periodMessage: $('periodMessage'),
    search: $('employeeSearch'),
    dept: $('departmentFilter'),
    status: $('employeeStatusFilter'),
    clear: $('clearFiltersButton'),
    body: $('employeeSummaryBody'),
    empty: $('employeeEmpty'),
    count: $('employeeRecordCount'),
    employeeCount: $('employeeCount'),
    present: $('presentCount'),
    late: $('lateCount'),
    incomplete: $('incompleteCount'),
    detailModal: $('dtrDetailModal'),
    detailBackdrop: $('dtrDetailBackdrop'),
    detailName: $('detailEmployeeName'),
    detailMeta: $('detailEmployeeMeta'),
    detailPeriod: $('detailPeriodLabel'),
    detailStats: $('detailStats'),
    detailBody: $('detailRecordsBody'),
    detailEmpty: $('detailEmpty'),
    correctionHistory: $('correctionHistoryList'),
    exportEmployee: $('exportEmployeeButton'),
    printEmployee: $('printEmployeeButton'),
    exportAll: $('exportAllButton'),
    correctionModal: $('correctionModal'),
    correctionBackdrop: $('correctionBackdrop'),
    correctionForm: $('correctionForm'),
    correctionMessage: $('correctionMessage'),
  };

  const adminName =
    admin.name ||
    admin.fullName ||
    `${admin.firstName || ''} ${admin.lastName || ''}`.trim() ||
    admin.username ||
    'Administrator';
  els.adminName.textContent = adminName;
  els.adminRole.textContent = admin.role || 'System Administrator';
  els.avatar.textContent = initials(adminName);
  els.today.textContent = formatDate(todayString());

  let period = { mode: 'month', start: '', end: '' };
  let activeEmployeeId = null;
  let activeRecordId = null;
  let activeRecordSnapshot = null;

  const localDate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(date.getDate()).padStart(2, '0')}`;
  function todayString() {
    return localDate(new Date());
  }
  function initials(name) {
    return (
      String(name || 'A')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((x) => x[0].toUpperCase())
        .join('') || 'A'
    );
  }
  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (e) {
      console.warn(`Unable to read ${key}`, e);
      return [];
    }
  }
  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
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
  function formatDate(value) {
    if (!value) return '—';
    const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return String(value);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  function formatTime(value) {
    if (!value) return '—';
    const mins = timeMinutes(value);
    if (mins === null) return String(value);
    const h = Math.floor(mins / 60) % 24,
      m = mins % 60;
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${
      h >= 12 ? 'PM' : 'AM'
    }`;
  }
  function timeMinutes(value) {
    if (!value) return null;
    const s = String(value).trim().toUpperCase();
    let m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (m) {
      let h = Number(m[1]) % 12;
      if (m[3] === 'PM') h += 12;
      return h * 60 + Number(m[2]);
    }
    m = s.match(/^(\d{1,2}):(\d{2})$/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  }
  function durationMinutes(start, end) {
    let a = timeMinutes(start),
      b = timeMinutes(end);
    if (a === null || b === null) return 0;
    if (b < a) b += 1440;
    return Math.max(0, b - a);
  }
  function fmtMinutes(n) {
    n = Math.max(0, Math.round(Number(n) || 0));
    return `${Math.floor(n / 60)}h ${String(n % 60).padStart(2, '0')}m`;
  }
  function statusOf(r) {
    return String(r.status || r.attendanceStatus || 'Present');
  }
  function verificationOf(r) {
    return String(r.verificationStatus || r.verification?.status || 'Pending');
  }
  function employeeIdOf(e) {
    return e.employeeId || e.id || e.empId || e.employeeID || '';
  }
  function employeeName(e) {
    return (
      `${e.firstName || e.firstname || ''} ${
        e.lastName || e.lastname || ''
      }`.trim() ||
      e.fullName ||
      e.name ||
      String(employeeIdOf(e))
    );
  }
  function getAccounts() {
    return read(ACCOUNTS_KEY);
  }
  function getAttendance() {
    return read(ATTENDANCE_KEY);
  }
  function getSchedules() {
    return read(SCHEDULE_KEY);
  }
  function getCorrections() {
    return read(CORRECTION_KEY);
  }
  function getOvertime() {
    return read(OVERTIME_KEY);
  }
  function findAccount(id) {
    return (
      getAccounts().find(
        (e) =>
          String(employeeIdOf(e)).toLowerCase() === String(id).toLowerCase()
      ) || null
    );
  }
  function currentPeriod() {
    const mode =
      document.querySelector('input[name="periodMode"]:checked')?.value ||
      'month';
    if (mode === 'month') {
      const value = els.month.value || todayString().slice(0, 7);
      const [y, m] = value.split('-').map(Number);
      return {
        mode,
        start: `${value}-01`,
        end: localDate(new Date(y, m, 0)),
        label: new Date(y, m - 1, 1).toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        }),
      };
    }
    return {
      mode,
      start: els.start.value,
      end: els.end.value,
      label: `${formatDate(els.start.value)} – ${formatDate(els.end.value)}`,
    };
  }
  function inPeriod(date, p) {
    return Boolean(date && date >= p.start && date <= p.end);
  }
  function applyPeriod() {
    const p = currentPeriod();
    if (!p.start || !p.end || p.start > p.end) {
      els.periodMessage.textContent =
        'Please enter a valid reporting period. The start date must not be after the end date.';
      return;
    }
    period = p;
    els.periodMessage.textContent = '';
    renderAll();
  }
  function scheduleFor(employeeId, date) {
    const matches = getSchedules().filter(
      (s) =>
        String(s.employeeId) === String(employeeId) &&
        (!s.effectiveFrom || s.effectiveFrom <= date) &&
        (!s.effectiveUntil || s.effectiveUntil >= date)
    );
    return (
      matches.sort((a, b) =>
        String(b.effectiveFrom || '').localeCompare(
          String(a.effectiveFrom || '')
        )
      )[0] || null
    );
  }
  function daySchedule(schedule, date) {
    if (!schedule) return null;
    const day = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ][new Date(`${date}T00:00:00`).getDay()];
    return schedule[day] || null;
  }
  function resolveRecord(record) {
    const correction = getCorrections()
      .filter((c) => String(c.attendanceId) === String(record.id))
      .sort((a, b) =>
        String(a.correctedAt || '').localeCompare(String(b.correctedAt || ''))
      )
      .at(-1);
    return correction
      ? {
          ...record,
          status: correction.correctedStatus ?? statusOf(record),
          timeIn: correction.correctedTimeIn ?? record.timeIn,
          timeOut: correction.correctedTimeOut ?? record.timeOut,
          manualOvertimeHours: correction.correctedOvertimeHours ?? null,
          remarks: correction.remarks ?? '',
          _correction: correction,
        }
      : { ...record, _correction: null };
  }
  function breakDeduction(record, schedule) {
    if (
      !schedule?.breakStart ||
      !schedule?.breakEnd ||
      !record.timeIn ||
      !record.timeOut
    )
      return 0;
    const start = timeMinutes(record.timeIn),
      endRaw = timeMinutes(record.timeOut);
    if (start === null || endRaw === null) return 0;
    let end = endRaw;
    if (end <= start) end += 1440;
    let bs = timeMinutes(schedule.breakStart),
      be = timeMinutes(schedule.breakEnd);
    if (bs === null || be === null) return 0;
    if (be <= bs) be += 1440;
    let total = 0;
    for (let shift = -1440; shift <= 1440; shift += 1440) {
      const overlap = Math.max(
        0,
        Math.min(end, be + shift) - Math.max(start, bs + shift)
      );
      total += overlap;
    }
    return total;
  }
  function workMinutes(record, schedule) {
    if (!record.timeIn || !record.timeOut) return 0;
    return Math.max(
      0,
      durationMinutes(record.timeIn, record.timeOut) -
        breakDeduction(record, schedule)
    );
  }
  function approvedOTByDate(employeeId) {
    const map = new Map();
    getOvertime()
      .filter(
        (a) =>
          String(a.employeeId) === String(employeeId) && a.status === 'Approved'
      )
      .forEach((app) => {
        const entries =
          Array.isArray(app.approvedDailyEntries) &&
          app.approvedDailyEntries.length
            ? app.approvedDailyEntries
            : [{ date: app.date, approvedHours: app.approvedHours }];
        entries.forEach((entry) => {
          if (!entry.date) return;
          map.set(
            entry.date,
            (map.get(entry.date) || 0) + (Number(entry.approvedHours) || 0)
          );
        });
      });
    return map;
  }
  function recordOvertime(record, otMap) {
    if (
      record.manualOvertimeHours !== null &&
      record.manualOvertimeHours !== undefined
    )
      return Number(record.manualOvertimeHours) || 0;
    return otMap.get(record.date) || 0;
  }
  function statusClass(status, record) {
    const s = String(status).toLowerCase();
    if (!record.timeIn || !record.timeOut) return 'incomplete';
    if (s === 'late') return 'late';
    if (s === 'absent') return 'absent';
    return 'present';
  }
  function getEmployeeRows() {
    const accounts = getAccounts(),
      records = getAttendance(),
      p = period;
    const ids = new Map();
    accounts.forEach((a) => {
      const id = employeeIdOf(a);
      if (id) ids.set(String(id), a);
    });
    records.forEach((r) => {
      if (r.employeeId && !ids.has(String(r.employeeId)))
        ids.set(String(r.employeeId), {
          employeeId: r.employeeId,
          firstName: r.firstName || '',
          lastName: r.lastName || '',
          department: r.department || '',
        });
    });
    return [...ids.entries()].map(([id, account]) => {
      const own = records
        .filter(
          (r) =>
            String(r.employeeId) === id && inPeriod(String(r.date || ''), p)
        )
        .map(resolveRecord);
      const otMap = approvedOTByDate(id);
      let present = 0,
        late = 0,
        incomplete = 0,
        minutes = 0,
        overtime = 0;
      own.forEach((r) => {
        const s = statusOf(r).toLowerCase();
        if (s === 'present' || s === 'late') present++;
        if (s === 'late') late++;
        if (!r.timeIn || !r.timeOut) incomplete++;
        const schedule = scheduleFor(id, r.date);
        minutes += workMinutes(r, schedule);
        overtime += recordOvertime(r, otMap);
      });
      return {
        id,
        account,
        name: employeeName(account),
        department: account.department || account.departmentName || '—',
        records: own,
        present,
        late,
        incomplete,
        minutes,
        overtime,
      };
    });
  }
  function visibleRows() {
    const q = els.search.value.trim().toLowerCase(),
      dep = els.dept.value,
      status = els.status.value;
    return getEmployeeRows().filter((row) => {
      const matchesQ = !q || `${row.name} ${row.id}`.toLowerCase().includes(q);
      const matchesD = dep === 'all' || row.department === dep;
      const matchesS =
        status === 'all' ||
        (status === 'Present' && row.present > 0) ||
        (status === 'Late' && row.late > 0) ||
        (status === 'Incomplete' && row.incomplete > 0);
      return matchesQ && matchesD && matchesS;
    });
  }
  function populateDepartments() {
    const selected = els.dept.value;
    const departments = [
      ...new Set(
        getEmployeeRows()
          .map((r) => r.department)
          .filter((d) => d && d !== '—')
      ),
    ].sort();
    els.dept.innerHTML =
      '<option value="all">All departments</option>' +
      departments
        .map(
          (d) => `<option value="${escapeHTML(d)}">${escapeHTML(d)}</option>`
        )
        .join('');
    if (departments.includes(selected)) els.dept.value = selected;
  }
  function renderSummary() {
    const rows = getEmployeeRows();
    const periodRecords = rows.flatMap((r) => r.records);
    els.employeeCount.textContent = rows.filter((r) => r.records.length).length;
    els.present.textContent = periodRecords.filter((r) =>
      ['present', 'late'].includes(statusOf(r).toLowerCase())
    ).length;
    els.late.textContent = periodRecords.filter(
      (r) => statusOf(r).toLowerCase() === 'late'
    ).length;
    els.incomplete.textContent = periodRecords.filter(
      (r) => !r.timeIn || !r.timeOut
    ).length;
  }
  function renderEmployees() {
    const rows = visibleRows();
    els.body.innerHTML = '';
    els.empty.classList.toggle('visible', rows.length === 0);
    els.count.textContent = `${rows.length} employee${
      rows.length === 1 ? '' : 's'
    }`;
    rows.forEach((row) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><div class="dtr-employee-cell"><span class="dtr-employee-avatar">${escapeHTML(
        initials(row.name)
      )}</span><div><strong>${escapeHTML(row.name)}</strong><small>${escapeHTML(
        row.id
      )}</small></div></div></td><td>${escapeHTML(row.department)}</td><td>${
        row.present
      }</td><td>${row.late}</td><td><strong>${fmtMinutes(
        row.minutes
      )}</strong></td><td>${row.overtime.toFixed(
        2
      )} hrs</td><td><div class="dtr-row-actions"><button class="dtr-link-button" data-view-id="${escapeHTML(
        row.id
      )}">View DTR</button><button class="dtr-link-button edit" data-quick-edit="${escapeHTML(
        row.id
      )}">Edit</button></div></td>`;
      els.body.appendChild(tr);
    });
  }
  function renderAll() {
    populateDepartments();
    renderSummary();
    renderEmployees();
  }
  function openModal(modal, backdrop) {
    modal.classList.add('open');
    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(modal, backdrop) {
    modal.classList.remove('open');
    backdrop.classList.remove('open');
    document.body.style.overflow = '';
  }
  function employeeRecords(id) {
    return getAttendance()
      .filter(
        (r) =>
          String(r.employeeId) === String(id) &&
          inPeriod(String(r.date || ''), period)
      )
      .map(resolveRecord)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }
  function openDetail(id) {
    activeEmployeeId = String(id);
    const account = findAccount(id) || { employeeId: id };
    const rows = employeeRecords(id);
    const name = employeeName(account);
    els.detailName.textContent = name;
    els.detailMeta.textContent = `${id} · ${
      account.department || account.departmentName || 'Department not specified'
    } · ${account.position || 'Employee'}`;
    els.detailPeriod.textContent = period.label;
    const otMap = approvedOTByDate(id);
    let totalMinutes = 0,
      totalOT = 0,
      late = 0,
      present = 0,
      incomplete = 0;
    els.detailBody.innerHTML = '';
    rows.forEach((r) => {
      const schedule = scheduleFor(id, r.date),
        day = daySchedule(schedule, r.date);
      const worked = workMinutes(r, schedule),
        ot = recordOvertime(r, otMap),
        status = statusOf(r);
      totalMinutes += worked;
      totalOT += ot;
      if (status.toLowerCase() === 'late') late++;
      if (['present', 'late'].includes(status.toLowerCase())) present++;
      if (!r.timeIn || !r.timeOut) incomplete++;
      const shift =
        day && day.shift && day.shift.toLowerCase() !== 'off'
          ? `${day.shift} ${day.start || ''}–${day.end || ''}`
          : day
          ? 'Rest day'
          : '—';
      const row = document.createElement('tr');
      row.innerHTML = `<td><strong>${formatDate(
        r.date
      )}</strong></td><td>${escapeHTML(shift)}</td><td>${formatTime(
        r.timeIn
      )}</td><td>${formatTime(r.timeOut)}</td><td>${
        r.timeIn && r.timeOut ? fmtMinutes(worked) : '—'
      }</td><td>${ot.toFixed(
        2
      )} hrs</td><td><span class="dtr-badge ${statusClass(
        status,
        r
      )}">${escapeHTML(
        !r.timeIn || !r.timeOut ? 'Incomplete' : status
      )}</span></td><td>${escapeHTML(
        r.remarks || r._correction?.remarks || '—'
      )}</td><td><button class="dtr-link-button edit" data-edit-record="${escapeHTML(
        r.id
      )}">Revise</button></td>`;
      els.detailBody.appendChild(row);
    });
    els.detailEmpty.classList.toggle('visible', rows.length === 0);
    els.detailStats.innerHTML = [
      ['Present', present],
      ['Late', late],
      ['Work hours', fmtMinutes(totalMinutes)],
      ['Approved OT', `${totalOT.toFixed(2)} hrs`],
    ]
      .map(
        ([l, v]) =>
          `<div class="dtr-mini-stat"><span>${l}</span><strong>${v}</strong></div>`
      )
      .join('');
    renderCorrectionHistory(id);
    openModal(els.detailModal, els.detailBackdrop);
  }
  function renderCorrectionHistory(employeeId) {
    const items = getCorrections()
      .filter(
        (c) =>
          String(c.employeeId) === String(employeeId) &&
          inPeriod(c.date, period)
      )
      .sort((a, b) =>
        String(b.correctedAt).localeCompare(String(a.correctedAt))
      );
    els.correctionHistory.innerHTML = items.length
      ? items
          .map(
            (c) =>
              `<div class="correction-history-item"><strong>${formatDate(
                c.date
              )} — ${escapeHTML(c.reason)}</strong><div>Updated by ${escapeHTML(
                c.correctedBy || 'Administrator'
              )}</div><small>${new Date(
                c.correctedAt
              ).toLocaleString()} · ${escapeHTML(c.attendanceId)}</small></div>`
          )
          .join('')
      : '<p>No corrections recorded for this employee in this period.</p>';
  }
  function openCorrection(recordId) {
    const original = getAttendance().find(
      (r) => String(r.id) === String(recordId)
    );
    if (!original) {
      alert('The attendance record could not be found.');
      return;
    }
    const effective = resolveRecord(original);
    activeRecordId = String(recordId);
    activeRecordSnapshot = original;
    $('correctionRecordMeta').textContent = `${employeeName(
      findAccount(original.employeeId) || { employeeId: original.employeeId }
    )} · ${formatDate(original.date)}`;
    $(
      'originalValues'
    ).innerHTML = `<strong>Original submission</strong><br>Status: ${escapeHTML(
      statusOf(original)
    )} · Time-in: ${formatTime(original.timeIn)} · Time-out: ${formatTime(
      original.timeOut
    )}<br><strong>Current effective values</strong><br>Status: ${escapeHTML(
      statusOf(effective)
    )} · Time-in: ${formatTime(effective.timeIn)} · Time-out: ${formatTime(
      effective.timeOut
    )}`;
    $('correctionStatus').value = statusOf(effective);
    $('correctionTimeIn').value = toInputTime(effective.timeIn);
    $('correctionTimeOut').value = toInputTime(effective.timeOut);
    $('correctionOvertime').value = effective.manualOvertimeHours ?? 0;
    $('correctionRemarks').value = effective.remarks || '';
    $('correctionReason').value = '';
    els.correctionMessage.textContent = '';
    closeModal(els.detailModal, els.detailBackdrop);
    openModal(els.correctionModal, els.correctionBackdrop);
  }
  function toInputTime(value) {
    if (!value) return '';
    const m = String(value)
      .trim()
      .match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (!m) return '';
    let h = Number(m[1]);
    if (m[3]) {
      h = (h % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
    }
    return `${String(h).padStart(2, '0')}:${m[2]}`;
  }
  function saveCorrection(event) {
    event.preventDefault();
    const reason = $('correctionReason').value.trim();
    if (!reason) {
      els.correctionMessage.textContent = 'A reason is required before saving.';
      return;
    }
    const timeIn = $('correctionTimeIn').value || null,
      timeOut = $('correctionTimeOut').value || null,
      status = $('correctionStatus').value,
      ot = Number($('correctionOvertime').value || 0);
    if (ot < 0 || ot > 24 || !Number.isFinite(ot)) {
      els.correctionMessage.textContent =
        'Enter a valid overtime value between 0 and 24 hours.';
      return;
    }
    if ((timeIn && !timeOut) || (!timeIn && timeOut)) {
      els.correctionMessage.textContent =
        'Please provide both time-in and time-out, or leave both blank.';
      return;
    }
    const corrections = getCorrections();
    const now = new Date().toISOString();
    corrections.push({
      id: `DTRC-${Date.now()}`,
      attendanceId: activeRecordId,
      employeeId: activeRecordSnapshot.employeeId,
      date: activeRecordSnapshot.date,
      original: {
        status: statusOf(activeRecordSnapshot),
        timeIn: activeRecordSnapshot.timeIn || null,
        timeOut: activeRecordSnapshot.timeOut || null,
      },
      correctedStatus: status,
      correctedTimeIn: timeIn,
      correctedTimeOut: timeOut,
      correctedOvertimeHours: ot,
      remarks: $('correctionRemarks').value.trim(),
      reason,
      correctedBy: adminName,
      correctedById: admin.id || admin.adminId || admin.username || '',
      correctedAt: now,
    });
    try {
      write(CORRECTION_KEY, corrections);
      closeModal(els.correctionModal, els.correctionBackdrop);
      renderAll();
      openDetail(activeEmployeeId);
    } catch (e) {
      console.error(e);
      els.correctionMessage.textContent =
        'Unable to save the correction. Please try again.';
    }
  }
  function excelXml(sheets) {
    const esc = (s) => escapeHTML(s).replace(/&nbsp;/g, ' ');
    const sheetXml = sheets
      .map(
        (sheet) =>
          `<Worksheet ss:Name="${esc(sheet.name).slice(
            0,
            31
          )}"><Table>${sheet.rows
            .map(
              (row) =>
                `<Row>${row
                  .map((cell) => {
                    const value = cell == null ? '' : String(cell);
                    const type = typeof cell === 'number' ? 'Number' : 'String';
                    return `<Cell><Data ss:Type="${type}">${esc(
                      value
                    )}</Data></Cell>`;
                  })
                  .join('')}</Row>`
            )
            .join('')}</Table></Worksheet>`
      )
      .join('');
    return `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sheetXml}</Workbook>`;
  }
  function downloadExcel(filename, sheets) {
    const blob = new Blob([excelXml(sheets)], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  function employeeSheets(id) {
    const account = findAccount(id) || { employeeId: id };
    const name = employeeName(account);
    const rows = employeeRecords(id);
    const otMap = approvedOTByDate(id);
    let total = 0,
      totalOT = 0,
      late = 0,
      present = 0,
      absent = 0;
    const daily = [
      [
        'Date',
        'Scheduled Shift',
        'Time In',
        'Time Out',
        'Working Hours',
        'Approved Overtime (hrs)',
        'Attendance Status',
        'Verification',
        'Remarks',
      ],
    ];
    rows.forEach((r) => {
      const sch = scheduleFor(id, r.date),
        day = daySchedule(sch, r.date),
        mins = workMinutes(r, sch),
        ot = recordOvertime(r, otMap),
        s = statusOf(r);
      total += mins;
      totalOT += ot;
      if (s.toLowerCase() === 'late') late++;
      if (['present', 'late'].includes(s.toLowerCase())) present++;
      if (s.toLowerCase() === 'absent') absent++;
      daily.push([
        r.date,
        day ? `${day.shift || ''} ${day.start || ''}-${day.end || ''}` : '',
        r.timeIn || '',
        r.timeOut || '',
        (mins / 60).toFixed(2),
        ot.toFixed(2),
        s,
        verificationOf(r),
        r.remarks || '',
      ]);
    });
    const corrections = [
      [
        'Date',
        'Attendance ID',
        'Reason',
        'Original Status',
        'Original Time In',
        'Original Time Out',
        'Corrected Status',
        'Corrected Time In',
        'Corrected Time Out',
        'Corrected OT Hours',
        'Remarks',
        'Corrected By',
        'Corrected At',
      ],
    ];
    getCorrections()
      .filter(
        (c) => String(c.employeeId) === String(id) && inPeriod(c.date, period)
      )
      .forEach((c) =>
        corrections.push([
          c.date,
          c.attendanceId,
          c.reason,
          c.original?.status || '',
          c.original?.timeIn || '',
          c.original?.timeOut || '',
          c.correctedStatus || '',
          c.correctedTimeIn || '',
          c.correctedTimeOut || '',
          c.correctedOvertimeHours ?? '',
          c.remarks || '',
          c.correctedBy || '',
          c.correctedAt || '',
        ])
      );
    return [
      {
        name: 'DTR Summary',
        rows: [
          ['Employee Daily Time Record'],
          ['Employee', name],
          ['Employee ID', id],
          ['Department', account.department || ''],
          ['Period', period.label],
          ['Days Present', present],
          ['Days Absent (recorded)', absent],
          ['Late Occurrences', late],
          ['Total Working Hours', (total / 60).toFixed(2)],
          ['Approved Overtime Hours', totalOT.toFixed(2)],
        ],
      },
      { name: 'Daily Records', rows: daily },
      { name: 'Corrections', rows: corrections },
    ];
  }
  function exportEmployee() {
    if (!activeEmployeeId) return;
    downloadExcel(
      `DTR_${activeEmployeeId}_${period.start}_${period.end}.xls`,
      employeeSheets(activeEmployeeId)
    );
  }
  function exportCompany() {
    const rows = getEmployeeRows();
    const summary = [
      [
        'Employee ID',
        'Employee',
        'Department',
        'Days Present',
        'Late Occurrences',
        'Incomplete Logs',
        'Working Hours',
        'Approved Overtime (hrs)',
      ],
    ];
    rows.forEach((r) =>
      summary.push([
        r.id,
        r.name,
        r.department,
        r.present,
        r.late,
        r.incomplete,
        (r.minutes / 60).toFixed(2),
        r.overtime.toFixed(2),
      ])
    );
    const corrections = [
      [
        'Date',
        'Employee ID',
        'Attendance ID',
        'Reason',
        'Original Status',
        'Original Time In',
        'Original Time Out',
        'Corrected Status',
        'Corrected Time In',
        'Corrected Time Out',
        'Corrected OT Hours',
        'Remarks',
        'Corrected By',
        'Corrected At',
      ],
    ];
    getCorrections()
      .filter((c) => inPeriod(c.date, period))
      .forEach((c) =>
        corrections.push([
          c.date,
          c.employeeId,
          c.attendanceId,
          c.reason,
          c.original?.status || '',
          c.original?.timeIn || '',
          c.original?.timeOut || '',
          c.correctedStatus || '',
          c.correctedTimeIn || '',
          c.correctedTimeOut || '',
          c.correctedOvertimeHours ?? '',
          c.remarks || '',
          c.correctedBy || '',
          c.correctedAt || '',
        ])
      );
    const sheets = [
      { name: 'Monthly Summary', rows: summary },
      { name: 'Correction Log', rows: corrections },
    ];
    rows
      .filter((r) => r.records.length)
      .forEach((r) => sheets.push(...employeeSheets(r.id)));
    downloadExcel(
      `Attendify_Company_DTR_${period.start}_${period.end}.xls`,
      sheets
    );
  }

  // Events
  els.menu.addEventListener('click', () => {
    els.sidebar.classList.toggle('open');
    els.overlay.classList.toggle('active');
  });
  els.overlay.addEventListener('click', () => {
    els.sidebar.classList.remove('open');
    els.overlay.classList.remove('active');
  });
  els.logout.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    location.href = 'index.html';
  });
  document
    .querySelectorAll('input[name="periodMode"]')
    .forEach((r) =>
      r.addEventListener('change', () =>
        els.periodPanel.classList.toggle(
          'custom-mode',
          r.value === 'custom' && r.checked
        )
      )
    );
  els.apply.addEventListener('click', applyPeriod);
  [els.search, els.dept, els.status].forEach((el) =>
    el.addEventListener(el === els.search ? 'input' : 'change', renderEmployees)
  );
  els.clear.addEventListener('click', () => {
    els.search.value = '';
    els.dept.value = 'all';
    els.status.value = 'all';
    renderEmployees();
  });
  els.body.addEventListener('click', (e) => {
    const view = e.target.closest('[data-view-id]'),
      edit = e.target.closest('[data-quick-edit]');
    if (view) openDetail(view.dataset.viewId);
    if (edit) {
      const id = edit.dataset.quickEdit;
      const first = employeeRecords(id)[0];
      if (first) openCorrection(first.id);
      else
        alert(
          'No attendance record is available to revise for this employee in the selected period.'
        );
    }
  });
  els.detailBody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-edit-record]');
    if (b) openCorrection(b.dataset.editRecord);
  });
  document
    .querySelectorAll('[data-close-detail]')
    .forEach((b) =>
      b.addEventListener('click', () =>
        closeModal(els.detailModal, els.detailBackdrop)
      )
    );
  els.detailBackdrop.addEventListener('click', () =>
    closeModal(els.detailModal, els.detailBackdrop)
  );
  $('closeCorrectionButton').addEventListener('click', () =>
    closeModal(els.correctionModal, els.correctionBackdrop)
  );
  $('cancelCorrectionButton').addEventListener('click', () =>
    closeModal(els.correctionModal, els.correctionBackdrop)
  );
  els.correctionBackdrop.addEventListener('click', () =>
    closeModal(els.correctionModal, els.correctionBackdrop)
  );
  els.correctionForm.addEventListener('submit', saveCorrection);
  els.exportEmployee.addEventListener('click', exportEmployee);
  els.printEmployee.addEventListener('click', () => window.print());
  els.exportAll.addEventListener('click', exportCompany);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal(els.detailModal, els.detailBackdrop);
      closeModal(els.correctionModal, els.correctionBackdrop);
    }
  });
  window.addEventListener('storage', (e) => {
    if (
      [
        ATTENDANCE_KEY,
        ACCOUNTS_KEY,
        SCHEDULE_KEY,
        OVERTIME_KEY,
        CORRECTION_KEY,
      ].includes(e.key)
    )
      renderAll();
  });

  // Initial state
  const now = new Date();
  els.month.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}`;
  period = currentPeriod();
  renderAll();
});
