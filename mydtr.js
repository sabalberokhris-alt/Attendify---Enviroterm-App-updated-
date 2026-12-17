/* ============================================================
   ATTENDIFY — EMPLOYEE MY DTR
   Read-only personal DTR. Sources:
     attendifyCurrentUser          (sessionStorage)
     attendifyAttendance           (localStorage)
     attendifySchedules            (localStorage)
     attendifyOvertimeApplications (localStorage)
     attendifyDTRCorrections       (localStorage, admin overlay)

   Attendance submissions are never modified by this page.
============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const SESSION_KEY = 'attendifyCurrentUser';
  const ATTENDANCE_KEY = 'attendifyAttendance';
  const SCHEDULE_KEY = 'attendifySchedules';
  const OVERTIME_KEY = 'attendifyOvertimeApplications';
  const CORRECTION_KEY = 'attendifyDTRCorrections';
  const $ = (id) => document.getElementById(id);

  let employee;
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (!stored) throw new Error('Missing employee session');
    employee = JSON.parse(stored);
    if (!employee || !employee.employeeId || !employee.firstName)
      throw new Error('Invalid employee session');
  } catch (error) {
    console.error('Unable to read employee session:', error);
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
    return;
  }

  const employeeId = String(employee.employeeId).trim();
  const employeeName =
    [employee.firstName, employee.lastName].filter(Boolean).join(' ') ||
    employee.name ||
    employeeId;
  $('headerEmployeeName').textContent = employeeName;
  $('headerAvatar').textContent = employeeName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const today = new Date();
  const localDate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(date.getDate()).padStart(2, '0')}`;
  $('monthPicker').value = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, '0')}`;
  $('startDate').value = localDate(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  $('endDate').value = localDate(today);

  function readArray(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error(`Unable to read ${key}:`, error);
      return [];
    }
  }
  const escapeHTML = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (ch) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        }[ch])
    );
  const pad = (n) => String(n).padStart(2, '0');
  function formatDate(dateString) {
    if (!dateString) return '—';
    const [y, m, d] = String(dateString).slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return String(dateString);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  function timeToMinutes(value) {
    if (!value) return null;
    const text = String(value).trim().toUpperCase();
    let match = text.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (match) {
      let h = Number(match[1]) % 12;
      if (match[3] === 'PM') h += 12;
      return h * 60 + Number(match[2]);
    }
    match = text.match(/^(\d{1,2}):(\d{2})$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  }
  function formatTime(value) {
    const mins = timeToMinutes(value);
    if (mins === null) return value || '—';
    const h = Math.floor(mins / 60) % 24,
      m = mins % 60;
    return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
  }
  function formatMinutes(minutes) {
    const safe = Math.max(0, Math.round(Number(minutes) || 0));
    return `${Math.floor(safe / 60)}h ${pad(safe % 60)}m`;
  }
  function toHours(minutes) {
    return (Math.max(0, Number(minutes) || 0) / 60).toFixed(2);
  }
  function normalizeStatus(value) {
    return String(value || '')
      .trim()
      .toLowerCase();
  }

  function getMyRecords() {
    return readArray(ATTENDANCE_KEY).filter(
      (record) => String(record.employeeId || '').trim() === employeeId
    );
  }
  function getMySchedules() {
    return readArray(SCHEDULE_KEY).filter(
      (schedule) => String(schedule.employeeId || '').trim() === employeeId
    );
  }
  function getMyCorrections() {
    return readArray(CORRECTION_KEY).filter(
      (item) => String(item.employeeId || '').trim() === employeeId
    );
  }
  function getMyOvertime() {
    return readArray(OVERTIME_KEY).filter(
      (item) =>
        String(item.employeeId || '').trim() === employeeId &&
        item.status === 'Approved'
    );
  }

  function getEffectiveRecord(record, corrections) {
    const correction = corrections
      .filter((item) => String(item.attendanceId) === String(record.id))
      .sort((a, b) =>
        String(b.correctedAt || '').localeCompare(String(a.correctedAt || ''))
      )[0];
    if (!correction) return { ...record };
    return {
      ...record,
      ...(correction.correctedValues ||
        correction.revisedValues ||
        correction.changes ||
        {}),
    };
  }
  function scheduleForDate(schedules, dateString) {
    return (
      schedules
        .filter((schedule) => {
          const from = schedule.effectiveFrom || '0000-01-01';
          const until = schedule.effectiveUntil || '9999-12-31';
          return dateString >= from && dateString <= until;
        })
        .sort((a, b) =>
          String(b.effectiveFrom || '').localeCompare(
            String(a.effectiveFrom || '')
          )
        )[0] ||
      schedules[0] ||
      null
    );
  }
  function getDaySchedule(schedule, dateString) {
    if (!schedule || !dateString) return null;
    const date = new Date(`${dateString}T00:00:00`);
    const dayName = [
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ][date.getDay()];
    return schedule[dayName] || null;
  }
  function getShiftLabel(schedule, dateString) {
    const day = getDaySchedule(schedule, dateString);
    if (!day) return '—';
    if (
      String(day.shift || '').toLowerCase() === 'off' ||
      !day.start ||
      !day.end
    )
      return 'Rest day';
    return `${formatTime(day.start)} – ${formatTime(day.end)}`;
  }
  function overlapMinutes(startA, endA, startB, endB) {
    return Math.max(0, Math.min(endA, endB) - Math.max(startA, startB));
  }
  function calculateWorkMinutes(record, schedule) {
    if (!record.timeIn || !record.timeOut) return null;
    const start = timeToMinutes(record.timeIn),
      endRaw = timeToMinutes(record.timeOut);
    if (start === null || endRaw === null) return null;
    let end = endRaw;
    if (end <= start) end += 1440;
    let breakMinutes = 0;
    if (schedule && schedule.breakStart && schedule.breakEnd) {
      const bStartRaw = timeToMinutes(schedule.breakStart),
        bEndRaw = timeToMinutes(schedule.breakEnd);
      if (bStartRaw !== null && bEndRaw !== null) {
        let bStart = bStartRaw,
          bEnd = bEndRaw;
        if (bEnd <= bStart) bEnd += 1440;
        for (const shift of [-1440, 0, 1440])
          breakMinutes += overlapMinutes(
            start,
            end,
            bStart + shift,
            bEnd + shift
          );
      }
    }
    return Math.max(0, end - start - breakMinutes);
  }
  function getApprovedOvertimeByDate(applications) {
    const totals = {};
    applications.forEach((application) => {
      if (
        Array.isArray(application.approvedDailyEntries) &&
        application.approvedDailyEntries.length
      ) {
        application.approvedDailyEntries.forEach((entry) => {
          const hrs = Number(entry.approvedHours) || 0;
          if (entry.date && hrs > 0)
            totals[entry.date] = (totals[entry.date] || 0) + hrs * 60;
        });
      } else if (application.date && Number(application.approvedHours) > 0) {
        totals[application.date] =
          (totals[application.date] || 0) +
          Number(application.approvedHours) * 60;
      }
    });
    return totals;
  }
  function getStatus(record) {
    const raw = record.status || record.attendanceStatus || 'Present';
    const status = normalizeStatus(raw);
    if (!record.timeIn || !record.timeOut) {
      if (status === 'absent') return 'Absent';
      return 'Incomplete';
    }
    if (status === 'absent') return 'Absent';
    if (status === 'late') return 'Late';
    return 'Present';
  }
  function getRemarks(record) {
    return (
      record.remarks ||
      record.adminRemarks ||
      record.verification?.remarks ||
      record.notes ||
      '—'
    );
  }

  let activeRange = {
    start: `${today.getFullYear()}-${pad(today.getMonth() + 1)}-01`,
    end: localDate(today),
  };
  let visibleRows = [];
  let visibleTotals = null;

  function buildRows() {
    const schedules = getMySchedules();
    const corrections = getMyCorrections();
    const overtime = getApprovedOvertimeByDate(getMyOvertime());
    return getMyRecords()
      .map((original) => {
        const record = getEffectiveRecord(original, corrections);
        const date = String(record.date || '').slice(0, 10);
        const schedule = scheduleForDate(schedules, date);
        const day = getDaySchedule(schedule, date);
        const workMinutes = calculateWorkMinutes(record, schedule);
        const status = getStatus(record);
        const approvedOT = overtime[date] || 0;
        const remarks = getRemarks(record);
        return {
          id: record.id,
          date,
          shift: getShiftLabel(schedule, date),
          timeIn: record.timeIn || '',
          timeOut: record.timeOut || '',
          workMinutes,
          overtimeMinutes: approvedOT,
          status,
          remarks,
          isRestDay: day && String(day.shift || '').toLowerCase() === 'off',
        };
      })
      .filter((row) => row.date)
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  function getStatusClass(status) {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  function render() {
    const rows = buildRows().filter(
      (row) => row.date >= activeRange.start && row.date <= activeRange.end
    );
    const statusFilter = $('statusFilter').value;
    visibleRows = rows.filter(
      (row) =>
        statusFilter === 'all' || row.status.toLowerCase() === statusFilter
    );
    let present = 0,
      absent = 0,
      late = 0,
      incomplete = 0,
      regular = 0,
      overtime = 0;
    rows.forEach((row) => {
      if (row.status === 'Present' || row.status === 'Late') present++;
      if (row.status === 'Absent') absent++;
      if (row.status === 'Late') late++;
      if (row.status === 'Incomplete') incomplete++;
      regular += row.workMinutes || 0;
      overtime += row.overtimeMinutes || 0;
    });
    visibleTotals = { present, absent, late, incomplete, regular, overtime };
    $('presentTotal').textContent = present;
    $('absentTotal').textContent = absent;
    $('regularHoursTotal').textContent = formatMinutes(regular);
    $('overtimeTotal').textContent = formatMinutes(overtime);
    $('totalRegularBottom').textContent = formatMinutes(regular);
    $('totalOTBottom').textContent = formatMinutes(overtime);
    $('totalLateBottom').textContent = late;
    $('totalAbsentBottom').textContent = absent;
    $('totalIncompleteBottom').textContent = incomplete;
    $('recordCount').textContent = `${visibleRows.length} record${
      visibleRows.length === 1 ? '' : 's'
    }`;
    $('tableFooterCount').textContent = `Showing ${visibleRows.length} record${
      visibleRows.length === 1 ? '' : 's'
    }`;
    const periodText = `${formatDate(activeRange.start)} – ${formatDate(
      activeRange.end
    )}`;
    $(
      'recordsSubtitle'
    ).textContent = `Your attendance entries from ${periodText}.`;
    $('totalsPeriodText').textContent = `Summary for ${periodText}.`;
    $('dtrTableBody').innerHTML = '';
    $('dtrEmpty').classList.toggle('visible', visibleRows.length === 0);
    visibleRows.forEach((row) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeHTML(
        formatDate(row.date)
      )}</td><td>${escapeHTML(row.shift)}</td><td>${escapeHTML(
        formatTime(row.timeIn)
      )}</td><td>${escapeHTML(formatTime(row.timeOut))}</td><td>${
        row.workMinutes === null ? '—' : formatMinutes(row.workMinutes)
      }</td><td>${
        row.overtimeMinutes ? formatMinutes(row.overtimeMinutes) : '—'
      }</td><td><span class="dtr-status ${getStatusClass(
        row.status
      )}">${escapeHTML(row.status)}</span></td><td title="${escapeHTML(
        row.remarks
      )}">${escapeHTML(row.remarks)}</td>`;
      $('dtrTableBody').appendChild(tr);
    });
  }

  function applyPeriod() {
    $('periodMessage').textContent = '';
    if ($('periodType').value === 'month') {
      const value = $('monthPicker').value;
      if (!/^\d{4}-\d{2}$/.test(value)) {
        $('periodMessage').textContent = 'Please select a reporting month.';
        return;
      }
      const [year, month] = value.split('-').map(Number);
      activeRange = {
        start: `${year}-${pad(month)}-01`,
        end: localDate(new Date(year, month, 0)),
      };
      $('periodLabel').textContent = 'Monthly view';
    } else {
      const start = $('startDate').value,
        end = $('endDate').value;
      if (!start || !end) {
        $('periodMessage').textContent =
          'Please select both start and end dates.';
        return;
      }
      if (start > end) {
        $('periodMessage').textContent =
          'The start date cannot be later than the end date.';
        return;
      }
      activeRange = { start, end };
      $('periodLabel').textContent = 'Custom date range';
    }
    render();
  }

  $('periodType').addEventListener('change', () => {
    const monthly = $('periodType').value === 'month';
    $('monthField').hidden = !monthly;
    $('customRange').hidden = monthly;
    $('periodLabel').textContent = monthly
      ? 'Monthly view'
      : 'Custom date range';
  });
  $('applyPeriodButton').addEventListener('click', applyPeriod);
  $('statusFilter').addEventListener('change', render);

  function xmlEscape(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
  function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }
  function periodFilename() {
    return `${activeRange.start}_to_${activeRange.end}`;
  }
  function exportExcel() {
    const rows = buildRows().filter(
      (row) => row.date >= activeRange.start && row.date <= activeRange.end
    );
    const totals = visibleTotals || {
      present: 0,
      absent: 0,
      late: 0,
      incomplete: 0,
      regular: 0,
      overtime: 0,
    };
    const sheet = (name, data) =>
      `<Worksheet ss:Name="${xmlEscape(name)}"><Table>${data
        .map(
          (row) =>
            `<Row>${row
              .map(
                (cell) =>
                  `<Cell><Data ss:Type="String">${xmlEscape(
                    cell
                  )}</Data></Cell>`
              )
              .join('')}</Row>`
        )
        .join('')}</Table></Worksheet>`;
    const summary = [
      ['Employee Daily Time Record'],
      ['Employee', employeeName],
      ['Employee ID', employeeId],
      ['Department', employee.department || '—'],
      ['Reporting period', `${activeRange.start} to ${activeRange.end}`],
      [],
      ['Days present', totals.present],
      ['Days absent', totals.absent],
      ['Late occurrences', totals.late],
      ['Incomplete records', totals.incomplete],
      ['Regular working hours', toHours(totals.regular)],
      ['Approved overtime hours', toHours(totals.overtime)],
    ];
    const daily = [
      [
        'Date',
        'Scheduled Shift',
        'Time In',
        'Time Out',
        'Working Hours',
        'Approved Overtime Hours',
        'Status',
        'Remarks',
      ],
      ...rows.map((r) => [
        r.date,
        r.shift,
        formatTime(r.timeIn),
        formatTime(r.timeOut),
        r.workMinutes === null ? '' : toHours(r.workMinutes),
        toHours(r.overtimeMinutes),
        r.status,
        r.remarks,
      ]),
    ];
    const corrections = [
      ['Attendance ID', 'Date', 'Correction Date', 'Corrected By', 'Reason'],
      ...getMyCorrections()
        .filter((c) => {
          const record = getMyRecords().find(
            (r) => String(r.id) === String(c.attendanceId)
          );
          return (
            record &&
            record.date >= activeRange.start &&
            record.date <= activeRange.end
          );
        })
        .map((c) => [
          c.attendanceId,
          c.date || '',
          c.correctedAt || '',
          c.correctedBy || c.adminName || '',
          c.reason || '',
        ]),
    ];
    const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sheet(
      'DTR Summary',
      summary
    )}${sheet('Daily Records', daily)}${sheet(
      'Corrections',
      corrections
    )}</Workbook>`;
    downloadFile(
      xml,
      `My_DTR_${periodFilename()}.xls`,
      'application/vnd.ms-excel;charset=utf-8'
    );
  }
  $('exportExcelButton').addEventListener('click', exportExcel);
  $('exportPdfButton').addEventListener('click', () => window.print());

  $('logoutButton').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
  });
  $('mobileMenuButton').addEventListener('click', () => {
    $('sidebar').classList.toggle('open');
    $('sidebarOverlay').classList.toggle('active');
  });
  $('sidebarOverlay').addEventListener('click', () => {
    $('sidebar').classList.remove('open');
    $('sidebarOverlay').classList.remove('active');
  });
  document
    .querySelectorAll('.sidebar-nav a[href="#"]')
    .forEach((link) =>
      link.addEventListener('click', (event) => event.preventDefault())
    );
  window.addEventListener('storage', (event) => {
    if (
      [ATTENDANCE_KEY, SCHEDULE_KEY, OVERTIME_KEY, CORRECTION_KEY].includes(
        event.key
      )
    )
      render();
  });
  applyPeriod();
});
