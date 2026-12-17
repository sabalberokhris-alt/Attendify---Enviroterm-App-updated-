/* ============================================================
   ADMIN LOGIN + LOGIN MODE SWITCHING
   admin-login.js
============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  /* ==========================================================
     ELEMENTS
  ========================================================== */

  const loginCard = document.getElementById('loginCard');

  const employeeModeButton = document.getElementById('employeeModeButton');

  const adminModeButton = document.getElementById('adminModeButton');

  const employeeLoginPanel = document.getElementById('employeeLoginPanel');

  const adminLoginPanel = document.getElementById('adminLoginPanel');

  const brandSubtitle = document.getElementById('brandSubtitle');

  const footerDescription = document.getElementById('footerDescription');

  /* ==========================================================
     ADMIN FORM
  ========================================================== */

  const adminLoginForm = document.getElementById('adminLoginForm');

  const adminUsernameInput = document.getElementById('adminUsername');

  const adminPasswordInput = document.getElementById('adminPassword');

  const adminPasswordToggle = document.getElementById('adminPasswordToggle');

  const adminLoginButton = document.getElementById('adminLoginButton');

  const adminFormMessage = document.getElementById('adminFormMessage');

  const adminForgotPassword = document.getElementById('adminForgotPassword');

  /* ==========================================================
     SAFETY CHECK
  ========================================================== */

  if (!loginCard) {
    console.error('Login card was not found.');
    return;
  }

  /* ==========================================================
     INITIALIZE DEMO ADMIN
  ========================================================== */

  initializeDemoAdmin();

  /* ==========================================================
     EMPLOYEE LOGIN MODE
  ========================================================== */

  if (employeeModeButton) {
    employeeModeButton.addEventListener('click', () => {
      switchToEmployee();
    });
  }

  /* ==========================================================
     ADMIN LOGIN MODE
  ========================================================== */

  if (adminModeButton) {
    adminModeButton.addEventListener('click', () => {
      switchToAdmin();
    });
  }

  /* ==========================================================
     PASSWORD TOGGLE
  ========================================================== */

  if (adminPasswordToggle && adminPasswordInput) {
    adminPasswordToggle.addEventListener('click', () => {
      const isPassword = adminPasswordInput.type === 'password';

      adminPasswordInput.type = isPassword ? 'text' : 'password';

      adminPasswordToggle.textContent = isPassword ? 'Hide' : 'Show';

      adminPasswordToggle.setAttribute(
        'aria-label',
        isPassword ? 'Hide password' : 'Show password'
      );
    });
  }

  /* ==========================================================
     ADMIN LOGIN SUBMIT
  ========================================================== */

  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      clearAdminMessage();

      /* ------------------------------------------------------
           GET VALUES
        ------------------------------------------------------ */

      const username = adminUsernameInput.value.trim();

      const password = adminPasswordInput.value;

      /* ------------------------------------------------------
           VALIDATION
        ------------------------------------------------------ */

      if (!username) {
        showAdminMessage('Please enter your admin username.');

        adminUsernameInput.focus();

        return;
      }

      if (!password) {
        showAdminMessage('Please enter your password.');

        adminPasswordInput.focus();

        return;
      }

      /* ------------------------------------------------------
           GET ADMIN ACCOUNTS
        ------------------------------------------------------ */

      const admins = getAdminAccounts();

      if (admins.length === 0) {
        showAdminMessage('No administrator account was found.');

        return;
      }

      /* ------------------------------------------------------
           FIND ACCOUNT
        ------------------------------------------------------ */

      const account = admins.find((admin) => {
        return (
          String(admin.username).trim().toLowerCase() === username.toLowerCase()
        );
      });

      if (!account) {
        showAdminMessage('Invalid administrator username or password.');

        return;
      }

      /* ------------------------------------------------------
           VERIFY PASSWORD
        ------------------------------------------------------ */

      try {
        const passwordHash = await hashPassword(password);

        if (passwordHash !== account.passwordHash) {
          showAdminMessage('Invalid administrator username or password.');

          return;
        }
      } catch (error) {
        console.error('Admin password verification failed:', error);

        showAdminMessage('Unable to verify your password. Please try again.');

        return;
      }

      /* ------------------------------------------------------
           LOADING
        ------------------------------------------------------ */

      setAdminLoading(true);

      /* ------------------------------------------------------
           ADMIN SESSION
        ------------------------------------------------------ */

      const currentAdmin = {
        username: account.username,

        firstName: account.firstName || 'System',

        lastName: account.lastName || 'Administrator',

        role: account.role || 'Administrator',
      };

      sessionStorage.setItem('attendifyAdmin', JSON.stringify(currentAdmin));

      /* ------------------------------------------------------
           SUCCESS
        ------------------------------------------------------ */

      showAdminMessage('Login successful. Redirecting...', 'success');

      /* ------------------------------------------------------
           REDIRECT
        ------------------------------------------------------ */

      setTimeout(() => {
        window.location.href = 'admin.html';
      }, 500);
    });
  }

  /* ==========================================================
     FORGOT PASSWORD
  ========================================================== */

  if (adminForgotPassword) {
    adminForgotPassword.addEventListener('click', (event) => {
      event.preventDefault();

      showAdminMessage(
        'Password recovery will be added when the backend is connected.'
      );
    });
  }

  /* ==========================================================
     SWITCH TO EMPLOYEE
  ========================================================== */

  function switchToEmployee() {
    loginCard.classList.remove('admin-mode');

    employeeModeButton.classList.add('active');
    adminModeButton.classList.remove('active');

    employeeModeButton.setAttribute('aria-selected', 'true');

    adminModeButton.setAttribute('aria-selected', 'false');

    employeeLoginPanel.setAttribute('aria-hidden', 'false');

    adminLoginPanel.setAttribute('aria-hidden', 'true');

    brandSubtitle.textContent = 'Employee Attendance System';

    footerDescription.textContent = 'Secure employee attendance portal';

    clearAdminMessage();

    setTimeout(() => {
      const employeeId = document.getElementById('employeeId');

      if (employeeId) {
        employeeId.focus();
      }
    }, 200);
  }

  /* ==========================================================
     SWITCH TO ADMIN
  ========================================================== */

  function switchToAdmin() {
    loginCard.classList.add('admin-mode');

    adminModeButton.classList.add('active');
    employeeModeButton.classList.remove('active');

    adminModeButton.setAttribute('aria-selected', 'true');

    employeeModeButton.setAttribute('aria-selected', 'false');

    employeeLoginPanel.setAttribute('aria-hidden', 'true');

    adminLoginPanel.setAttribute('aria-hidden', 'false');

    brandSubtitle.textContent = 'Administrator Portal';

    footerDescription.textContent = 'Secure administrator portal';

    clearAdminMessage();

    setTimeout(() => {
      if (adminUsernameInput) {
        adminUsernameInput.focus();
      }
    }, 200);
  }

  /* ==========================================================
     GET ADMIN ACCOUNTS
  ========================================================== */

  function getAdminAccounts() {
    const storedAdmins = localStorage.getItem('attendifyAdmins');

    if (!storedAdmins) {
      return [];
    }

    try {
      const parsed = JSON.parse(storedAdmins);

      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Unable to read administrator accounts:', error);

      return [];
    }
  }

  /* ==========================================================
     CREATE DEMO ADMIN
  ========================================================== */

  async function initializeDemoAdmin() {
    const existingAdmins = localStorage.getItem('attendifyAdmins');

    if (existingAdmins) {
      return;
    }

    try {
      const demoPasswordHash = await hashPassword('admin123');

      const demoAdmin = [
        {
          username: 'admin',

          passwordHash: demoPasswordHash,

          firstName: 'System',

          lastName: 'Administrator',

          role: 'Administrator',
        },
      ];

      localStorage.setItem('attendifyAdmins', JSON.stringify(demoAdmin));

      console.log('Demo administrator account initialized.');
    } catch (error) {
      console.error('Unable to initialize demo administrator:', error);
    }
  }

  /* ==========================================================
     PASSWORD HASH
  ========================================================== */

  async function hashPassword(password) {
    const encoder = new TextEncoder();

    const data = encoder.encode(password);

    const hashBuffer = await crypto.subtle.digest('SHA-256', data);

    const hashArray = Array.from(new Uint8Array(hashBuffer));

    return hashArray.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  /* ==========================================================
     ADMIN MESSAGE
  ========================================================== */

  function showAdminMessage(message, type = 'error') {
    if (!adminFormMessage) {
      return;
    }

    adminFormMessage.textContent = message;

    if (type === 'success') {
      adminFormMessage.style.color = '#247a4a';

      adminFormMessage.style.background = '#effaf3';
    } else {
      adminFormMessage.style.color = '';

      adminFormMessage.style.background = '';
    }

    adminFormMessage.classList.add('show');
  }

  /* ==========================================================
     CLEAR ADMIN MESSAGE
  ========================================================== */

  function clearAdminMessage() {
    if (!adminFormMessage) {
      return;
    }

    adminFormMessage.textContent = '';

    adminFormMessage.style.color = '';

    adminFormMessage.style.background = '';

    adminFormMessage.classList.remove('show');
  }

  /* ==========================================================
     ADMIN LOADING
  ========================================================== */

  function setAdminLoading(isLoading) {
    if (!adminLoginButton) {
      return;
    }

    adminLoginButton.disabled = isLoading;

    adminLoginButton.classList.toggle('loading', isLoading);
  }
});
