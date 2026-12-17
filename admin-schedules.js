/* ============================================================
   ATTENDIFY Enviroterm - ADMIN SCHEDULES

   FRONTEND PROTOTYPE

   Schedule storage:
   localStorage key = attendifySchedules

   Employee sources:
   1. attendifyAccounts
   2. employees.js / window.employees

   Supports:
   - Fixed Schedule
   - Rotating Shift
   - Custom Schedule
   - Seven-day schedules
   - Rest days
   - Overnight shifts
   - Effective dates
   - Break periods
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* ============================================================
       ADMIN SESSION CHECK
    ============================================================ */

  const adminSession = sessionStorage.getItem('attendifyAdmin');

  if (!adminSession) {
    window.location.href = 'index.html';
    return;
  }

  /* ============================================================
       ELEMENT REFERENCES
    ============================================================ */

  const totalScheduleEmployees = document.getElementById(
    'totalScheduleEmployees'
  );

  const scheduledToday = document.getElementById('scheduledToday');

  const notScheduledToday = document.getElementById('notScheduledToday');

  const activeShiftCount = document.getElementById('activeShiftCount');

  const schedulePeriodTitle = document.getElementById('schedulePeriodTitle');

  const schedulePeriodRange = document.getElementById('schedulePeriodRange');

  const previousWeekButton = document.getElementById('previousWeekButton');

  const todayButton = document.getElementById('todayButton');

  const nextWeekButton = document.getElementById('nextWeekButton');

  const scheduleSearch = document.getElementById('scheduleSearch');

  const scheduleDepartmentFilter = document.getElementById(
    'scheduleDepartmentFilter'
  );

  const scheduleShiftFilter = document.getElementById('scheduleShiftFilter');

  const scheduleStatusFilter = document.getElementById('scheduleStatusFilter');

  const clearScheduleFilters = document.getElementById('clearScheduleFilters');

  const schedulesTableBody = document.getElementById('schedulesTableBody');

  const schedulesEmpty = document.getElementById('schedulesEmpty');

  const scheduleRecordCount = document.getElementById('scheduleRecordCount');

  /* ============================================================
       MODAL ELEMENTS
    ============================================================ */

  const addScheduleButton = document.getElementById('addScheduleButton');

  const addScheduleModal = document.getElementById('addScheduleModal');

  const addScheduleModalBackdrop = document.getElementById(
    'addScheduleModalBackdrop'
  );

  const closeAddScheduleModal = document.getElementById(
    'closeAddScheduleModal'
  );

  const cancelAddSchedule = document.getElementById('cancelAddSchedule');

  const addScheduleForm = document.getElementById('addScheduleForm');

  const addScheduleMessage = document.getElementById('addScheduleMessage');

  const saveScheduleButton = document.getElementById('saveScheduleButton');

  const scheduleEmployee = document.getElementById('scheduleEmployee');

  const scheduleType = document.getElementById('scheduleType');

  const scheduleWorkPattern = document.getElementById('scheduleWorkPattern');

  const scheduleEffectiveFrom = document.getElementById(
    'scheduleEffectiveFrom'
  );

  const scheduleEffectiveUntil = document.getElementById(
    'scheduleEffectiveUntil'
  );

  const scheduleDailyHours = document.getElementById('scheduleDailyHours');

  const scheduleWorkLocation = document.getElementById('scheduleWorkLocation');

  const scheduleBreakStart = document.getElementById('scheduleBreakStart');

  const scheduleBreakEnd = document.getElementById('scheduleBreakEnd');

  /* ============================================================
       CONSTANTS
    ============================================================ */

  const SCHEDULE_STORAGE_KEY = 'attendifySchedules';

  const ACCOUNT_STORAGE_KEY = 'attendifyAccounts';

  const DAYS = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ];

  /* ============================================================
       EMPLOYEE LIST
    ============================================================ */

  let employeeList = [];

  function loadEmployees() {
    const employees = [];

    /* ----------------------------------------------------------
         OFFICIAL EMPLOYEE DATA
      ---------------------------------------------------------- */

    if (Array.isArray(window.employees)) {
      window.employees.forEach((employee) => {
        employees.push(employee);
      });
    }

    /* ----------------------------------------------------------
         ADMIN-CREATED EMPLOYEES
      ---------------------------------------------------------- */

    try {
      const accounts = JSON.parse(
        localStorage.getItem(ACCOUNT_STORAGE_KEY) || '[]'
      );

      if (Array.isArray(accounts)) {
        accounts.forEach((account) => {
          const accountId = account.employeeId || account.id || account.empId;

          if (!accountId) {
            return;
          }

          const alreadyExists = employees.some(
            (employee) =>
              String(employee.employeeId || employee.id || employee.empId) ===
              String(accountId)
          );

          if (!alreadyExists) {
            employees.push(account);
          }
        });
      }
    } catch (error) {
      console.error('Unable to load employee accounts:', error);
    }

    employeeList = employees;

    return employeeList;
  }

  loadEmployees();

  /* ============================================================
       EMPLOYEE HELPERS
    ============================================================ */

  function getEmployeeId(employee) {
    return employee.employeeId || employee.id || employee.empId || '';
  }

  function getEmployeeName(employee) {
    const firstName = employee.firstName || employee.firstname || '';

    const lastName = employee.lastName || employee.lastname || '';

    const fullName = `${firstName} ${lastName}`.trim();

    return employee.fullName || employee.name || fullName || 'Unknown Employee';
  }

  function getEmployeeDepartment(employee) {
    return (
      employee.department ||
      employee.departmentName ||
      employee.dept ||
      'Unassigned'
    );
  }

  function findEmployee(employeeId) {
    return employeeList.find(
      (employee) => String(getEmployeeId(employee)) === String(employeeId)
    );
  }

  /* ============================================================
       SCHEDULE STORAGE
    ============================================================ */

  function getSchedules() {
    const storedSchedules = localStorage.getItem(SCHEDULE_STORAGE_KEY);

    /* ----------------------------------------------------------
         NO EXISTING DATA
      ---------------------------------------------------------- */

    if (!storedSchedules) {
      return createTemporarySchedules();
    }

    /* ----------------------------------------------------------
         READ EXISTING DATA
      ---------------------------------------------------------- */

    try {
      const parsed = JSON.parse(storedSchedules);

      if (!Array.isArray(parsed)) {
        return createTemporarySchedules();
      }

      /* --------------------------------------------------------
           MIGRATE OLD RECORDS
        -------------------------------------------------------- */

      const migratedSchedules = parsed.map((schedule) => {
        return {
          ...schedule,

          scheduleType: schedule.scheduleType || 'Fixed Schedule',

          workPattern: schedule.workPattern || 'Monday – Friday',

          dailyHours: schedule.dailyHours ?? 8,

          breakStart: schedule.breakStart || '12:00',

          breakEnd: schedule.breakEnd || '13:00',

          workLocation: schedule.workLocation || 'Office',

          effectiveFrom: schedule.effectiveFrom || null,

          effectiveUntil: schedule.effectiveUntil || null,

          saturday: schedule.saturday || {
            shift: 'Off',
            start: null,
            end: null,
          },

          sunday: schedule.sunday || {
            shift: 'Off',
            start: null,
            end: null,
          },
        };
      });

      localStorage.setItem(
        SCHEDULE_STORAGE_KEY,
        JSON.stringify(migratedSchedules)
      );

      return migratedSchedules;
    } catch (error) {
      console.error('Unable to read saved schedules:', error);

      return createTemporarySchedules();
    }
  }

  /* ============================================================
       TEMPORARY SAMPLE SCHEDULES
    ============================================================ */

  function createTemporarySchedules() {
    if (!employeeList.length) {
      return [];
    }

    const shiftPatterns = [
      {
        shift: 'Morning',
        start: '08:00',
        end: '17:00',
      },

      {
        shift: 'Morning',
        start: '08:00',
        end: '17:00',
      },

      {
        shift: 'Afternoon',
        start: '13:00',
        end: '22:00',
      },

      {
        shift: 'Evening',
        start: '16:00',
        end: '01:00',
      },
    ];

    const schedules = [];

    employeeList.forEach((employee, index) => {
      const pattern = shiftPatterns[index % shiftPatterns.length];

      const schedule = {
        id: `SCH-${String(index + 1).padStart(3, '0')}`,

        employeeId: getEmployeeId(employee),

        scheduleType: 'Fixed Schedule',

        workPattern: 'Monday – Friday',

        dailyHours: 8,

        breakStart: '12:00',

        breakEnd: '13:00',

        workLocation: 'Office',

        effectiveFrom: null,

        effectiveUntil: null,

        monday: createShift(pattern),

        tuesday: createShift(pattern),

        wednesday: createShift(pattern),

        thursday: createShift(pattern),

        friday: createShift(pattern),

        saturday: {
          shift: 'Off',
          start: null,
          end: null,
        },

        sunday: {
          shift: 'Off',
          start: null,
          end: null,
        },
      };

      /* Demonstrate off days */

      if (index % 5 === 1) {
        schedule.wednesday = {
          shift: 'Off',
          start: null,
          end: null,
        };
      }

      if (index % 5 === 3) {
        schedule.friday = {
          shift: 'Off',
          start: null,
          end: null,
        };
      }

      schedules.push(schedule);
    });

    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedules));

    return schedules;
  }

  function createShift(pattern) {
    return {
      shift: pattern.shift,

      start: pattern.start,

      end: pattern.end,
    };
  }

  /* ============================================================
       CURRENT SCHEDULES
    ============================================================ */

  let schedules = getSchedules();

  /* ============================================================
       WEEK CALCULATIONS
    ============================================================ */

  let currentWeekDate = new Date();

  function getMonday(date) {
    const result = new Date(date);

    const day = result.getDay();

    const difference = day === 0 ? -6 : 1 - day;

    result.setDate(result.getDate() + difference);

    result.setHours(0, 0, 0, 0);

    return result;
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function updateWeekDisplay() {
    const monday = getMonday(currentWeekDate);

    const friday = new Date(monday);

    friday.setDate(monday.getDate() + 4);

    schedulePeriodTitle.textContent = `Week of ${formatDate(monday)}`;

    schedulePeriodRange.textContent = `${formatDate(monday)} – ${formatDate(
      friday
    )}`;
  }

  /* ============================================================
       DAY HELPERS
    ============================================================ */

  function getDaySchedule(schedule, day) {
    return (
      schedule[day] || {
        shift: 'Off',
        start: null,
        end: null,
      }
    );
  }

  /* ============================================================
       SHIFT DISPLAY
    ============================================================ */

  function getShiftClass(shift) {
    switch (String(shift).toLowerCase()) {
      case 'morning':
        return 'morning';

      case 'afternoon':
        return 'afternoon';

      case 'evening':
        return 'evening';

      case 'night':
        return 'evening';

      case 'off':
      case 'rest day':
        return 'off';

      default:
        return 'off';
    }
  }

  function formatShift(daySchedule) {
    if (
      !daySchedule ||
      !daySchedule.shift ||
      daySchedule.shift === 'Off' ||
      daySchedule.shift === 'Rest Day'
    ) {
      return `
          <span class="shift-badge off">
            <strong>Off</strong>
          </span>
        `;
    }

    return `
        <div class="schedule-shift">
  
          <span class="shift-badge ${getShiftClass(daySchedule.shift)}">
            <strong>
              ${escapeHtml(daySchedule.shift)}
            </strong>
          </span>
  
          <small>
            ${escapeHtml(daySchedule.start || '')}
            –
            ${escapeHtml(daySchedule.end || '')}
          </small>
  
        </div>
      `;
  }

  /* ============================================================
       FILTERING
    ============================================================ */

  function getFilteredSchedules() {
    const searchValue = scheduleSearch.value.trim().toLowerCase();

    const departmentValue = scheduleDepartmentFilter.value;

    const shiftValue = scheduleShiftFilter.value;

    const statusValue = scheduleStatusFilter.value;

    return schedules.filter((schedule) => {
      const employee = findEmployee(schedule.employeeId);

      if (!employee) {
        return false;
      }

      const employeeName = getEmployeeName(employee);

      const employeeId = getEmployeeId(employee);

      const department = getEmployeeDepartment(employee);

      /* SEARCH */

      if (searchValue) {
        const matchesSearch =
          employeeName.toLowerCase().includes(searchValue) ||
          String(employeeId).toLowerCase().includes(searchValue);

        if (!matchesSearch) {
          return false;
        }
      }

      /* DEPARTMENT */

      if (departmentValue && department !== departmentValue) {
        return false;
      }

      /* SHIFT */

      if (shiftValue) {
        const hasShift = DAYS.some((day) => {
          const daySchedule = getDaySchedule(schedule, day);

          return daySchedule.shift === shiftValue;
        });

        if (!hasShift) {
          return false;
        }
      }

      /* STATUS */

      if (statusValue) {
        const status = getScheduleStatus(schedule);

        if (status !== statusValue) {
          return false;
        }
      }

      return true;
    });
  }

  function getScheduleStatus(schedule) {
    const scheduledDays = DAYS.filter((day) => {
      const shift = getDaySchedule(schedule, day);

      return shift.shift && shift.shift !== 'Off' && shift.shift !== 'Rest Day';
    });

    if (!scheduledDays.length) {
      return 'Not Scheduled';
    }

    return 'Scheduled';
  }

  /* ============================================================
       TABLE RENDERING
    ============================================================ */

  function renderSchedules() {
    const filteredSchedules = getFilteredSchedules();

    schedulesTableBody.innerHTML = '';

    if (!filteredSchedules.length) {
      schedulesEmpty.style.display = 'flex';

      scheduleRecordCount.textContent = '0 records';

      return;
    }

    schedulesEmpty.style.display = 'none';

    filteredSchedules.forEach((schedule) => {
      const employee = findEmployee(schedule.employeeId);

      if (!employee) {
        return;
      }

      const employeeName = getEmployeeName(employee);

      const employeeId = getEmployeeId(employee);

      const department = getEmployeeDepartment(employee);

      const row = document.createElement('tr');

      row.innerHTML = `
  
            <td>
  
              <div class="schedule-employee-cell">
  
                <div class="employee-avatar">
  
                  ${getInitials(employeeName)}
  
                </div>
  
                <div>
  
                  <strong>
                    ${escapeHtml(employeeName)}
                  </strong>
  
                  <span>
                    ${escapeHtml(String(employeeId))}
                  </span>
  
                </div>
  
              </div>
  
            </td>
  
  
            <td>
              ${escapeHtml(department)}
            </td>
  
  
            <td>
              ${formatShift(getDaySchedule(schedule, 'monday'))}
            </td>
  
  
            <td>
              ${formatShift(getDaySchedule(schedule, 'tuesday'))}
            </td>
  
  
            <td>
              ${formatShift(getDaySchedule(schedule, 'wednesday'))}
            </td>
  
  
            <td>
              ${formatShift(getDaySchedule(schedule, 'thursday'))}
            </td>
  
  
            <td>
              ${formatShift(getDaySchedule(schedule, 'friday'))}
            </td>
  
  
            <td>
  
              <button
                type="button"
                class="schedule-action-button"
                data-schedule-id="${escapeHtml(schedule.id)}"
              >
                Edit
              </button>
  
            </td>
  
          `;

      schedulesTableBody.appendChild(row);
    });

    scheduleRecordCount.textContent = `${filteredSchedules.length} ${
      filteredSchedules.length === 1 ? 'record' : 'records'
    }`;
  }

  /* ============================================================
       SUMMARY
    ============================================================ */

  function updateSummary() {
    const total = employeeList.length;

    const today = new Date()
      .toLocaleDateString('en-US', {
        weekday: 'long',
      })
      .toLowerCase();

    let scheduled = 0;

    let activeShifts = 0;

    schedules.forEach((schedule) => {
      const day = getDaySchedule(schedule, today);

      if (day.shift && day.shift !== 'Off' && day.shift !== 'Rest Day') {
        scheduled++;

        activeShifts++;
      }
    });

    const notScheduled = Math.max(total - scheduled, 0);

    totalScheduleEmployees.textContent = total;

    scheduledToday.textContent = scheduled;

    notScheduledToday.textContent = notScheduled;

    activeShiftCount.textContent = activeShifts;
  }

  /* ============================================================
       FILTER OPTIONS
    ============================================================ */

  function populateDepartmentFilter() {
    const departments = [
      ...new Set(employeeList.map(getEmployeeDepartment).filter(Boolean)),
    ].sort();

    scheduleDepartmentFilter.innerHTML = `
          <option value="">
            All Departments
          </option>
        `;

    departments.forEach((department) => {
      const option = document.createElement('option');

      option.value = department;

      option.textContent = department;

      scheduleDepartmentFilter.appendChild(option);
    });
  }

  function populateShiftFilter() {
    scheduleShiftFilter.innerHTML = `
  
        <option value="">
          All Shifts
        </option>
  
        <option value="Morning">
          Morning
        </option>
  
        <option value="Afternoon">
          Afternoon
        </option>
  
        <option value="Evening">
          Evening
        </option>
  
        <option value="Night">
          Night
        </option>
  
        <option value="Custom">
          Custom
        </option>
  
        <option value="Off">
          Rest Day
        </option>
  
      `;
  }

  /* ============================================================
       CLEAR FILTERS
    ============================================================ */

  function clearFilters() {
    scheduleSearch.value = '';

    scheduleDepartmentFilter.value = '';

    scheduleShiftFilter.value = '';

    scheduleStatusFilter.value = '';

    renderSchedules();
  }

  /* ============================================================
       MODAL — EMPLOYEE DROPDOWN
    ============================================================ */

  function populateScheduleEmployees() {
    loadEmployees();

    scheduleEmployee.innerHTML = `
          <option value="">
            Select Employee
          </option>
        `;

    const sortedEmployees = [...employeeList].sort((a, b) =>
      getEmployeeName(a).localeCompare(getEmployeeName(b))
    );

    sortedEmployees.forEach((employee) => {
      const employeeId = getEmployeeId(employee);

      if (!employeeId) {
        return;
      }

      const option = document.createElement('option');

      option.value = employeeId;

      option.textContent = `${getEmployeeName(employee)} — ${employeeId}`;

      scheduleEmployee.appendChild(option);
    });
  }

  /* ============================================================
       MODAL — SHIFT PRESETS
    ============================================================ */

  const SHIFT_PRESETS = {
    Morning: {
      start: '08:00',
      end: '17:00',
    },

    Afternoon: {
      start: '13:00',
      end: '22:00',
    },

    Evening: {
      start: '16:00',
      end: '01:00',
    },

    Night: {
      start: '22:00',
      end: '07:00',
    },

    Custom: {
      start: '08:00',
      end: '17:00',
    },

    Off: {
      start: '',
      end: '',
    },
  };

  function updateDayInputs(day) {
    const shiftSelect = document.querySelector(
      `.day-shift-select[data-day="${day}"]`
    );

    const startInput = document.querySelector(
      `.day-start-input[data-day="${day}"]`
    );

    const endInput = document.querySelector(
      `.day-end-input[data-day="${day}"]`
    );

    if (!shiftSelect || !startInput || !endInput) {
      return;
    }

    const selectedShift = shiftSelect.value;

    if (selectedShift === 'Off') {
      startInput.value = '';

      endInput.value = '';

      startInput.disabled = true;

      endInput.disabled = true;

      return;
    }

    startInput.disabled = false;

    endInput.disabled = false;

    if (selectedShift !== 'Custom') {
      const preset = SHIFT_PRESETS[selectedShift];

      if (preset) {
        startInput.value = preset.start;

        endInput.value = preset.end;
      }
    }
  }

  function setupShiftControls() {
    const shiftSelects = document.querySelectorAll('.day-shift-select');

    shiftSelects.forEach((select) => {
      select.addEventListener('change', () => {
        updateDayInputs(select.dataset.day);
      });
    });

    DAYS.forEach((day) => {
      updateDayInputs(day);
    });
  }

  /* ============================================================
       MODAL — RESET FORM
    ============================================================ */

  function resetScheduleForm() {
    addScheduleForm.reset();

    scheduleType.value = 'Fixed Schedule';

    scheduleWorkPattern.value = 'Monday – Friday';

    scheduleDailyHours.value = '8';

    scheduleWorkLocation.value = 'Office';

    scheduleBreakStart.value = '12:00';

    scheduleBreakEnd.value = '13:00';

    scheduleEffectiveFrom.value = getTodayDate();

    scheduleEffectiveUntil.value = '';

    DAYS.forEach((day, index) => {
      const select = document.querySelector(
        `.day-shift-select[data-day="${day}"]`
      );

      if (!select) {
        return;
      }

      if (day === 'saturday' || day === 'sunday') {
        select.value = 'Off';
      } else {
        select.value = 'Morning';
      }

      updateDayInputs(day);
    });

    clearScheduleMessage();
  }

  /* ============================================================
       MODAL — OPEN
    ============================================================ */

  function openScheduleModal() {
    populateScheduleEmployees();

    resetScheduleForm();

    addScheduleModal.classList.add('open');

    addScheduleModal.setAttribute('aria-hidden', 'false');

    document.body.style.overflow = 'hidden';

    setTimeout(() => {
      scheduleEmployee.focus();
    }, 50);
  }

  /* ============================================================
       MODAL — CLOSE
    ============================================================ */

  function closeScheduleModal() {
    addScheduleModal.classList.remove('open');

    addScheduleModal.setAttribute('aria-hidden', 'true');

    document.body.style.overflow = '';

    clearScheduleMessage();
  }

  /* ============================================================
       MODAL — MESSAGE
    ============================================================ */

  function showScheduleMessage(message, type = 'error') {
    addScheduleMessage.textContent = message;

    addScheduleMessage.className = `schedule-form-message visible ${type}`;
  }

  function clearScheduleMessage() {
    addScheduleMessage.textContent = '';

    addScheduleMessage.className = 'schedule-form-message';
  }

  /* ============================================================
       DATE HELPER
    ============================================================ */

  function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, '0');

    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  /* ============================================================
       COLLECT WEEKLY SCHEDULE
    ============================================================ */

  function collectWeeklySchedule() {
    const weeklySchedule = {};

    DAYS.forEach((day) => {
      const shiftSelect = document.querySelector(
        `.day-shift-select[data-day="${day}"]`
      );

      const startInput = document.querySelector(
        `.day-start-input[data-day="${day}"]`
      );

      const endInput = document.querySelector(
        `.day-end-input[data-day="${day}"]`
      );

      if (!shiftSelect || !startInput || !endInput) {
        weeklySchedule[day] = {
          shift: 'Off',
          start: null,
          end: null,
        };

        return;
      }

      const shift = shiftSelect.value;

      if (shift === 'Off') {
        weeklySchedule[day] = {
          shift: 'Off',

          start: null,

          end: null,
        };

        return;
      }

      weeklySchedule[day] = {
        shift: shift,

        start: startInput.value || null,

        end: endInput.value || null,
      };
    });

    return weeklySchedule;
  }

  /* ============================================================
       VALIDATE WEEKLY SCHEDULE
    ============================================================ */

  function validateWeeklySchedule(weeklySchedule) {
    let workingDayFound = false;

    for (const day of DAYS) {
      const daySchedule = weeklySchedule[day];

      if (!daySchedule || daySchedule.shift === 'Off') {
        continue;
      }

      workingDayFound = true;

      if (!daySchedule.start || !daySchedule.end) {
        return {
          valid: false,
          message: `${capitalize(day)} requires both a start and end time.`,
        };
      }
    }

    if (!workingDayFound) {
      return {
        valid: false,
        message: 'At least one working day must be configured.',
      };
    }

    return {
      valid: true,
    };
  }

  /* ============================================================
       VALIDATE FORM
    ============================================================ */

  function validateScheduleForm(weeklySchedule) {
    if (!scheduleEmployee.value) {
      return {
        valid: false,
        message: 'Please select an employee.',
      };
    }

    if (!scheduleEffectiveFrom.value) {
      return {
        valid: false,
        message: 'Please select an effective start date.',
      };
    }

    if (
      scheduleEffectiveUntil.value &&
      scheduleEffectiveUntil.value < scheduleEffectiveFrom.value
    ) {
      return {
        valid: false,
        message: 'Effective Until cannot be earlier than Effective From.',
      };
    }

    const dailyHours = Number(scheduleDailyHours.value);

    if (Number.isNaN(dailyHours) || dailyHours <= 0 || dailyHours > 24) {
      return {
        valid: false,
        message: 'Daily hours must be greater than 0 and no more than 24.',
      };
    }

    if (
      scheduleBreakStart.value &&
      scheduleBreakEnd.value &&
      scheduleBreakStart.value === scheduleBreakEnd.value
    ) {
      return {
        valid: false,
        message: 'Break start and break end cannot be the same time.',
      };
    }

    const weeklyValidation = validateWeeklySchedule(weeklySchedule);

    if (!weeklyValidation.valid) {
      return weeklyValidation;
    }

    return {
      valid: true,
    };
  }

  /* ============================================================
       GENERATE SCHEDULE ID
    ============================================================ */

  function generateScheduleId() {
    let highestNumber = 0;

    schedules.forEach((schedule) => {
      const match = String(schedule.id || '').match(/SCH-(\d+)/);

      if (match) {
        highestNumber = Math.max(highestNumber, Number(match[1]));
      }
    });

    return `SCH-${String(highestNumber + 1).padStart(3, '0')}`;
  }

  /* ============================================================
       SAVE NEW SCHEDULE
    ============================================================ */

  function saveNewSchedule() {
    const weeklySchedule = collectWeeklySchedule();

    const validation = validateScheduleForm(weeklySchedule);

    if (!validation.valid) {
      showScheduleMessage(validation.message);

      return;
    }

    const employeeId = scheduleEmployee.value;

    const employee = findEmployee(employeeId);

    if (!employee) {
      showScheduleMessage('The selected employee could not be found.');

      return;
    }

    /* ----------------------------------------------------------
         PREVENT DUPLICATE ACTIVE SCHEDULE
         ----------------------------------------------------------
         For the current frontend prototype, one active schedule
         is kept per employee so the employee-side schedule page
         has one clear schedule to display.
      ---------------------------------------------------------- */

    const existingIndex = schedules.findIndex(
      (schedule) => String(schedule.employeeId) === String(employeeId)
    );

    const newSchedule = {
      id: generateScheduleId(),
      employeeId: employeeId,
      scheduleType: scheduleType.value,
      workPattern: scheduleWorkPattern.value,
      dailyHours: Number(scheduleDailyHours.value),
      breakStart: scheduleBreakStart.value || null,
      breakEnd: scheduleBreakEnd.value || null,
      workLocation: scheduleWorkLocation.value,
      effectiveFrom: scheduleEffectiveFrom.value,
      effectiveUntil: scheduleEffectiveUntil.value || null,
      monday: weeklySchedule.monday,
      tuesday: weeklySchedule.tuesday,
      wednesday: weeklySchedule.wednesday,
      thursday: weeklySchedule.thursday,
      friday: weeklySchedule.friday,
      saturday: weeklySchedule.saturday,
      sunday: weeklySchedule.sunday,
      createdAt: new Date().toISOString(),
      createdBy: getAdminName(),
    };

    if (existingIndex !== -1) {
      const confirmed = window.confirm(
        `${getEmployeeName(employee)} already has a schedule.\n\n` +
          `Replace the existing schedule with this new schedule?`
      );

      if (!confirmed) {
        return;
      }

      schedules[existingIndex] = newSchedule;
    } else {
      schedules.push(newSchedule);
    }

    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedules));

    /* Refresh everything */

    loadEmployees();
    populateDepartmentFilter();
    populateShiftFilter();
    updateSummary();
    renderSchedules();
    showScheduleMessage('Schedule saved successfully.', 'success');
    saveScheduleButton.disabled = true;
    setTimeout(() => {
      closeScheduleModal();

      saveScheduleButton.disabled = false;
    }, 700);
  }

  /* ============================================================
       ADMIN NAME
    ============================================================ */

  function getAdminName() {
    try {
      const admin = JSON.parse(
        sessionStorage.getItem('attendifyAdmin') || '{}'
      );

      return admin.name || admin.fullName || admin.username || 'Administrator';
    } catch (error) {
      return 'Administrator';
    }
  }

  /* ============================================================
       EDIT BUTTON
    ============================================================ */

  function handleEditSchedule(scheduleId) {
    const schedule = schedules.find(
      (item) => String(item.id) === String(scheduleId)
    );

    if (!schedule) {
      return;
    }

    /*
        Edit modal will be implemented after
        Add Schedule is fully tested.
  
        For now we keep the existing Edit
        behavior from the prototype.
      */

    alert(
      `Editing schedule ${schedule.id}\n\n` +
        `The Add Schedule system is now active. ` +
        `The full Edit Schedule workflow can use the same modal next.`
    );
  }

  /* ============================================================
       SECURITY / HTML ESCAPING
    ============================================================ */

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getInitials(name) {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);

    if (!parts.length) {
      return '?';
    }

    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function capitalize(value) {
    return String(value).charAt(0).toUpperCase() + String(value).slice(1);
  }

  /* ============================================================
       WEEK NAVIGATION
    ============================================================ */

  previousWeekButton.addEventListener('click', () => {
    currentWeekDate.setDate(currentWeekDate.getDate() - 7);

    updateWeekDisplay();
    renderSchedules();
  });

  todayButton.addEventListener('click', () => {
    currentWeekDate = new Date();

    updateWeekDisplay();

    renderSchedules();
  });

  nextWeekButton.addEventListener('click', () => {
    currentWeekDate.setDate(currentWeekDate.getDate() + 7);

    updateWeekDisplay();

    renderSchedules();
  });

  /* ============================================================
       FILTER EVENTS
    ============================================================ */

  scheduleSearch.addEventListener('input', renderSchedules);

  scheduleDepartmentFilter.addEventListener('change', renderSchedules);

  scheduleShiftFilter.addEventListener('change', renderSchedules);

  scheduleStatusFilter.addEventListener('change', renderSchedules);

  clearScheduleFilters.addEventListener('click', clearFilters);

  /* ============================================================
       ADD SCHEDULE EVENTS
    ============================================================ */

  if (addScheduleButton) {
    addScheduleButton.addEventListener('click', openScheduleModal);
  }

  if (closeAddScheduleModal) {
    closeAddScheduleModal.addEventListener('click', closeScheduleModal);
  }

  if (cancelAddSchedule) {
    cancelAddSchedule.addEventListener('click', closeScheduleModal);
  }

  if (addScheduleModalBackdrop) {
    addScheduleModalBackdrop.addEventListener('click', closeScheduleModal);
  }

  if (addScheduleForm) {
    addScheduleForm.addEventListener('submit', (event) => {
      event.preventDefault();

      clearScheduleMessage();

      saveNewSchedule();
    });
  }

  /* ESCAPE TO CLOSE */
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && addScheduleModal.classList.contains('open')) {
      closeScheduleModal();
    }
  });

  /* ============================================================
       EDIT BUTTON EVENTS
    ============================================================ */

  schedulesTableBody.addEventListener('click', (event) => {
    const button = event.target.closest('.schedule-action-button');

    if (!button) {
      return;
    }

    handleEditSchedule(button.dataset.scheduleId);
  });

  /* ============================================================
       STORAGE SYNC
    ============================================================ */

  window.addEventListener('storage', (event) => {
    if (event.key === SCHEDULE_STORAGE_KEY) {
      schedules = getSchedules();

      updateSummary();
      renderSchedules();
    }

    if (event.key === ACCOUNT_STORAGE_KEY) {
      loadEmployees();
      populateScheduleEmployees();
      populateDepartmentFilter();
      updateSummary();
      renderSchedules();
    }
  });

  /* ============================================================
       INITIALIZE MODAL
    ============================================================ */
  setupShiftControls();
  populateScheduleEmployees();
  populateDepartmentFilter();
  populateShiftFilter();
  updateWeekDisplay();
  updateSummary();
  renderSchedules();
});
