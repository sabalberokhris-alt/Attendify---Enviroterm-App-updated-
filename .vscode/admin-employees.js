/* ============================================================
   ATTENDIFY ADMIN — EMPLOYEES PAGE
============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* ========================================================
       ADMIN SESSION
    ======================================================== */

  const adminSession = sessionStorage.getItem('attendifyAdmin');

  if (!adminSession) {
    window.location.href = 'index.html';
    return;
  }

  let admin = {};

  try {
    admin = JSON.parse(adminSession);
  } catch (error) {
    sessionStorage.removeItem('attendifyAdmin');
    window.location.href = 'index.html';
    return;
  }

  /* ========================================================
       ELEMENTS
    ======================================================== */

  const sidebar = document.getElementById('sidebar');

  const overlay = document.getElementById('sidebarOverlay');

  const mobileMenuButton = document.getElementById('mobileMenuButton');

  const logoutButton = document.getElementById('logoutButton');

  const headerAdminName = document.getElementById('headerAdminName');

  const headerAdminRole = document.getElementById('headerAdminRole');

  const adminAvatar = document.getElementById('adminAvatar');

  const totalEmployees = document.getElementById('totalEmployees');

  const activeEmployees = document.getElementById('activeEmployees');

  const inactiveEmployees = document.getElementById('inactiveEmployees');

  const departmentCount = document.getElementById('departmentCount');

  const employeeSearch = document.getElementById('employeeSearch');

  const departmentFilter = document.getElementById('departmentFilter');

  const statusFilter = document.getElementById('statusFilter');

  const clearEmployeeFilters = document.getElementById('clearEmployeeFilters');

  const employeesTableBody = document.getElementById('employeesTableBody');

  const employeesEmpty = document.getElementById('employeesEmpty');

  const employeeRecordCount = document.getElementById('employeeRecordCount');

  const addEmployeeButton = document.getElementById('addEmployeeButton');

  /* ========================================================
       ADMIN PROFILE
    ======================================================== */

  const adminName =
    admin.name || admin.fullName || admin.username || 'Administrator';

  const adminRole = admin.role || 'System Administrator';

  headerAdminName.textContent = adminName;

  headerAdminRole.textContent = adminRole;

  const nameParts = adminName.trim().split(/\s+/);

  let initials = 'A';

  if (nameParts.length >= 2) {
    initials =
      nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0);
  } else if (nameParts.length === 1) {
    initials = nameParts[0].charAt(0);
  }

  adminAvatar.textContent = initials.toUpperCase();

  /* ========================================================
       MOBILE SIDEBAR
    ======================================================== */

  function openSidebar() {
    sidebar.classList.add('open');
    overlay.classList.add('active');

    document.body.classList.add('sidebar-open');
  }

  function closeSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');

    document.body.classList.remove('sidebar-open');
  }

  mobileMenuButton.addEventListener('click', () => {
    if (sidebar.classList.contains('open')) {
      closeSidebar();
    } else {
      openSidebar();
    }
  });

  overlay.addEventListener('click', closeSidebar);

  /* ========================================================
       LOGOUT
    ======================================================== */

  logoutButton.addEventListener('click', () => {
    sessionStorage.removeItem('attendifyAdmin');

    sessionStorage.removeItem('attendifyReviewAttendance');

    window.location.href = 'index.html';
  });

  /* ========================================================
       HTML ESCAPE
    ======================================================== */

  function escapeHTML(value) {
    if (value === null || value === undefined) {
      return '';
    }

    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ========================================================
       GET ACCOUNTS
    ======================================================== */

  function getAccounts() {
    try {
      const accounts =
        JSON.parse(localStorage.getItem('attendifyAccounts')) || [];

      return Array.isArray(accounts) ? accounts : [];
    } catch (error) {
      console.error('Unable to load accounts:', error);

      return [];
    }
  }

  /* ========================================================
       GET OFFICIAL EMPLOYEE LIST
       
       employees.js should expose:
       
       const employees = [...]
       
       OR
       
       window.employees = [...]
       
       ======================================================== */

  function getOfficialEmployees() {
    if (Array.isArray(window.employees)) {
      return window.employees;
    }

    if (Array.isArray(window.employeeList)) {
      return window.employeeList;
    }

    return [];
  }

  /* ========================================================
       NORMALIZE EMPLOYEE DATA
    ======================================================== */

  function normalizeEmployee(employee) {
    const firstName = employee.firstName || employee.firstname || '';

    const lastName = employee.lastName || employee.lastname || '';

    const name =
      employee.name ||
      employee.fullName ||
      `${firstName} ${lastName}`.trim() ||
      `Employee ${employee.employeeId || ''}`;

    return {
      employeeId: String(employee.employeeId || employee.id || ''),

      firstName,

      lastName,

      name,

      department: employee.department || employee.dept || 'Unassigned',

      position:
        employee.position || employee.jobTitle || employee.role || 'Employee',

      status: employee.status || 'Active',
    };
  }

  /* ========================================================
       BUILD EMPLOYEE DIRECTORY
    ======================================================== */

  function getEmployees() {
    const officialEmployees = getOfficialEmployees().map(normalizeEmployee);

    const accounts = getAccounts();

    /*
     * If employees.js is available,
     * use it as the official employee directory.
     */

    if (officialEmployees.length) {
      return officialEmployees.map((employee) => {
        const account = accounts.find(
          (item) => String(item.employeeId) === employee.employeeId
        );

        return {
          ...employee,

          accountStatus: account ? account.status || 'Active' : 'Unregistered',
        };
      });
    }

    /*
     * Fallback:
     * Build the directory from registered accounts.
     */

    return accounts.map((account) => {
      const firstName = account.firstName || '';

      const lastName = account.lastName || '';

      const name =
        account.name ||
        `${firstName} ${lastName}`.trim() ||
        `Employee ${account.employeeId || ''}`;

      return {
        employeeId: String(account.employeeId || ''),

        firstName,

        lastName,

        name,

        department: account.department || 'Unassigned',

        position: account.position || 'Employee',

        status: account.status || 'Active',

        accountStatus: account.status || 'Active',
      };
    });
  }

  /* ========================================================
       INITIALS
    ======================================================== */

  function getInitials(name) {
    const parts = name.trim().split(/\s+/).filter(Boolean);

    if (!parts.length) {
      return 'E';
    }

    if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }

    return (
      parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    ).toUpperCase();
  }

  /* ========================================================
       STATUS
    ======================================================== */

  function getStatus(employee) {
    if (employee.accountStatus === 'Unregistered') {
      return 'unregistered';
    }

    const status = String(
      employee.accountStatus || employee.status || 'Active'
    ).toLowerCase();

    return status === 'inactive' ? 'inactive' : 'active';
  }

  /* ========================================================
       POPULATE DEPARTMENTS
    ======================================================== */

  function populateDepartments(employees) {
    const departments = [
      ...new Set(
        employees.map((employee) => employee.department).filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));

    departmentFilter.innerHTML = `<option value="all">
                All Departments
            </option>`;

    departments.forEach((department) => {
      const option = document.createElement('option');

      option.value = department;

      option.textContent = department;

      departmentFilter.appendChild(option);
    });
  }

  /* ========================================================
       UPDATE SUMMARY
    ======================================================== */

  function updateSummary(employees) {
    const total = employees.length;

    const active = employees.filter(
      (employee) => getStatus(employee) === 'active'
    ).length;

    const inactive = employees.filter(
      (employee) => getStatus(employee) === 'inactive'
    ).length;

    const departments = new Set(
      employees.map((employee) => employee.department).filter(Boolean)
    );

    totalEmployees.textContent = total;

    activeEmployees.textContent = active;

    inactiveEmployees.textContent = inactive;

    departmentCount.textContent = departments.size;
  }

  /* ========================================================
       FILTER EMPLOYEES
    ======================================================== */

  function filterEmployees(employees) {
    const search = employeeSearch.value.trim().toLowerCase();

    const department = departmentFilter.value;

    const status = statusFilter.value;

    return employees.filter((employee) => {
      const name = employee.name.toLowerCase();

      const id = String(employee.employeeId).toLowerCase();

      const employeeDepartment = String(employee.department || '');

      const matchesSearch =
        !search || name.includes(search) || id.includes(search);

      const matchesDepartment =
        department === 'all' || employeeDepartment === department;

      const employeeStatus = getStatus(employee);

      const matchesStatus = status === 'all' || employeeStatus === status;

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }

  /* ========================================================
       RENDER TABLE
    ======================================================== */

  function renderEmployees() {
    const employees = getEmployees();

    const filteredEmployees = filterEmployees(employees);

    employeesTableBody.innerHTML = '';

    if (!filteredEmployees.length) {
      employeesEmpty.classList.add('visible');

      employeeRecordCount.textContent = 'Showing 0 employees';

      return;
    }

    employeesEmpty.classList.remove('visible');

    filteredEmployees.forEach((employee) => {
      const row = document.createElement('tr');

      const initials = getInitials(employee.name);

      const status = getStatus(employee);

      let statusLabel = 'Active';

      if (status === 'inactive') {
        statusLabel = 'Inactive';
      }

      if (status === 'unregistered') {
        statusLabel = 'Not Registered';
      }

      row.innerHTML = `

                    <td>

                        <div class="employee-name-cell">

                            <div class="employee-avatar">
                                ${escapeHTML(initials)}
                            </div>

                            <div class="employee-name-details">

                                <strong>
                                    ${escapeHTML(employee.name)}
                                </strong>

                                <span>
                                    Employee
                                </span>

                            </div>

                        </div>

                    </td>


                    <td>

                        <span class="employee-id">
                            ${escapeHTML(employee.employeeId || '—')}
                        </span>

                    </td>


                    <td>
                        ${escapeHTML(employee.department || 'Unassigned')}
                    </td>


                    <td>

                        <span class="employee-position">
                            ${escapeHTML(employee.position || 'Employee')}
                        </span>

                    </td>


                    <td>

                        <span class="account-badge ${status}">
                            ${statusLabel}
                        </span>

                    </td>


                    <td>

                        <button
                            class="employee-action-button"
                            data-id="${escapeHTML(employee.employeeId)}">

                            View

                        </button>

                    </td>

                `;

      employeesTableBody.appendChild(row);
    });

    employeeRecordCount.textContent = `Showing ${filteredEmployees.length} ${
      filteredEmployees.length === 1 ? 'employee' : 'employees'
    }`;

    /* ====================================================
           VIEW BUTTONS
        ==================================================== */

    employeesTableBody
      .querySelectorAll('.employee-action-button')
      .forEach((button) => {
        button.addEventListener('click', () => {
          const employeeId = button.dataset.id;

          /*
           * Employee detail page can
           * be connected later.
           */

          sessionStorage.setItem('attendifySelectedEmployee', employeeId);

          alert(`Employee ID: ${employeeId}`);
        });
      });
  }

  /* ========================================================
       FILTER EVENTS
    ======================================================== */

  employeeSearch.addEventListener('input', renderEmployees);

  departmentFilter.addEventListener('change', renderEmployees);

  statusFilter.addEventListener('change', renderEmployees);

  /* ========================================================
       CLEAR FILTERS
    ======================================================== */

  clearEmployeeFilters.addEventListener('click', () => {
    employeeSearch.value = '';

    departmentFilter.value = 'all';

    statusFilter.value = 'all';

    renderEmployees();
  });

  /* ========================================================
       ADD EMPLOYEE
    ======================================================== */

  addEmployeeButton.addEventListener('click', () => {
    /*
     * Registration/admin employee creation
     * can be connected here later.
     */

    window.location.href = 'register.html';
  });

  /* ========================================================
       INITIALIZE
    ======================================================== */

  const employees = getEmployees();

  populateDepartments(employees);

  updateSummary(employees);

  renderEmployees();
});
