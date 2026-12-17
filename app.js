/* =========================================================
   EMPLOYEE ATTENDANCE SYSTEM
   FRONTEND LOGIN
========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  /* =======================================================
     ELEMENTS
  ======================================================= */

  const loginForm = document.getElementById('loginForm');
  const employeeIdInput = document.getElementById('employeeId');
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.getElementById('passwordToggle');
  const loginButton = document.getElementById('loginButton');
  const formMessage = document.getElementById('formMessage');
  const forgotPassword = document.getElementById('forgotPassword');

  /* =======================================================
     SAFETY CHECK
  ======================================================= */

  if (!loginForm) {
    console.error('Login form was not found.');
    return;
  }

  /* =======================================================
     PASSWORD VISIBILITY
  ======================================================= */

  if (passwordToggle) {
    passwordToggle.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';

      passwordInput.type = isPassword ? 'text' : 'password';

      passwordToggle.textContent = isPassword ? 'Hide' : 'Show';

      passwordToggle.setAttribute(
        'aria-label',
        isPassword ? 'Hide password' : 'Show password'
      );
    });
  }

  /* =======================================================
     LOGIN
  ======================================================= */

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    clearMessage();

    const employeeId = employeeIdInput.value.trim();

    const password = passwordInput.value;

    /* -------------------------------------------------------
       VALIDATION
    ------------------------------------------------------- */

    if (!employeeId) {
      showMessage('Please enter your employee ID.');

      employeeIdInput.focus();

      return;
    }

    if (!password) {
      showMessage('Please enter your password.');

      passwordInput.focus();

      return;
    }

    /* -------------------------------------------------------
       GET REGISTERED ACCOUNTS
    ------------------------------------------------------- */

    const accounts = getRegisteredAccounts();

    if (accounts.length === 0) {
      showMessage(
        'No registered account was found. Please create an account first.'
      );

      return;
    }

    /* -------------------------------------------------------
       FIND ACCOUNT
    ------------------------------------------------------- */

    const account = accounts.find((user) => {
      return (
        String(user.employeeId).trim().toLowerCase() ===
        employeeId.toLowerCase()
      );
    });

    if (!account) {
      showMessage('Invalid employee ID or password.');

      return;
    }

    /* -------------------------------------------------------
       CHECK PASSWORD
    ------------------------------------------------------- */

    try {
      const passwordHash = await hashPassword(password);

      if (passwordHash !== account.passwordHash) {
        showMessage('Invalid employee ID or password.');

        return;
      }
    } catch (error) {
      console.error('Password verification failed:', error);

      showMessage('Unable to verify your password. Please try again.');

      return;
    }

    /* =======================================================
       LOGIN SUCCESS
    ======================================================= */

    setLoading(true);

    /* -------------------------------------------------------
       CREATE LOGIN SESSION
    ------------------------------------------------------- */

    const currentUser = {
      employeeId: account.employeeId,

      firstName: account.firstName,

      lastName: account.lastName,

      department: account.department || '',

      position: account.position || '',
    };

    sessionStorage.setItem('attendifyCurrentUser', JSON.stringify(currentUser));

    /* -------------------------------------------------------
       SUCCESS MESSAGE
    ------------------------------------------------------- */

    showMessage('Login successful. Redirecting...', 'success');

    /* -------------------------------------------------------
       REDIRECT TO DASHBOARD
    ------------------------------------------------------- */

    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 500);
  });

  /* =======================================================
     FORGOT PASSWORD
  ======================================================= */

  if (forgotPassword) {
    forgotPassword.addEventListener('click', (event) => {
      event.preventDefault();

      showMessage(
        'Password recovery will be added when the backend is connected.'
      );
    });
  }

  /* =======================================================
     STORAGE
  ======================================================= */

  function getRegisteredAccounts() {
    const accounts = localStorage.getItem('attendifyAccounts');

    if (!accounts) {
      return [];
    }

    try {
      const parsed = JSON.parse(accounts);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to read registered accounts:', error);

      return [];
    }
  }

  /* =======================================================
     PASSWORD HASH
  ======================================================= */

  async function hashPassword(password) {
    const encoder = new TextEncoder();

    const data = encoder.encode(password);

    const hashBuffer = await crypto.subtle.digest('SHA-256', data);

    const hashArray = Array.from(new Uint8Array(hashBuffer));

    return hashArray.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  /* =======================================================
     MESSAGE
  ======================================================= */

  function showMessage(message, type = 'error') {
    if (!formMessage) {
      return;
    }

    formMessage.textContent = message;

    if (type === 'success') {
      formMessage.style.color = '#247a4a';

      formMessage.style.background = '#effaf3';
    } else {
      formMessage.style.color = '';

      formMessage.style.background = '';
    }

    formMessage.classList.add('show');
  }

  function clearMessage() {
    if (!formMessage) {
      return;
    }

    formMessage.textContent = '';

    formMessage.style.color = '';

    formMessage.style.background = '';

    formMessage.classList.remove('show');
  }

  /* =======================================================
     LOADING
  ======================================================= */

  function setLoading(isLoading) {
    if (!loginButton) {
      return;
    }

    loginButton.disabled = isLoading;

    loginButton.classList.toggle('loading', isLoading);
  }
});
