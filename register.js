/* =========================================================
   ENVIROTERM CORP
   EMPLOYEE REGISTRATION
========================================================= */

const registerForm = document.getElementById('registerForm');

const employeeIdInput = document.getElementById('employeeId');

const firstNameInput = document.getElementById('firstName');

const lastNameInput = document.getElementById('lastName');

const passwordInput = document.getElementById('password');

const confirmPasswordInput = document.getElementById('confirmPassword');

const passwordToggle = document.getElementById('passwordToggle');

const formMessage = document.getElementById('formMessage');

const registerButton = document.getElementById('registerButton');

/* =========================================================
   PASSWORD VISIBILITY
========================================================= */

passwordToggle.addEventListener('click', () => {
  const isPassword = passwordInput.type === 'password';

  passwordInput.type = isPassword ? 'text' : 'password';

  confirmPasswordInput.type = isPassword ? 'text' : 'password';

  passwordToggle.textContent = isPassword ? 'Hide' : 'Show';
});

/* =========================================================
   REGISTRATION
========================================================= */

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  clearMessage();

  const employeeId = employeeIdInput.value.trim();

  const firstName = firstNameInput.value.trim();

  const lastName = lastNameInput.value.trim();

  const password = passwordInput.value;

  const confirmPassword = confirmPasswordInput.value;

  /* -----------------------------------------
           BASIC VALIDATION
        ----------------------------------------- */

  if (!employeeId || !firstName || !lastName || !password || !confirmPassword) {
    showMessage('Please complete all required fields.');

    return;
  }

  if (password.length < 6) {
    showMessage('Password must contain at least 6 characters.');

    return;
  }

  if (password !== confirmPassword) {
    showMessage('Passwords do not match.');

    return;
  }

  /* -----------------------------------------
           FIND EMPLOYEE IN OFFICIAL RECORDS
        ----------------------------------------- */

  const employee = employeeRecords.find(
    (record) => record.employeeId.toLowerCase() === employeeId.toLowerCase()
  );

  if (!employee) {
    showMessage('Employee ID was not found in the official employee records.');

    return;
  }

  /* -----------------------------------------
           VERIFY NAME
  ----------------------------------------- */

  const namesMatch =
    normalizeName(employee.firstName) === normalizeName(firstName) &&
    normalizeName(employee.lastName) === normalizeName(lastName);

  if (!namesMatch) {
    showMessage('The name provided does not match the employee record.');

    return;
  }

  /* -----------------------------------------
           CHECK IF ALREADY REGISTERED
  ----------------------------------------- */

  const registeredAccounts = getRegisteredAccounts();

  const alreadyRegistered = registeredAccounts.some(
    (account) => account.employeeId === employee.employeeId
  );

  if (alreadyRegistered) {
    showMessage('An account for this employee ID already exists.');

    return;
  }

  /* -----------------------------------------
           CREATE ACCOUNT
        ----------------------------------------- */

  setLoading(true);

  /*
   * For this frontend-only prototype,
   * we'll use Web Crypto to hash the password
   * before storing it.
   *
   * This is NOT a replacement for proper
   * backend authentication.
   */

  const passwordHash = await hashPassword(password);

  registeredAccounts.push({
    employeeId: employee.employeeId,

    firstName: employee.firstName,

    lastName: employee.lastName,

    department: employee.department,

    position: employee.position,

    passwordHash: passwordHash,

    createdAt: new Date().toISOString(),
  });

  saveRegisteredAccounts(registeredAccounts);

  setLoading(false);

  showMessage(
    'Account created successfully. Redirecting to login...',
    'success'
  );

  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1200);
});

/* =========================================================
   NAME NORMALIZATION
========================================================= */

function normalizeName(name) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/* =========================================================
   LOCAL ACCOUNT STORAGE
========================================================= */

function getRegisteredAccounts() {
  const accounts = localStorage.getItem('attendifyAccounts');

  if (!accounts) {
    return [];
  }

  try {
    return JSON.parse(accounts);
  } catch {
    return [];
  }
}

function saveRegisteredAccounts(accounts) {
  localStorage.setItem('attendifyAccounts', JSON.stringify(accounts));
}

/* =========================================================
   PASSWORD HASH
========================================================= */

async function hashPassword(password) {
  const encoder = new TextEncoder();

  const data = encoder.encode(password);

  const hashBuffer = await crypto.subtle.digest('SHA-256', data);

  const hashArray = Array.from(new Uint8Array(hashBuffer));

  return hashArray.map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

/* =========================================================
   UI HELPERS
========================================================= */

function showMessage(message, type = 'error') {
  formMessage.textContent = message;

  if (type === 'success') {
    formMessage.style.color = '#247a4a';

    formMessage.style.background = '#effaf3';
  } else {
    formMessage.style.color = '';

    formMessage.style.background = '';
  }
}

function clearMessage() {
  formMessage.textContent = '';

  formMessage.style.color = '';

  formMessage.style.background = '';
}

function setLoading(isLoading) {
  registerButton.disabled = isLoading;

  registerButton.classList.toggle('loading', isLoading);
}
