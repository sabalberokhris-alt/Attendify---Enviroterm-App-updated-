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
       DATE / TIME
    ========================================================= */

  const verificationDate = document.getElementById('verificationDate');

  const currentTime = document.getElementById('currentTime');

  const currentDateTime = document.getElementById('currentDateTime');

  const summaryTime = document.getElementById('summaryTime');

  function updateDateTime() {
    const now = new Date();

    if (verificationDate) {
      verificationDate.textContent = now.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }

    if (currentTime) {
      currentTime.textContent = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
      });
    }

    if (currentDateTime) {
      currentDateTime.textContent = now.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }

  updateDateTime();

  setInterval(updateDateTime, 1000);

  /* =========================================================
       VERIFICATION STATE
    ========================================================= */

  let cameraStream = null;

  let selfieCaptured = false;

  let locationVerified = false;

  let capturedSelfie = null;

  let capturedLocation = null;

  /* =========================================================
       ELEMENTS
    ========================================================= */

  const cameraPreview = document.getElementById('cameraPreview');

  const selfieCanvas = document.getElementById('selfieCanvas');

  const cameraPlaceholder = document.getElementById('cameraPlaceholder');

  const cameraOverlay = document.getElementById('cameraOverlay');

  const startCameraButton = document.getElementById('startCameraButton');

  const captureButton = document.getElementById('captureButton');

  const retakeButton = document.getElementById('retakeButton');

  const cameraMessage = document.getElementById('cameraMessage');

  const locationButton = document.getElementById('locationButton');

  const locationStatus = document.getElementById('locationStatus');

  const locationDetails = document.getElementById('locationDetails');

  const locationIcon = document.getElementById('locationIcon');

  const summaryPhoto = document.getElementById('summaryPhoto');

  const summaryLocation = document.getElementById('summaryLocation');

  const summaryStatus = document.getElementById('summaryStatus');

  const submitAttendanceButton = document.getElementById(
    'submitAttendanceButton'
  );

  /* =========================================================
       PROGRESS ELEMENTS
    ========================================================= */

  const photoProgress = document.getElementById('photoProgress');

  const locationProgress = document.getElementById('locationProgress');

  const submitProgress = document.getElementById('submitProgress');

  /* =========================================================
       CAMERA
    ========================================================= */

  if (startCameraButton) {
    startCameraButton.addEventListener('click', async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showCameraMessage('Camera access is not supported by this browser.');

        return;
      }

      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: {
              ideal: 1280,
            },
            height: {
              ideal: 720,
            },
          },
          audio: false,
        });

        cameraPreview.srcObject = cameraStream;

        cameraPlaceholder.style.display = 'none';

        cameraOverlay.style.display = 'block';

        captureButton.disabled = false;

        startCameraButton.textContent = 'Camera Ready';

        startCameraButton.disabled = true;

        showCameraMessage(
          'Position your face inside the frame, then take your selfie.'
        );
      } catch (error) {
        console.error('Camera access failed:', error);

        showCameraMessage(getCameraErrorMessage(error));
      }
    });
  }

  /* =========================================================
       CAPTURE SELFIE
    ========================================================= */

  if (captureButton) {
    captureButton.addEventListener('click', () => {
      if (!cameraStream || !cameraPreview.videoWidth) {
        return;
      }

      const width = cameraPreview.videoWidth;

      const height = cameraPreview.videoHeight;

      selfieCanvas.width = width;

      selfieCanvas.height = height;

      const context = selfieCanvas.getContext('2d');

      /*
       * Mirror the captured image so
       * the saved selfie matches the
       * camera preview.
       */

      context.translate(width, 0);

      context.scale(-1, 1);

      context.drawImage(cameraPreview, 0, 0, width, height);

      capturedSelfie = selfieCanvas.toDataURL('image/jpeg', 0.85);

      selfieCaptured = true;

      /*
       * Show captured selfie.
       */

      cameraPreview.style.display = 'none';

      cameraOverlay.style.display = 'none';

      selfieCanvas.style.display = 'block';

      selfieCanvas.style.width = '100%';

      selfieCanvas.style.height = '100%';

      selfieCanvas.style.objectFit = 'cover';

      captureButton.style.display = 'none';

      retakeButton.style.display = 'inline-flex';

      stopCamera();

      if (summaryPhoto) {
        summaryPhoto.textContent = 'Completed';
      }

      if (photoProgress) {
        photoProgress.classList.add('completed');
      }

      showCameraMessage('Selfie captured successfully.');

      updateSubmissionState();
    });
  }

  /* =========================================================
       RETAKE SELFIE
    ========================================================= */

  if (retakeButton) {
    retakeButton.addEventListener('click', async () => {
      selfieCaptured = false;

      capturedSelfie = null;

      cameraPreview.style.display = 'block';

      selfieCanvas.style.display = 'none';

      retakeButton.style.display = 'none';

      captureButton.style.display = 'inline-flex';

      captureButton.disabled = true;

      if (photoProgress) {
        photoProgress.classList.remove('completed');
      }

      if (summaryPhoto) {
        summaryPhoto.textContent = 'Not completed';
      }

      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
          },
          audio: false,
        });

        cameraPreview.srcObject = cameraStream;

        cameraPlaceholder.style.display = 'none';

        cameraOverlay.style.display = 'block';

        captureButton.disabled = false;

        showCameraMessage(
          "Camera ready. Take another selfie when you're ready."
        );
      } catch (error) {
        console.error('Unable to restart camera:', error);

        showCameraMessage(getCameraErrorMessage(error));
      }

      updateSubmissionState();
    });
  }

  function stopCamera() {
    if (!cameraStream) {
      return;
    }

    cameraStream.getTracks().forEach((track) => {
      track.stop();
    });

    cameraStream = null;
  }

  function showCameraMessage(message) {
    if (cameraMessage) {
      cameraMessage.textContent = message;
    }
  }

  function getCameraErrorMessage(error) {
    if (error && error.name === 'NotAllowedError') {
      return 'Camera permission was denied. Please allow camera access and try again.';
    }

    if (error && error.name === 'NotFoundError') {
      return 'No camera was found on this device.';
    }

    if (error && error.name === 'NotReadableError') {
      return 'The camera is currently being used by another application.';
    }

    return 'Unable to access the camera. Please check your browser permissions.';
  }

  /* =========================================================
       LOCATION
    ========================================================= */

  if (locationButton) {
    locationButton.addEventListener('click', () => {
      if (!navigator.geolocation) {
        showLocationError('GPS location is not supported by this browser.');

        return;
      }

      locationButton.disabled = true;

      locationButton.innerHTML = '<span>⌖</span><span>Checking...</span>';

      if (locationStatus) {
        locationStatus.textContent = 'Checking your location...';
      }

      if (locationDetails) {
        locationDetails.textContent =
          'Please allow location access when prompted.';
      }

      navigator.geolocation.getCurrentPosition(
        handleLocationSuccess,
        handleLocationError,
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  }

  function handleLocationSuccess(position) {
    const latitude = position.coords.latitude;

    const longitude = position.coords.longitude;

    const accuracy = Math.round(position.coords.accuracy);

    capturedLocation = {
      latitude,
      longitude,
      accuracy,
      timestamp: new Date().toISOString(),
    };

    locationVerified = true;

    if (locationIcon) {
      locationIcon.classList.add('success');
    }

    if (locationStatus) {
      locationStatus.textContent = 'Location verified';
    }

    if (locationDetails) {
      locationDetails.textContent = `GPS coordinates recorded with approximately ${accuracy}m accuracy.`;
    }

    if (summaryLocation) {
      summaryLocation.textContent = 'Verified';
    }

    if (locationProgress) {
      locationProgress.classList.add('completed');
    }

    if (locationButton) {
      locationButton.disabled = false;

      locationButton.innerHTML = '<span>✓</span><span>Location Verified</span>';
    }

    updateSubmissionState();
  }

  function handleLocationError(error) {
    console.error('Location verification failed:', error);

    let message = 'Unable to verify your location.';

    if (error.code === error.PERMISSION_DENIED) {
      message =
        'Location permission was denied. Please allow location access and try again.';
    } else if (error.code === error.POSITION_UNAVAILABLE) {
      message = 'Your current location could not be determined.';
    } else if (error.code === error.TIMEOUT) {
      message = 'Location request timed out. Please try again.';
    }

    showLocationError(message);
  }

  function showLocationError(message) {
    locationVerified = false;

    if (locationIcon) {
      locationIcon.classList.remove('success');
    }

    if (locationStatus) {
      locationStatus.textContent = 'Location not verified';
    }

    if (locationDetails) {
      locationDetails.textContent = message;
    }

    if (locationButton) {
      locationButton.disabled = false;

      locationButton.innerHTML = '<span>⌖</span><span>Try Again</span>';
    }

    if (summaryLocation) {
      summaryLocation.textContent = 'Not verified';
    }

    if (locationProgress) {
      locationProgress.classList.remove('completed');
    }

    updateSubmissionState();
  }

  /* =========================================================
       SUBMISSION STATE
    ========================================================= */

  function updateSubmissionState() {
    const ready = selfieCaptured && locationVerified;

    if (submitAttendanceButton) {
      submitAttendanceButton.disabled = !ready;
    }

    if (summaryStatus) {
      if (ready) {
        summaryStatus.textContent = 'Ready';
        summaryStatus.classList.remove('pending');
        summaryStatus.classList.add('ready');
      } else {
        summaryStatus.textContent = 'Pending';
        summaryStatus.classList.remove('ready');
        summaryStatus.classList.add('pending');
      }
    }

    if (ready) {
      if (submitProgress) {
        submitProgress.classList.add('active');
      }
    } else {
      if (submitProgress) {
        submitProgress.classList.remove('active');
      }
    }
  }

  /* =========================================================
       SUBMIT ATTENDANCE
    ========================================================= */

  if (submitAttendanceButton) {
    submitAttendanceButton.addEventListener('click', () => {
      if (!selfieCaptured || !locationVerified) {
        return;
      }

      const now = new Date();

      const timeIn = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });

      const date = now.toISOString().split('T')[0];

      const attendanceRecord = {
        /*Unique Attendance Submission ID*/
        id: `ATT-${Date.now()}`,
        /* Employee Information*/
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        /*Attendance Information*/
        date: date,
        timeIn: timeIn,
        timeOut: null,
        /*Verification Status*/
        verificationStatus: 'Pending',
        locationStatus: 'Recorded',
        status: 'Present',
        /*Verification Evidence*/
        selfie: capturedSelfie,
        location: capturedLocation,
        /*Submission Timestamp*/
        submittedAt: now.toISOString(),
      };

      saveAttendanceRecord(attendanceRecord);

      if (submitProgress) {
        submitProgress.classList.add('completed');
      }

      submitAttendanceButton.disabled = true;
      submitAttendanceButton.innerHTML =
        '<span>✓</span><span>Attendance Submitted</span>';

      /*
       * Give the employee a brief
       * confirmation before returning
       * to the dashboard.
       */

      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 900);
    });
  }

  /* =========================================================
       SAVE ATTENDANCE
    ========================================================= */

  function saveAttendanceRecord(record) {
    const storageKey = 'attendifyAttendance';
    let records = [];
    const storedRecords = localStorage.getItem(storageKey);

    if (storedRecords) {
      try {
        const parsed = JSON.parse(storedRecords);

        if (Array.isArray(parsed)) {
          records = parsed;
        }
      } catch (error) {
        console.error('Unable to read attendance records:', error);
      }
    }

    /*
     * Prevent duplicate Time In
     * submissions for the same
     * employee and date.
     */

    const existingRecord = records.find(
      (item) =>
        item.employeeId === record.employeeId &&
        item.date === record.date &&
        !item.timeOut
    );

    if (existingRecord) {
      Object.assign(existingRecord, record);
    } else {
      records.unshift(record);
    }

    localStorage.setItem(storageKey, JSON.stringify(records));
  }

  /* =========================================================
       LOGOUT
    ========================================================= */

  const logoutButton = document.getElementById('logoutButton');

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      stopCamera();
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
       * dashboard.css uses .open
       * for the mobile sidebar.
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

  /* =========================================================
       CLEANUP
    ========================================================= */

  window.addEventListener('beforeunload', () => {
    stopCamera();
  });

  /* =========================================================
       INITIALIZE
    ========================================================= */

  updateSubmissionState();
});
