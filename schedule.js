/* =========================================================
   ENVIROTERM CORP. ATTENDIFY - EMPLOYEE - MY SCHEDULE
   ---------------------------------------------------------
   FRONTEND PROTOTYPE

   Shared schedule data:
   localStorage key: attendifySchedules

   Schedule structure:

   {
     id: "SCH-001",
     employeeId: "EMP001",

     workPattern: "Monday – Friday",
     dailyHours: 8,

     breakStart: "12:00",
     breakEnd: "13:00",

     workLocation: "Office",

     monday: {
       shift: "Morning",
       start: "08:00",
       end: "17:00"
     },
     ...
   }
   BACKEND LATER:
   Replace loadSchedules() with API request.
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  /* =========================================================
     AUTHENTICATION / SESSION
  ========================================================= */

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

  /* =========================================================
     CONSTANTS
  ========================================================= */

  const SCHEDULE_STORAGE_KEY = 'attendifySchedules';

  const WEEKDAYS = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ];

  const DAY_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

  /* =========================================================
     EMPLOYEE INFORMATION
  ========================================================= */

  const fullName = [employee.firstName, employee.lastName]
    .filter(Boolean)
    .join(' ');

  const headerEmployeeName = document.getElementById('headerEmployeeName');

  if (headerEmployeeName) {
    headerEmployeeName.textContent = fullName;
  }

  /* =========================================================
     EMPLOYEE AVATAR
  ========================================================= */

  const headerAvatar = document.getElementById('headerAvatar');

  if (headerAvatar) {
    const firstInitial = employee.firstName ? employee.firstName.charAt(0) : '';

    const lastInitial = employee.lastName ? employee.lastName.charAt(0) : '';

    headerAvatar.textContent = (firstInitial + lastInitial).toUpperCase();
  }

  /* =========================================================
     DOM REFERENCES
  ========================================================= */

  const scheduleDate = document.getElementById('scheduleDate');

  const todayScheduleTitle = document.getElementById('todayScheduleTitle');

  const todayScheduleDescription = document.getElementById(
    'todayScheduleDescription'
  );

  const todayShiftHours = document.getElementById('todayShiftHours');

  const todayBreakHours = document.getElementById('todayBreakHours');
  const todayWorkLocation = document.getElementById('todayWorkLocation');
  const todayExpectedTime = document.getElementById('todayExpectedTime');
  const weeklySchedule = document.getElementById('weeklySchedule');
  const weekRange = document.getElementById('weekRange');
  const workPatternValue = document.getElementById('workPatternValue');
  const dailyHoursValue = document.getElementById('dailyHoursValue');
  const scheduleLocationValue = document.getElementById(
    'scheduleLocationValue'
  );

  const upcomingScheduleList = document.getElementById('upcomingScheduleList');

  /* =========================================================
     DATE HELPERS
  ========================================================= */

  const today = new Date();

  function startOfDay(date) {
    const result = new Date(date);

    result.setHours(0, 0, 0, 0);

    return result;
  }

  function getMonday(date) {
    const result = new Date(date);

    const day = result.getDay();

    const difference = day === 0 ? -6 : 1 - day;

    result.setDate(result.getDate() + difference);

    result.setHours(0, 0, 0, 0);

    return result;
  }

  function getDateForWeekday(monday, weekdayIndex) {
    const result = new Date(monday);

    result.setDate(monday.getDate() + weekdayIndex);

    return result;
  }

  function getWeekdayKey(date) {
    const day = date.getDay();

    /*
      JavaScript:
      Sunday = 0
      Monday = 1
      ...
      Saturday = 6
    */

    return WEEKDAYS[day === 0 ? 6 : day - 1];
  }

  function formatLongDate(date) {
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function formatShortDate(date) {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function formatMonthDay(date) {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }

  function formatDayName(date) {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
    });
  }

  /* =========================================================
     TIME HELPERS
  ========================================================= */

  function formatTime(time) {
    if (!time) {
      return '—';
    }

    /*
      Handles:
      08:00
      13:00
      17:00
      01:00
    */

    const parts = String(time).split(':');

    if (parts.length < 2) {
      return String(time);
    }

    let hours = parseInt(parts[0], 10);
    const minutes = parts[1];

    if (Number.isNaN(hours)) {
      return String(time);
    }

    const period = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12;

    if (hours === 0) {
      hours = 12;
    }

    return `${hours}:${minutes} ${period}`;
  }

  function formatTimeRange(start, end) {
    if (!start || !end) {
      return '—';
    }

    return `${formatTime(start)} – ${formatTime(end)}`;
  }

  /* =========================================================
     SCHEDULE HELPERS
  ========================================================= */

  function getDaySchedule(schedule, day) {
    if (schedule && schedule[day] && typeof schedule[day] === 'object') {
      return schedule[day];
    }

    return {
      shift: 'Off',
      start: null,
      end: null,
    };
  }

  function isWorkingDay(daySchedule) {
    if (!daySchedule) {
      return false;
    }

    const shift = String(daySchedule.shift || '')
      .trim()
      .toLowerCase();

    return (
      shift !== '' &&
      shift !== 'off' &&
      shift !== 'rest' &&
      shift !== 'rest day'
    );
  }

  function getShiftName(daySchedule) {
    if (!daySchedule || !isWorkingDay(daySchedule)) {
      return 'Rest Day';
    }

    return daySchedule.shift || 'Regular Shift';
  }

  /* =========================================================
     LOAD SCHEDULE DATA
  ========================================================= */

  function loadSchedules() {
    const storedSchedules = localStorage.getItem(SCHEDULE_STORAGE_KEY);

    if (!storedSchedules) {
      return [];
    }

    try {
      const parsed = JSON.parse(storedSchedules);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to read saved schedules:', error);

      return [];
    }
  }

  function findEmployeeSchedule(schedules) {
    return schedules.find(
      (schedule) => String(schedule.employeeId) === String(employee.employeeId)
    );
  }

  /* =========================================================
     DEFAULT DISPLAY VALUES
     ---------------------------------------------------------
     These are only fallback values for older temporary
     schedule records that do not yet contain Option B
     fields.

     New schedule records should contain these properties.
  ========================================================= */

  function getWorkPattern(schedule) {
    if (schedule && schedule.workPattern) {
      return schedule.workPattern;
    }

    return 'Monday – Friday';
  }

  function getDailyHours(schedule) {
    if (
      schedule &&
      schedule.dailyHours !== undefined &&
      schedule.dailyHours !== null &&
      schedule.dailyHours !== ''
    ) {
      return schedule.dailyHours;
    }

    return 8;
  }

  function getBreakStart(schedule) {
    if (schedule && schedule.breakStart) {
      return schedule.breakStart;
    }

    return '12:00';
  }

  function getBreakEnd(schedule) {
    if (schedule && schedule.breakEnd) {
      return schedule.breakEnd;
    }

    return '13:00';
  }

  function getWorkLocation(schedule) {
    if (schedule && schedule.workLocation) {
      return schedule.workLocation;
    }

    return 'Office';
  }

  /* =========================================================
     TODAY'S DATE
  ========================================================= */

  function renderCurrentDate() {
    if (!scheduleDate) {
      return;
    }

    scheduleDate.textContent = formatLongDate(today);
  }

  /* =========================================================
     TODAY'S SCHEDULE
  ========================================================= */

  function renderTodaySchedule(schedule) {
    if (!schedule) {
      if (todayScheduleTitle) {
        todayScheduleTitle.textContent = 'No Schedule Assigned';
      }

      if (todayScheduleDescription) {
        todayScheduleDescription.textContent =
          'No work schedule has been assigned to you yet.';
      }

      if (todayShiftHours) {
        todayShiftHours.textContent = '—';
      }

      if (todayBreakHours) {
        todayBreakHours.textContent = '—';
      }

      if (todayWorkLocation) {
        todayWorkLocation.textContent = '—';
      }

      if (todayExpectedTime) {
        todayExpectedTime.textContent = '—';
      }

      return;
    }

    const todayKey = getWeekdayKey(today);

    const todaySchedule = getDaySchedule(schedule, todayKey);

    const working = isWorkingDay(todaySchedule);

    if (todayScheduleTitle) {
      todayScheduleTitle.textContent = working
        ? todaySchedule.shift === 'Morning' ||
          todaySchedule.shift === 'Afternoon' ||
          todaySchedule.shift === 'Evening'
          ? 'Regular Workday'
          : `${todaySchedule.shift} Shift`
        : 'Rest Day';
    }

    if (todayScheduleDescription) {
      todayScheduleDescription.textContent = working
        ? 'You are scheduled to work today.'
        : 'You are not scheduled to work today.';
    }

    if (todayShiftHours) {
      todayShiftHours.textContent = working
        ? formatTimeRange(todaySchedule.start, todaySchedule.end)
        : 'Rest Day';
    }

    if (todayBreakHours) {
      todayBreakHours.textContent = working
        ? formatTimeRange(getBreakStart(schedule), getBreakEnd(schedule))
        : '—';
    }

    if (todayWorkLocation) {
      todayWorkLocation.textContent = working ? getWorkLocation(schedule) : '—';
    }

    if (todayExpectedTime) {
      todayExpectedTime.textContent = working
        ? formatTime(todaySchedule.start)
        : '—';
    }
  }

  /* =========================================================
     WEEKLY SCHEDULE
  ========================================================= */

  function renderWeeklySchedule(schedule) {
    if (!weeklySchedule) {
      return;
    }

    weeklySchedule.innerHTML = '';

    const monday = getMonday(today);

    const sunday = getDateForWeekday(monday, 6);

    if (weekRange) {
      weekRange.textContent = `${formatMonthDay(monday)} – ${formatLongDate(
        sunday
      ).replace(/^[A-Za-z]+ /, '')}`;

      /*
        The above creates a compact range such as:
        Sep 14 – 20, 2026

        We then rebuild it below to handle
        cross-month / cross-year weeks correctly.
      */

      const sameMonth = monday.getMonth() === sunday.getMonth();

      const sameYear = monday.getFullYear() === sunday.getFullYear();

      if (sameMonth && sameYear) {
        weekRange.textContent = `${monday.toLocaleDateString('en-US', {
          month: 'long',
        })} ${monday.getDate()} – ${sunday.getDate()}, ${sunday.getFullYear()}`;
      } else if (!sameMonth && sameYear) {
        weekRange.textContent = `${monday.toLocaleDateString('en-US', {
          month: 'short',
        })} ${monday.getDate()} – ${sunday.toLocaleDateString('en-US', {
          month: 'short',
        })} ${sunday.getDate()}, ${sunday.getFullYear()}`;
      } else {
        weekRange.textContent = `${formatShortDate(monday)} – ${formatShortDate(
          sunday
        )}`;
      }
    }

    for (let index = 0; index < 7; index++) {
      const date = getDateForWeekday(monday, index);

      const dayKey = WEEKDAYS[index];

      const dayLabel = DAY_LABELS[index];

      const daySchedule = getDaySchedule(schedule, dayKey);

      const working = isWorkingDay(daySchedule);

      const isToday =
        startOfDay(date).getTime() === startOfDay(today).getTime();

      const card = document.createElement('article');

      card.className = 'schedule-day';

      if (isToday) {
        card.classList.add('today');
      }

      const todayBadge = isToday ? '<em>TODAY</em>' : '';

      const statusText = working ? 'WORKING' : 'REST DAY';

      const statusClass = working ? 'working' : 'rest';

      const shiftText = working ? getShiftName(daySchedule) : 'Rest Day';

      const timeText = working
        ? formatTimeRange(daySchedule.start, daySchedule.end)
        : '';

      card.innerHTML = `
        <div class="schedule-day-header">
          <span>${dayLabel}</span>
          <strong>${date.getDate()}</strong>
          ${todayBadge}
        </div>

        <div class="schedule-day-body">

          <span class="day-status ${statusClass}">
            ${statusText}
          </span>

          <strong>
            ${shiftText}
          </strong>

          ${working ? `<span>${timeText}</span>` : `<span>Not scheduled</span>`}

          ${
            working
              ? `<small>${getWorkLocation(schedule)}</small>`
              : `<small>Enjoy your day off</small>`
          }

        </div>
      `;

      weeklySchedule.appendChild(card);
    }
  }

  /* =========================================================
     SCHEDULE DETAILS
  ========================================================= */

  function renderScheduleDetails(schedule) {
    if (!schedule) {
      return;
    }

    if (workPatternValue) {
      workPatternValue.textContent = getWorkPattern(schedule);
    }

    if (dailyHoursValue) {
      const hours = Number(getDailyHours(schedule));

      dailyHoursValue.textContent = Number.isFinite(hours)
        ? `${hours} ${hours === 1 ? 'Hour' : 'Hours'}`
        : `${getDailyHours(schedule)} Hours`;
    }

    if (scheduleLocationValue) {
      scheduleLocationValue.textContent = getWorkLocation(schedule);
    }
  }

  /* =========================================================
     UPCOMING SCHEDULE
  ========================================================= */

  function renderUpcomingSchedule(schedule) {
    if (!upcomingScheduleList) {
      return;
    }

    upcomingScheduleList.innerHTML = '';

    if (!schedule) {
      upcomingScheduleList.innerHTML = `
        <div class="upcoming-item">
          <div class="upcoming-details">
            <strong>No schedule assigned</strong>
            <span>Your upcoming schedule is not available.</span>
          </div>
        </div>
      `;

      return;
    }

    const upcomingDays = [];

    /*
      Look forward up to 14 days.

      We only display actual working days.
      Rest days are intentionally skipped.
    */

    for (let offset = 1; offset <= 14; offset++) {
      const date = new Date(today);

      date.setDate(today.getDate() + offset);

      const dayKey = getWeekdayKey(date);

      const daySchedule = getDaySchedule(schedule, dayKey);

      if (!isWorkingDay(daySchedule)) {
        continue;
      }

      upcomingDays.push({
        date,
        schedule: daySchedule,
      });

      /*
        Display the next 3 working days.
      */

      if (upcomingDays.length >= 3) {
        break;
      }
    }

    if (!upcomingDays.length) {
      upcomingScheduleList.innerHTML = `
        <div class="upcoming-item">
          <div class="upcoming-details">
            <strong>No upcoming workdays</strong>
            <span>No scheduled working days were found.</span>
          </div>
        </div>
      `;

      return;
    }

    upcomingDays.forEach(({ date, schedule: daySchedule }) => {
      const item = document.createElement('div');

      item.className = 'upcoming-item';

      const dayName = formatDayName(date);

      const dateParts = date
        .toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
        .split(' ');

      const month = date
        .toLocaleDateString('en-US', {
          month: 'short',
        })
        .toUpperCase();

      const dayNumber = date.getDate();

      item.innerHTML = `
          <div class="upcoming-date">
            <span>${month}</span>
            <strong>${dayNumber}</strong>
          </div>

          <div class="upcoming-details">

            <strong>
              ${dayName} — ${getShiftName(daySchedule)}
            </strong>

            <span>
              ${formatTimeRange(
                daySchedule.start,
                daySchedule.end
              )} · ${getWorkLocation(schedule)}
            </span>

          </div>

          <span class="upcoming-status">
            Scheduled
          </span>
        `;

      upcomingScheduleList.appendChild(item);
    });
  }

  /* =========================================================
     NO SCHEDULE STATE
  ========================================================= */

  function renderNoScheduleState() {
    if (weeklySchedule) {
      weeklySchedule.innerHTML = `
        <div style="
          grid-column: 1 / -1;
          min-height: 160px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 30px;
          border: 1px solid var(--border);
          border-radius: 10px;
          background: var(--white);
          color: var(--text-light);
          font-size: 11px;
          text-align: center;
        ">
          No schedule has been assigned to this employee.
        </div>
      `;
    }

    if (todayScheduleTitle) {
      todayScheduleTitle.textContent = 'No Schedule Assigned';
    }

    if (todayScheduleDescription) {
      todayScheduleDescription.textContent =
        'No work schedule has been assigned to you yet.';
    }

    if (todayShiftHours) {
      todayShiftHours.textContent = '—';
    }

    if (todayBreakHours) {
      todayBreakHours.textContent = '—';
    }

    if (todayWorkLocation) {
      todayWorkLocation.textContent = '—';
    }

    if (todayExpectedTime) {
      todayExpectedTime.textContent = '—';
    }

    if (workPatternValue) {
      workPatternValue.textContent = 'Not Assigned';
    }

    if (dailyHoursValue) {
      dailyHoursValue.textContent = '—';
    }

    if (scheduleLocationValue) {
      scheduleLocationValue.textContent = '—';
    }

    if (upcomingScheduleList) {
      upcomingScheduleList.innerHTML = `
        <div class="upcoming-item">
          <div class="upcoming-details">
            <strong>No upcoming schedule</strong>
            <span>Contact your administrator for schedule information.</span>
          </div>
        </div>
      `;
    }
  }

  /* =========================================================
     INITIALIZE SCHEDULE
  ========================================================= */

  function initializeSchedule() {
    renderCurrentDate();

    const schedules = loadSchedules();

    const employeeSchedule = findEmployeeSchedule(schedules);

    if (!employeeSchedule) {
      console.warn(`No schedule found for employee ${employee.employeeId}.`);

      renderNoScheduleState();

      return;
    }

    renderTodaySchedule(employeeSchedule);

    renderWeeklySchedule(employeeSchedule);

    renderScheduleDetails(employeeSchedule);

    renderUpcomingSchedule(employeeSchedule);
  }

  initializeSchedule();

  /* =========================================================
     STORAGE CHANGE LISTENER
     ---------------------------------------------------------
     Allows the employee page to refresh when an admin
     changes schedule data in another browser tab.
  ========================================================= */

  window.addEventListener('storage', (event) => {
    if (event.key === SCHEDULE_STORAGE_KEY) {
      initializeSchedule();
    }
  });

  /* =========================================================
     LOGOUT
  ========================================================= */

  const logoutButton = document.getElementById('logoutButton');

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      sessionStorage.removeItem('attendifyCurrentUser');

      window.location.href = 'index.html';
    });
  }

  /* =========================================================
     MOBILE SIDEBAR
  ========================================================= */

  const mobileMenuButton = document.getElementById('mobileMenuButton');

  const sidebar = document.getElementById('sidebar');

  const sidebarOverlay = document.getElementById('sidebarOverlay');

  if (mobileMenuButton && sidebar) {
    mobileMenuButton.addEventListener('click', () => {
      /*
          dashboard.css expects
          .sidebar.open on mobile.
        */

      sidebar.classList.toggle('open');

      if (sidebarOverlay) {
        sidebarOverlay.classList.toggle('active');
      }
    });
  }

  /* =========================================================
     MOBILE OVERLAY
  ========================================================= */

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => {
      sidebar.classList.remove('open');

      sidebarOverlay.classList.remove('active');
    });
  }

  /* =========================================================
     CLOSE MOBILE MENU AFTER NAVIGATION
  ========================================================= */

  const navItems = document.querySelectorAll('.nav-item');

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      if (window.innerWidth <= 850 && sidebar) {
        sidebar.classList.remove('open');

        if (sidebarOverlay) {
          sidebarOverlay.classList.remove('active');
        }
      }
    });
  });
});
