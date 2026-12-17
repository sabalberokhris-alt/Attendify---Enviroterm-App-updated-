/* ============================================================
   ATTENDIFY ADMIN — EMPLOYEES PAGE
   ------------------------------------------------------------
   FRONTEND PROTOTYPE

   DATA SOURCE
   ------------------------------------------------------------
   localStorage → attendifyAccounts

   employees.js remains the employee master/reference list.
   This page does NOT modify employees.js.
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
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const mobileMenuButton = document.getElementById('mobileMenuButton');
  const logoutButton = document.getElementById('logoutButton');

  /* Header */

  const headerAdminName = document.getElementById('headerAdminName');
  const headerAdminRole = document.getElementById('headerAdminRole');
  const adminAvatar = document.getElementById('adminAvatar');

  /* Date */

  const currentDate = document.getElementById('currentDate');

  /* Summary */

  const totalEmployees = document.getElementById('totalEmployees');
  const activeEmployees = document.getElementById('activeEmployees');
  const inactiveEmployees = document.getElementById('inactiveEmployees');
  const departmentCount = document.getElementById('departmentCount');

  /* Filters */

  const employeeSearch = document.getElementById('employeeSearch');
  const departmentFilter = document.getElementById('departmentFilter');
  const statusFilter = document.getElementById('statusFilter');
  const clearEmployeeFilters = document.getElementById('clearEmployeeFilters');

  /* Table */

  const employeesTableBody = document.getElementById('employeesTableBody');
  const employeesEmpty = document.getElementById('employeesEmpty');
  const employeeRecordCount = document.getElementById('employeeRecordCount');

  /* Add Employee Button */

  const addEmployeeButton = document.getElementById('addEmployeeButton');

  /* ============================================================
     ADD EMPLOYEE MODAL
     ------------------------------------------------------------
     These IDs match the modal HTML.
     ============================================================ */

  const addEmployeeModal = document.getElementById('addEmployeeModal');
  const addEmployeeModalBackdrop = document.getElementById(
    'addEmployeeModalBackdrop'
  );
  const closeAddEmployeeModal = document.getElementById(
    'closeAddEmployeeModal'
  );
  const cancelAddEmployee = document.getElementById('cancelAddEmployee');

  const addEmployeeForm = document.getElementById('addEmployeeForm');

  const addEmployeeMessage = document.getElementById('addEmployeeMessage');
  const saveEmployeeButton = document.getElementById('saveEmployeeButton');

  const newEmployeeId = document.getElementById('newEmployeeId');
  const newEmployeeEmail = document.getElementById('newEmployeeEmail');
  const newEmployeeFirstName = document.getElementById('newEmployeeFirstName');
  const newEmployeeLastName = document.getElementById('newEmployeeLastName');
  const newEmployeeDepartment = document.getElementById(
    'newEmployeeDepartment'
  );
  const newEmployeePosition = document.getElementById('newEmployeePosition');
  const newEmployeePassword = document.getElementById('newEmployeePassword');
  const newEmployeeConfirmPassword = document.getElementById(
    'newEmployeeConfirmPassword'
  );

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
    const parts = adminName.trim().split(/\s+/).filter(Boolean);

    let initials = 'A';

    if (parts.length >= 2) {
      initials = parts[0].charAt(0) + parts[parts.length - 1].charAt(0);
    } else if (parts.length === 1) {
      initials = parts[0].charAt(0);
    }

    adminAvatar.textContent = initials.toUpperCase();
  }

  /* ============================================================
     CURRENT DATE
     ============================================================ */

  if (currentDate) {
    currentDate.textContent = new Date().toLocaleDateString('en-US', {
      month: 'short',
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
     LOAD EMPLOYEE ACCOUNTS
     ============================================================ */

  function getEmployeeAccounts() {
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

  /* ============================================================
     EMPLOYEE HELPERS
     ============================================================ */

  function getEmployeeId(employee) {
    return (
      employee.employeeId ||
      employee.id ||
      employee.empId ||
      employee.employeeID ||
      '—'
    );
  }

  function getFirstName(employee) {
    return employee.firstName || employee.firstname || '';
  }

  function getLastName(employee) {
    return employee.lastName || employee.lastname || '';
  }

  function getEmployeeName(employee) {
    const firstName = getFirstName(employee);
    const lastName = getLastName(employee);

    const fullName = `${firstName} ${lastName}`.trim();

    if (fullName) {
      return fullName;
    }

    return (
      employee.fullName ||
      employee.name ||
      `Employee ${getEmployeeId(employee)}`
    );
  }

  function getDepartment(employee) {
    return (
      employee.department ||
      employee.departmentName ||
      employee.dept ||
      'Unassigned'
    );
  }

  function getPosition(employee) {
    return employee.position || employee.jobTitle || employee.title || '—';
  }

  /* ============================================================
     ACCOUNT STATUS
     ============================================================ */

  function getAccountStatus(employee) {
    if (
      employee.accountStatus !== undefined &&
      employee.accountStatus !== null
    ) {
      return normalizeStatus(employee.accountStatus);
    }

    if (employee.status !== undefined && employee.status !== null) {
      return normalizeStatus(employee.status);
    }

    if (employee.active !== undefined) {
      return employee.active ? 'Active' : 'Inactive';
    }

    if (employee.isActive !== undefined) {
      return employee.isActive ? 'Active' : 'Inactive';
    }

    return 'Active';
  }

  function normalizeStatus(value) {
    const normalized = String(value).trim().toLowerCase();

    if (
      normalized === 'active' ||
      normalized === 'enabled' ||
      normalized === 'true'
    ) {
      return 'Active';
    }

    if (
      normalized === 'inactive' ||
      normalized === 'disabled' ||
      normalized === 'false'
    ) {
      return 'Inactive';
    }

    return normalized.charAt(0).toUpperCase() + normalized.slice(1);
  }

  /* ============================================================
     INITIALS
     ============================================================ */

  function getInitials(name) {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);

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

  /* ============================================================
     ESCAPE HTML
     ============================================================ */

  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /* ============================================================
     SUMMARY
     ============================================================ */

  function updateSummary(employees) {
    const total = employees.length;

    const active = employees.filter(
      (employee) => getAccountStatus(employee) === 'Active'
    ).length;

    const inactive = employees.filter(
      (employee) => getAccountStatus(employee) === 'Inactive'
    ).length;

    const departments = new Set(
      employees
        .map(getDepartment)
        .filter((department) => department && department !== 'Unassigned')
    );

    if (totalEmployees) {
      totalEmployees.textContent = total;
    }

    if (activeEmployees) {
      activeEmployees.textContent = active;
    }

    if (inactiveEmployees) {
      inactiveEmployees.textContent = inactive;
    }

    if (departmentCount) {
      departmentCount.textContent = departments.size;
    }
  }

  /* ============================================================
     DEPARTMENT FILTER
     ============================================================ */

  function populateDepartmentFilter(employees) {
    if (!departmentFilter) {
      return;
    }

    const currentValue = departmentFilter.value;

    const departments = [
      ...new Set(
        employees
          .map(getDepartment)
          .filter((department) => department && department !== 'Unassigned')
      ),
    ].sort((a, b) => String(a).localeCompare(String(b)));

    departmentFilter.innerHTML = '<option value="all">All Departments</option>';

    departments.forEach((department) => {
      const option = document.createElement('option');

      option.value = department;
      option.textContent = department;

      departmentFilter.appendChild(option);
    });

    if (departments.includes(currentValue)) {
      departmentFilter.value = currentValue;
    } else {
      departmentFilter.value = 'all';
    }
  }

  /* ============================================================
     FILTER EMPLOYEES
     ============================================================ */

  function filterEmployees(employees) {
    const search = employeeSearch
      ? employeeSearch.value.trim().toLowerCase()
      : '';

    const selectedDepartment = departmentFilter
      ? departmentFilter.value
      : 'all';

    const selectedStatus = statusFilter ? statusFilter.value : 'all';

    return employees.filter((employee) => {
      const name = getEmployeeName(employee).toLowerCase();

      const employeeId = String(getEmployeeId(employee)).toLowerCase();

      const department = String(getDepartment(employee)).toLowerCase();

      const position = String(getPosition(employee)).toLowerCase();

      const matchesSearch =
        !search ||
        name.includes(search) ||
        employeeId.includes(search) ||
        department.includes(search) ||
        position.includes(search);

      const matchesDepartment =
        selectedDepartment === 'all' ||
        getDepartment(employee) === selectedDepartment;

      const matchesStatus =
        selectedStatus === 'all' ||
        getAccountStatus(employee).toLowerCase() ===
          selectedStatus.toLowerCase();

      return matchesSearch && matchesDepartment && matchesStatus;
    });
  }

  /* ============================================================
     RENDER EMPLOYEES
     ============================================================ */

  function renderEmployees() {
    employeeAccounts = getEmployeeAccounts();

    updateSummary(employeeAccounts);

    populateDepartmentFilter(employeeAccounts);

    const filteredEmployees = filterEmployees(employeeAccounts);

    if (employeesTableBody) {
      employeesTableBody.innerHTML = '';
    }

    /* EMPTY STATE */

    if (!filteredEmployees.length) {
      if (employeesEmpty) {
        employeesEmpty.classList.add('visible');
      }

      if (employeeRecordCount) {
        employeeRecordCount.textContent = 'Showing 0 employees';
      }

      return;
    }

    if (employeesEmpty) {
      employeesEmpty.classList.remove('visible');
    }

    /* TABLE ROWS */

    filteredEmployees.forEach((employee) => {
      const employeeId = getEmployeeId(employee);

      const employeeName = getEmployeeName(employee);

      const department = getDepartment(employee);

      const position = getPosition(employee);

      const accountStatus = getAccountStatus(employee);

      const initials = getInitials(employeeName);

      const row = document.createElement('tr');

      const statusClass = accountStatus.toLowerCase().replace(/\s+/g, '-');

      row.innerHTML = `

        <td>

          <div class="employee-cell">

            <div class="employee-avatar">
              ${escapeHTML(initials)}
            </div>

            <div class="employee-details">

              <strong>
                ${escapeHTML(employeeName)}
              </strong>

              <span>
                ${escapeHTML(employee.email || employee.emailAddress || '')}
              </span>

            </div>

          </div>

        </td>


        <td>
          ${escapeHTML(String(employeeId))}
        </td>


        <td>
          ${escapeHTML(department)}
        </td>


        <td>
          ${escapeHTML(position)}
        </td>


        <td>

          <span
            class="account-badge ${escapeHTML(statusClass)}"
          >
            ${escapeHTML(accountStatus)}
          </span>

        </td>


        <td>

          <button
            type="button"
            class="employee-action-button"
            data-employee-id="${escapeHTML(String(employeeId))}"
          >
            View
          </button>

        </td>

      `;

      if (employeesTableBody) {
        employeesTableBody.appendChild(row);
      }
    });

    /* FOOTER COUNT */

    if (employeeRecordCount) {
      employeeRecordCount.textContent = `Showing ${filteredEmployees.length} ${
        filteredEmployees.length === 1 ? 'employee' : 'employees'
      }`;
    }
  }

  /* ============================================================
     ADD EMPLOYEE MODAL
     ============================================================ */

  function showAddEmployeeMessage(message, type = 'error') {
    if (!addEmployeeMessage) {
      alert(message);
      return;
    }

    addEmployeeMessage.textContent = message;

    addEmployeeMessage.className = `add-employee-message ${type}`;

    addEmployeeMessage.style.display = 'block';
  }

  function clearAddEmployeeMessage() {
    if (!addEmployeeMessage) {
      return;
    }

    addEmployeeMessage.textContent = '';

    addEmployeeMessage.className = 'add-employee-message';

    addEmployeeMessage.style.display = 'none';
  }

  function openAddEmployeeModal() {
    if (!addEmployeeModal) {
      console.error(
        'Add Employee modal was not found. ' +
          'Check that #addEmployeeModal exists in admin-employees.html.'
      );

      return;
    }

    clearAddEmployeeMessage();

    if (addEmployeeForm) {
      addEmployeeForm.reset();
    }

    addEmployeeModal.classList.add('open');

    document.body.classList.add('modal-open');

    setTimeout(() => {
      if (newEmployeeId) {
        newEmployeeId.focus();
      }
    }, 100);
  }

  function closeAddEmployeeModalHandler() {
    if (!addEmployeeModal) {
      return;
    }

    addEmployeeModal.classList.remove('open');

    document.body.classList.remove('modal-open');

    clearAddEmployeeMessage();

    if (addEmployeeForm) {
      addEmployeeForm.reset();
    }
  }

  /* ============================================================
     OPEN MODAL
     ============================================================ */

  if (addEmployeeButton) {
    addEmployeeButton.addEventListener('click', openAddEmployeeModal);
  } else {
    console.error('Add Employee button was not found.');
  }

  /* ============================================================
     CLOSE MODAL
     ============================================================ */

  if (closeAddEmployeeModal) {
    closeAddEmployeeModal.addEventListener(
      'click',
      closeAddEmployeeModalHandler
    );
  }

  if (cancelAddEmployee) {
    cancelAddEmployee.addEventListener('click', closeAddEmployeeModalHandler);
  }

  if (addEmployeeModalBackdrop) {
    addEmployeeModalBackdrop.addEventListener(
      'click',
      closeAddEmployeeModalHandler
    );
  }

  /* ============================================================
     CLOSE WITH ESCAPE
     ============================================================ */

  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      addEmployeeModal &&
      addEmployeeModal.classList.contains('open')
    ) {
      closeAddEmployeeModalHandler();
    }
  });

  /* ============================================================
     ADD EMPLOYEE FORM
     ============================================================ */

  if (addEmployeeForm) {
    addEmployeeForm.addEventListener('submit', (event) => {
      event.preventDefault();

      clearAddEmployeeMessage();

      /* --------------------------------------------
           GET VALUES
           -------------------------------------------- */

      const employeeId = newEmployeeId ? newEmployeeId.value.trim() : '';

      const email = newEmployeeEmail ? newEmployeeEmail.value.trim() : '';

      const firstName = newEmployeeFirstName
        ? newEmployeeFirstName.value.trim()
        : '';

      const lastName = newEmployeeLastName
        ? newEmployeeLastName.value.trim()
        : '';

      const department = newEmployeeDepartment
        ? newEmployeeDepartment.value.trim()
        : '';

      const position = newEmployeePosition
        ? newEmployeePosition.value.trim()
        : '';

      const password = newEmployeePassword ? newEmployeePassword.value : '';

      const confirmPassword = newEmployeeConfirmPassword
        ? newEmployeeConfirmPassword.value
        : '';

      /* --------------------------------------------
           REQUIRED FIELDS
           -------------------------------------------- */

      if (
        !employeeId ||
        !email ||
        !firstName ||
        !lastName ||
        !department ||
        !position ||
        !password ||
        !confirmPassword
      ) {
        showAddEmployeeMessage('Please complete all required fields.');

        return;
      }

      /* --------------------------------------------
           EMAIL
           -------------------------------------------- */

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(email)) {
        showAddEmployeeMessage('Please enter a valid email address.');

        if (newEmployeeEmail) {
          newEmployeeEmail.focus();
        }

        return;
      }

      /* --------------------------------------------
           PASSWORD LENGTH
           -------------------------------------------- */

      if (password.length < 6) {
        showAddEmployeeMessage('Password must be at least 6 characters long.');

        if (newEmployeePassword) {
          newEmployeePassword.focus();
        }

        return;
      }

      /* --------------------------------------------
           PASSWORD MATCH
           -------------------------------------------- */

      if (password !== confirmPassword) {
        showAddEmployeeMessage('Passwords do not match.');

        if (newEmployeeConfirmPassword) {
          newEmployeeConfirmPassword.focus();
        }

        return;
      }

      /* --------------------------------------------
           LOAD ACCOUNTS
           -------------------------------------------- */

      const accounts = getEmployeeAccounts();

      /* --------------------------------------------
           DUPLICATE ID
           -------------------------------------------- */

      const duplicateId = accounts.some((employee) => {
        return (
          String(getEmployeeId(employee)).trim().toLowerCase() ===
          employeeId.toLowerCase()
        );
      });

      if (duplicateId) {
        showAddEmployeeMessage(
          'An employee with this Employee ID already exists.'
        );

        if (newEmployeeId) {
          newEmployeeId.focus();
        }

        return;
      }

      /* --------------------------------------------
           DUPLICATE EMAIL
           -------------------------------------------- */

      const duplicateEmail = accounts.some((employee) => {
        return (
          String(employee.email || employee.emailAddress || '')
            .trim()
            .toLowerCase() === email.toLowerCase()
        );
      });

      if (duplicateEmail) {
        showAddEmployeeMessage(
          'An employee account with this email already exists.'
        );

        if (newEmployeeEmail) {
          newEmployeeEmail.focus();
        }

        return;
      }

      /* --------------------------------------------
           CREATE EMPLOYEE
           -------------------------------------------- */

      const newEmployee = {
        employeeId: employeeId,

        firstName: firstName,

        lastName: lastName,

        fullName: `${firstName} ${lastName}`.trim(),

        email: email,

        department: department,

        position: position,

        password: password,

        accountStatus: 'Active',

        status: 'Active',

        active: true,

        isActive: true,

        createdAt: new Date().toISOString(),

        createdBy:
          admin.name || admin.fullName || admin.username || 'Administrator',
      };

      /* --------------------------------------------
           SAVE
           -------------------------------------------- */

      try {
        accounts.push(newEmployee);

        localStorage.setItem('attendifyAccounts', JSON.stringify(accounts));
      } catch (error) {
        console.error('Unable to save employee:', error);

        showAddEmployeeMessage(
          'Unable to save the employee. Please try again.'
        );

        return;
      }

      /* --------------------------------------------
           SUCCESS
           -------------------------------------------- */

      showAddEmployeeMessage('Employee added successfully.', 'success');

      /* --------------------------------------------
           REFRESH TABLE
           -------------------------------------------- */

      renderEmployees();

      /* --------------------------------------------
           CLOSE AFTER SHORT DELAY
           -------------------------------------------- */

      setTimeout(() => {
        closeAddEmployeeModalHandler();
      }, 700);
    });
  } else {
    console.error('Add Employee form was not found.');
  }

  /* ============================================================
     EMPLOYEE VIEW ACTION
     ============================================================ */

  if (employeesTableBody) {
    employeesTableBody.addEventListener('click', (event) => {
      const button = event.target.closest('.employee-action-button');

      if (!button) {
        return;
      }

      const employeeId = button.dataset.employeeId;

      if (!employeeId) {
        return;
      }

      const employee = employeeAccounts.find(
        (item) =>
          String(getEmployeeId(item)).toLowerCase() ===
          String(employeeId).toLowerCase()
      );

      if (!employee) {
        return;
      }

      alert(
        `Employee: ${getEmployeeName(employee)}\n` +
          `Employee ID: ${getEmployeeId(employee)}\n` +
          `Department: ${getDepartment(employee)}\n` +
          `Position: ${getPosition(employee)}\n` +
          `Account: ${getAccountStatus(employee)}`
      );
    });
  }

  /* ============================================================
     SEARCH
     ============================================================ */

  if (employeeSearch) {
    employeeSearch.addEventListener('input', renderEmployees);
  }

  /* ============================================================
     DEPARTMENT FILTER
     ============================================================ */

  if (departmentFilter) {
    departmentFilter.addEventListener('change', renderEmployees);
  }

  /* ============================================================
     STATUS FILTER
     ============================================================ */

  if (statusFilter) {
    statusFilter.addEventListener('change', renderEmployees);
  }

  /* ============================================================
     CLEAR FILTERS
     ============================================================ */

  if (clearEmployeeFilters) {
    clearEmployeeFilters.addEventListener('click', () => {
      if (employeeSearch) {
        employeeSearch.value = '';
      }

      if (departmentFilter) {
        departmentFilter.value = 'all';
      }

      if (statusFilter) {
        statusFilter.value = 'all';
      }

      renderEmployees();
    });
  }

  /* ============================================================
     NAVIGATION PLACEHOLDERS
     ============================================================ */

  document.querySelectorAll('.sidebar-nav a[href="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
    });
  });

  /* ============================================================
     STORAGE EVENT
     ------------------------------------------------------------
     Keeps the employee directory synchronized if another
     page changes attendifyAccounts.
     ============================================================ */

  window.addEventListener('storage', (event) => {
    if (event.key === 'attendifyAccounts') {
      renderEmployees();
    }
  });

  /* ============================================================
     INITIALIZE
     ============================================================ */

  let employeeAccounts = getEmployeeAccounts();

  updateSummary(employeeAccounts);

  populateDepartmentFilter(employeeAccounts);

  renderEmployees();
});
