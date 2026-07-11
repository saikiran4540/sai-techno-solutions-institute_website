/* ==========================================================================
   SAI TECH SOLUTIONS - JavaScript Application Logic
   ========================================================================== */

let currentUser = null;
const API_BASE = '/api';

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initStickyHeader();
  initMobileMenu();
  initAuthPages();
  initEnrollment();
  initContactForm();
  initNewsletterForm();
  initAdminPanel();
  initShareButton();
  initAppState();
});

/**
 * SPA Page Navigation / Tab Routing
 */
function initNavigation() {
  const navLinks = document.querySelectorAll('.nav-link, .main-footer .footer-links a');
  
  // Set up click handlers for navigation links
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      // Allow relative hash links but intercept page sections
      const targetHref = link.getAttribute('href');
      if (targetHref.startsWith('#')) {
        e.preventDefault();
        const pageId = targetHref.substring(1);
        navigateTo(pageId);
      }
    });
  });

  // Handle browser back/forward buttons using hash changes
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.substring(1);
    if (hash) {
      navigateTo(hash, false);
    }
  });

  // Load initial page based on URL hash or default to home
  const initialHash = window.location.hash.substring(1);
  if (initialHash) {
    navigateTo(initialHash);
  } else {
    navigateTo('home');
  }
}

function initShareButton() {
  const shareBtn = document.getElementById('share-app-btn');
  const feedback = document.getElementById('share-link-feedback');
  if (!shareBtn) return;

  shareBtn.addEventListener('click', async () => {
    const shareUrl = window.location.origin + '/';
    const shareData = {
      title: 'SAI TECH SOLUTIONS',
      text: 'Check out this training portal!',
      url: shareUrl
    };

    let shared = false;

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        shared = true;
      } catch (err) {
        console.warn('Native share failed:', err);
      }
    }

    if (!shared && navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        shared = true;
        if (feedback) {
          feedback.textContent = 'Link copied: ' + shareUrl;
        } else {
          alert('App link copied to clipboard! Share it with your friend.');
        }
      } catch (err) {
        if (feedback) {
          feedback.textContent = 'Unable to copy automatically. Use this link: ' + shareUrl;
        } else {
          alert('Unable to copy link. Please try manually: ' + shareUrl);
        }
      }
    }

    if (!shared && !navigator.clipboard) {
      if (feedback) {
        feedback.textContent = 'Copy this link: ' + shareUrl;
      }
      prompt('Copy this link to share:', shareUrl);
    }

    if (feedback) {
      feedback.classList.add('visible');
      setTimeout(() => {
        feedback.classList.remove('visible');
      }, 10000);
    }
  });
}

// Global navigation switcher
window.navigateTo = function(pageId, updateHash = true) {
  // Support names matching section elements (e.g. 'home' maps to 'home-page')
  const elementId = pageId.endsWith('-page') ? pageId : `${pageId}-page`;
  const targetSection = document.getElementById(elementId);
  
  if (!targetSection) {
    console.warn(`Section #${elementId} not found.`);
    return;
  }

  // Deactivate all active sections
  const sections = document.querySelectorAll('.page-section');
  sections.forEach(sec => {
    sec.classList.remove('active');
  });

  // Activate target section
  targetSection.classList.add('active');

  // Update navbar links active states
  const navLinks = document.querySelectorAll('.nav-menu .nav-link');
  navLinks.forEach(link => {
    const linkPage = link.getAttribute('data-page');
    if (linkPage === pageId || `${linkPage}-page` === pageId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Update browser address bar hash if required
  if (updateHash) {
    window.location.hash = pageId;
  }

  // Smooth scroll to top of viewport
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });

  // Automatically close mobile menu if open
  const navMenu = document.getElementById('nav-menu');
  const toggleIcon = document.querySelector('#mobile-toggle i');
  if (navMenu.classList.contains('mobile-active')) {
    navMenu.classList.remove('mobile-active');
    toggleIcon.className = 'fa-solid fa-bars';
  }
};

/**
 * Sticky Navbar Header Scroll effect
 */
function initStickyHeader() {
  const header = document.querySelector('.navbar-header');
  
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });
}

/**
 * Responsive Mobile Hamburguer Menu
 */
function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');
  const toggleIcon = toggleBtn.querySelector('i');

  toggleBtn.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('mobile-active');
    
    // Toggle burger bars vs X icon
    if (isOpen) {
      toggleIcon.className = 'fa-solid fa-xmark';
    } else {
      toggleIcon.className = 'fa-solid fa-bars';
    }
  });
}

/**
 * Authentication Pages Logic (Login & Registration Forms)
 */
function initAuthPages() {
  const loginForm = document.getElementById('login-page-form');
  const registerForm = document.getElementById('register-page-form');
  const loginFeedback = document.getElementById('login-feedback');
  const registerFeedback = document.getElementById('register-feedback');

  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const usernameOrEmail = document.getElementById('login-user-email').value;
      const password = document.getElementById('login-page-password').value;

      // Clear previous feedback
      loginFeedback.style.display = 'none';

      fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail, password })
      })
      .then(res => res.json().then(data => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (data.success) {
          loginFeedback.className = 'form-feedback-message success';
          loginFeedback.innerHTML = `<i class="fa-solid fa-circle-check"></i> Sign in successful! Welcome back, <strong>${data.user.fullname}</strong>. Redirecting to your dashboard...`;
          loginFeedback.style.display = 'block';
          loginForm.reset();
          loadUserSession();

          setTimeout(() => {
            loginFeedback.style.display = 'none';
            navigateTo('dashboard');
          }, 1500);
        } else {
          loginFeedback.className = 'form-feedback-message error';
          loginFeedback.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${data.error || 'Login failed.'}`;
          loginFeedback.style.display = 'block';
        }
      })
      .catch(err => {
        loginFeedback.className = 'form-feedback-message error';
        loginFeedback.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Connection error. Please try again.`;
        loginFeedback.style.display = 'block';
        console.error('Login error:', err);
      });
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const fullname = document.getElementById('reg-fullname').value;
      const email = document.getElementById('reg-email').value;
      const phone = document.getElementById('reg-phone').value;
      const username = document.getElementById('reg-username').value;
      const password = document.getElementById('reg-password').value;
      const confirmPass = document.getElementById('reg-confirm-password').value;

      // Reset feedback
      registerFeedback.style.display = 'none';

      // Validate passwords match
      if (password !== confirmPass) {
        registerFeedback.className = 'form-feedback-message error';
        registerFeedback.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Passwords do not match. Please try again.`;
        registerFeedback.style.display = 'block';
        return;
      }

      fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullname, email, phone, username, password })
      })
      .then(res => res.json().then(data => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (data.success) {
          registerFeedback.className = 'form-feedback-message success';
          registerFeedback.innerHTML = `<i class="fa-solid fa-circle-check"></i> Account created successfully for <strong>${fullname}</strong>! Redirecting to login page...`;
          registerFeedback.style.display = 'block';
          registerForm.reset();

          setTimeout(() => {
            registerFeedback.style.display = 'none';
            navigateTo('login');
          }, 2000);
        } else {
          registerFeedback.className = 'form-feedback-message error';
          registerFeedback.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${data.error || 'Registration failed.'}`;
          registerFeedback.style.display = 'block';
        }
      })
      .catch(err => {
        registerFeedback.className = 'form-feedback-message error';
        registerFeedback.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Connection error. Please try again.`;
        registerFeedback.style.display = 'block';
        console.error('Registration error:', err);
      });
    });
  }
}

/**
 * Course Enrollment Modal triggers
 */
function initEnrollment() {
  const enrollModal = document.getElementById('enroll-modal');
  const enrollCloseBtn = document.getElementById('enroll-close-btn');
  const enrollConfirmBtn = document.getElementById('enroll-success-confirm');
  const courseTitleElement = document.getElementById('enrolled-course-title');
  let selectedCourse = null;

  // Capture all dynamic enroll buttons
  document.body.addEventListener('click', (e) => {
    const button = e.target.closest('.btn-enroll');
    if (button) {
      const courseName = button.getAttribute('data-course');
      if (!currentUser) {
        navigateTo('login');
        return;
      }

      selectedCourse = courseName;
      courseTitleElement.textContent = courseName;
      enrollModal.classList.add('active');
    }
  });

  const closeEnroll = () => {
    enrollModal.classList.remove('active');
    selectedCourse = null;
  };

  if (enrollCloseBtn) enrollCloseBtn.addEventListener('click', closeEnroll);
  if (enrollConfirmBtn) enrollConfirmBtn.addEventListener('click', () => {
    if (selectedCourse) {
      enrollCourse(selectedCourse);
    }
    closeEnroll();
  });

  // Close when clicking overlay background
  if (enrollModal) {
    enrollModal.addEventListener('click', (e) => {
      if (e.target === enrollModal) {
        closeEnroll();
      }
    });
  }
}

/**
 * Contact Form Mock Handler
 */
function initContactForm() {
  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const name = document.getElementById('contact-name').value;
      const email = document.getElementById('contact-email').value;
      const phone = document.getElementById('contact-phone').value;
      const interest = document.getElementById('contact-course-interest').value || 'General Inquiry';
      const message = document.getElementById('contact-message').value;

      fetch(`${API_BASE}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ name, email, phone, course: interest, message })
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          formFeedback.className = 'form-feedback-message success';
          formFeedback.innerHTML = `<i class="fa-solid fa-circle-check"></i> Thank you, <strong>${name}</strong>! Your message has been submitted successfully and our team will contact you soon.`;
          contactForm.reset();
        } else {
          formFeedback.className = 'form-feedback-message error';
          formFeedback.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> ${data.error || 'Unable to send your message. Please try again.'}`;
        }
      })
      .catch(() => {
        formFeedback.className = 'form-feedback-message error';
        formFeedback.innerHTML = `<i class="fa-solid fa-circle-xmark"></i> Network error. Please try again later.`;
      })
      .finally(() => {
        formFeedback.style.display = 'block';
        setTimeout(() => {
          formFeedback.style.display = 'none';
        }, 8000);
      });
    });
  }
}
function initNewsletterForm() {
  const newsletterForm = document.getElementById('newsletter-form');
  if (!newsletterForm) return;

  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailInput = newsletterForm.querySelector('input[type="email"]');
    const email = emailInput ? emailInput.value.trim() : '';

    const feedback = document.createElement('div');
    feedback.className = 'form-feedback-message success';
    feedback.innerHTML = `<i class="fa-solid fa-circle-check"></i> Thanks! We'll keep you updated at <strong>${email || 'your email'}</strong>.`;
    newsletterForm.insertAdjacentElement('afterend', feedback);

    newsletterForm.reset();
    setTimeout(() => {
      feedback.remove();
    }, 8000);
  });
}
/**
 * Application state, authentication, dashboard and admin helpers
 */
function initAppState() {
  addDefaultCourses();
  loadCourses();

  const storedUser = localStorage.getItem('saitech_user');
  if (storedUser) {
    currentUser = JSON.parse(storedUser);
  }

  loadUserSession();

  const initialHash = window.location.hash.substring(1);
  if (initialHash === 'dashboard' || initialHash === 'admin') {
    if (!currentUser) {
      navigateTo('login');
    }
  }
}

function applyAuthState() {
  const navLogin = document.getElementById('nav-login');
  const navRegister = document.getElementById('nav-register');
  const navLogout = document.getElementById('nav-logout');
  const navUser = document.getElementById('nav-user-name');
  const navDashboard = document.getElementById('nav-dashboard');
  const navAdmin = document.getElementById('nav-admin');

  if (currentUser) {
    navLogin.classList.add('hidden');
    navRegister.classList.add('hidden');
    navLogout.classList.remove('hidden');
    navUser.classList.remove('hidden');
    navUser.textContent = `Hi, ${currentUser.fullname}`;
    navDashboard.classList.remove('hidden');

    if (currentUser.role === 'admin') {
      navAdmin.classList.remove('hidden');
    } else {
      navAdmin.classList.add('hidden');
    }

    populateDashboard();
    populateAdminPanel();
  } else {
    navLogin.classList.remove('hidden');
    navRegister.classList.remove('hidden');
    navLogout.classList.add('hidden');
    navUser.classList.add('hidden');
    navDashboard.classList.add('hidden');
    navAdmin.classList.add('hidden');
  }
}

function logout() {
  localStorage.removeItem('saitech_user');
  currentUser = null;
  applyAuthState();
  navigateTo('home');
}

function updateCurrentUser(data) {
  currentUser = data;
  localStorage.setItem('saitech_user', JSON.stringify(currentUser));
  applyAuthState();
}

function loadUserSession() {
  fetch(`${API_BASE}/me`, {
    method: 'GET',
    credentials: 'same-origin'
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      updateCurrentUser(data.user);
      if (['login', 'register'].includes(window.location.hash.substring(1))) {
        navigateTo('dashboard');
      }
    } else {
      logout();
    }
  })
  .catch(() => {
    applyAuthState();
  });
}

function loadCourses() {
  fetch(`${API_BASE}/courses`)
    .then(res => res.json())
    .then(data => {
      if (data.success && Array.isArray(data.courses)) {
        renderCourses(data.courses);
      } else {
        const fallbackCourses = JSON.parse(localStorage.getItem('saitech_courses') || '[]');
        renderCourses(fallbackCourses);
      }
    })
    .catch(() => {
      const fallbackCourses = JSON.parse(localStorage.getItem('saitech_courses') || '[]');
      renderCourses(fallbackCourses);
    });
}

function renderCourses(courses) {
  const coursesContainer = document.getElementById('courses-container');
  if (!coursesContainer) return;
  if (!Array.isArray(courses)) {
    coursesContainer.innerHTML = '';
    return;
  }

  const cards = courses.map(course => {
    return `
      <div class="course-card glass-card">
        <div class="course-image-wrap">
          <span class="course-badge">${course.badge || 'Featured'}</span>
          <div class="course-placeholder-image"></div>
        </div>
        <div class="course-body">
          <h3 class="course-title">${course.title}</h3>
          <p class="course-description">${course.description}</p>
          <div class="course-meta">
            <span class="course-duration"><i class="fa-regular fa-clock"></i> ${course.duration}</span>
            <span class="course-rating"><i class="fa-solid fa-star"></i> ${course.rating}</span>
          </div>
          <div class="course-footer">
            <span class="course-price">${course.price}</span>
            <button class="btn btn-primary btn-sm btn-enroll" data-course="${course.title}">Enroll Now</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  coursesContainer.innerHTML = cards;
}

function enrollCourse(courseTitle) {
  if (!currentUser) {
    navigateTo('login');
    return;
  }

  fetch(`${API_BASE}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ courseTitle })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert(`You have been enrolled in ${courseTitle}!`);
      loadUserSession();
    } else {
      alert(data.error || 'Enrollment failed.');
    }
  })
  .catch(() => {
    alert('Enrollment failed. Please try again later.');
  });
}

function loadAdminData() {
  if (!currentUser || currentUser.role !== 'admin') return;

  fetch(`${API_BASE}/users`, { credentials: 'same-origin' })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        populateAdminPanel(data.users, null);
      }
    });

  fetch(`${API_BASE}/messages`, { credentials: 'same-origin' })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        populateAdminPanel(null, data.messages);
      }
    });
}

function populateAdminPanel(users = null, messages = null) {
  const adminStatsUsers = document.getElementById('admin-stats-users');
  const adminStatsEnrollments = document.getElementById('admin-stats-enrollments');
  const adminStatsCourses = document.getElementById('admin-stats-courses');
  const adminStatsMessages = document.getElementById('admin-stats-messages');
  const adminUsersTable = document.querySelector('#admin-users-table tbody');
  const adminMessagesList = document.getElementById('admin-messages-list');

  if (!adminStatsUsers) return;
  if (users) {
    adminStatsUsers.textContent = users.length;
    if (adminUsersTable) {
      adminUsersTable.innerHTML = '';
      users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${user.fullname}</td><td>${user.email}</td><td>${user.username}</td><td>${user.role || 'student'}</td>`;
        adminUsersTable.appendChild(row);
      });
    }
  }

  if (messages) {
    if (adminMessagesList) {
      adminMessagesList.innerHTML = '';
      messages.forEach(message => {
        const item = document.createElement('div');
        item.className = 'message-item';
        item.innerHTML = `
          <h4>${message.name} &mdash; ${message.course}</h4>
          <p>${message.message}</p>
          <p class="message-meta">${message.email} | ${message.phone}</p>
        `;
        adminMessagesList.appendChild(item);
      });
    }
    adminStatsMessages.textContent = messages.length;
  }
}

function populateDashboard() {
  const dashboardName = document.getElementById('dashboard-user-name');
  const dashboardCourseCount = document.getElementById('dashboard-course-count');
  const dashboardCertCount = document.getElementById('dashboard-cert-count');
  const dashboardAssignmentCount = document.getElementById('dashboard-assignment-count');
  const dashboardDownloadCount = document.getElementById('dashboard-download-count');
  const dashboardCoursesGrid = document.getElementById('dashboard-courses-grid');
  const dashboardNoCourses = document.getElementById('dashboard-no-courses');

  if (!dashboardName) return;

  dashboardName.textContent = currentUser.fullname;
  dashboardCourseCount.textContent = currentUser.enrolledCourses ? currentUser.enrolledCourses.length : 0;
  dashboardCertCount.textContent = currentUser.enrolledCourses ? currentUser.enrolledCourses.length : 0;
  dashboardAssignmentCount.textContent = currentUser.enrolledCourses ? currentUser.enrolledCourses.length * 2 : 0;
  dashboardDownloadCount.textContent = currentUser.enrolledCourses ? currentUser.enrolledCourses.length * 3 : 0;

  if (dashboardCoursesGrid) {
    dashboardCoursesGrid.innerHTML = '';
    const courses = currentUser.enrolledCourses || [];

    if (courses.length === 0) {
      dashboardCoursesGrid.appendChild(dashboardNoCourses);
      dashboardNoCourses.classList.remove('hidden');
      return;
    }

    dashboardNoCourses.classList.add('hidden');
    courses.forEach(course => {
      const card = document.createElement('div');
      card.className = 'course-card glass-card';
      card.innerHTML = `
        <div class="course-image-wrap">
          <div class="course-placeholder-image"></div>
        </div>
        <div class="course-body">
          <h3 class="course-title">${course.title}</h3>
          <p class="course-description">${course.description}</p>
          <div class="course-meta">
            <span class="course-duration"><i class="fa-regular fa-clock"></i> ${course.duration}</span>
            <span class="course-rating"><i class="fa-solid fa-star"></i> ${course.rating}</span>
          </div>
          <div class="course-footer">
            <span class="course-price">${course.price}</span>
            <button class="btn btn-secondary btn-sm" onclick="navigateTo('courses')">Browse More</button>
          </div>
        </div>
      `;
      dashboardCoursesGrid.appendChild(card);
    });
  }
}

function initAdminPanel() {
  const adminCourseForm = document.getElementById('admin-course-form');
  if (!adminCourseForm) return;

  adminCourseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'admin') {
      alert('Only admin users can manage courses.');
      return;
    }

    const title = document.getElementById('admin-course-title').value;
    const description = document.getElementById('admin-course-description').value;
    const duration = document.getElementById('admin-course-duration').value;
    const price = document.getElementById('admin-course-price').value;

    fetch(`${API_BASE}/courses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ title, description, duration, price, rating: '4.8', badge: 'New' })
    })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        alert('New course added successfully.');
        adminCourseForm.reset();
        loadCourses();
        loadAdminData();
      } else {
        alert(data.error || 'Unable to add course.');
      }
    })
    .catch(() => {
      alert('Unable to add course at this time. Please try again later.');
    });
  });
}

function populateAdminPanel(users = null, messages = null, courses = null, enrollments = null) {
  const adminStatsUsers = document.getElementById('admin-stats-users');
  const adminStatsEnrollments = document.getElementById('admin-stats-enrollments');
  const adminStatsCourses = document.getElementById('admin-stats-courses');
  const adminStatsMessages = document.getElementById('admin-stats-messages');
  const adminUsersTable = document.querySelector('#admin-users-table tbody');
  const adminMessagesList = document.getElementById('admin-messages-list');

  if (!adminStatsUsers) return;

  if (users) {
    adminStatsUsers.textContent = users.length;
    if (adminUsersTable) {
      adminUsersTable.innerHTML = '';
      users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `<td>${user.fullname}</td><td>${user.email}</td><td>${user.username}</td><td>${user.role || 'student'}</td>`;
        adminUsersTable.appendChild(row);
      });
    }
  }

  if (messages) {
    if (adminMessagesList) {
      adminMessagesList.innerHTML = '';
      if (messages.length === 0) {
        adminMessagesList.innerHTML = '<div class="message-item"><p>No contact messages yet.</p></div>';
      } else {
        messages.forEach(message => {
          const item = document.createElement('div');
          item.className = 'message-item';
          item.innerHTML = `
            <h4>${message.name} &mdash; ${message.course}</h4>
            <p>${message.message}</p>
            <p class="message-meta">${message.email} | ${message.phone}</p>
          `;
          adminMessagesList.appendChild(item);
        });
      }
    }
    adminStatsMessages.textContent = messages.length;
  }

  if (courses) {
    adminStatsCourses.textContent = courses.length;
  }

  if (enrollments) {
    adminStatsEnrollments.textContent = enrollments.length;
  }
}

function loadAdminData() {
  if (!currentUser || currentUser.role !== 'admin') return;

  fetch(`${API_BASE}/users`, { credentials: 'same-origin' })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        populateAdminPanel(data.users, null, null, null);
      }
    });

  fetch(`${API_BASE}/messages`, { credentials: 'same-origin' })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        populateAdminPanel(null, data.messages, null, null);
      }
    });

  fetch(`${API_BASE}/courses`)
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        populateAdminPanel(null, null, data.courses, null);
      }
    });

  fetch(`${API_BASE}/enrollments`, { credentials: 'same-origin' })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        populateAdminPanel(null, null, null, data.enrollments);
      }
    });
}

function loadCourses() {
  fetch(`${API_BASE}/courses`)
    .then(res => res.json())
    .then(data => {
      if (data.success && Array.isArray(data.courses)) {
        renderCourses(data.courses);
      } else {
        const fallbackCourses = JSON.parse(localStorage.getItem('saitech_courses') || '[]');
        renderCourses(fallbackCourses);
      }
    })
    .catch(() => {
      const fallbackCourses = JSON.parse(localStorage.getItem('saitech_courses') || '[]');
      renderCourses(fallbackCourses);
    });
}

function renderCourses(courses) {
  const coursesContainer = document.getElementById('courses-container');
  if (!coursesContainer) return;
  if (!Array.isArray(courses)) {
    coursesContainer.innerHTML = '';
    return;
  }

  const cards = courses.map(course => {
    return `
      <div class="course-card glass-card">
        <div class="course-image-wrap">
          <span class="course-badge">${course.badge || 'Featured'}</span>
          <div class="course-placeholder-image"></div>
        </div>
        <div class="course-body">
          <h3 class="course-title">${course.title}</h3>
          <p class="course-description">${course.description}</p>
          <div class="course-meta">
            <span class="course-duration"><i class="fa-regular fa-clock"></i> ${course.duration}</span>
            <span class="course-rating"><i class="fa-solid fa-star"></i> ${course.rating}</span>
          </div>
          <div class="course-footer">
            <span class="course-price">${course.price}</span>
            <button class="btn btn-primary btn-sm btn-enroll" data-course="${course.title}">Enroll Now</button>
          </div>
        </div>
      </div>
    `;
  }).join('');

  coursesContainer.innerHTML = cards;
}

function enrollCourse(courseTitle) {
  if (!currentUser) {
    navigateTo('login');
    return;
  }

  fetch(`${API_BASE}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ courseTitle })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      alert(`You have been enrolled in ${courseTitle}!`);
      loadUserSession();
    } else {
      alert(data.error || 'Enrollment failed.');
    }
  })
  .catch(() => {
    alert('Enrollment failed. Please try again later.');
  });
}

function addDefaultCourses() {
  const storedCourses = JSON.parse(localStorage.getItem('saitech_courses') || '[]');
  if (storedCourses.length > 0) return;

  const defaultCourses = [
    { title: 'Python Full Stack', description: 'Master Python backend with Django, REST APIs, and modern frontend design using React.', duration: '24 Weeks', price: '$399', rating: '4.9 (1.2K)', badge: 'Best Seller' },
    { title: 'Java Full Stack', description: 'Master backend scalability with Java Spring Boot, Hibernate, microservices architectures, and Frontend Web technologies.', duration: '24 Weeks', price: '$399', rating: '4.8 (980)', badge: 'Industry Choice' },
    { title: 'Data Science', description: 'Master Python, Pandas, Machine Learning models, Deep Learning, SQL, and predictive data analysis tools.', duration: '26 Weeks', price: '$449', rating: '4.9 (1.4K)', badge: 'Trending' },
    { title: 'DevOps', description: 'Master cloud automation, CI/CD pipelines (Jenkins), containerization (Docker, Kubernetes), Git, and Terraform infrastructure as code.', duration: '16 Weeks', price: '$299', rating: '4.8 (850)', badge: 'High Salary' },
    { title: 'AWS Cloud', description: 'Master AWS EC2, S3, RDS, Lambda serverless, cloud migration, security IAM, and deployment best practices.', duration: '14 Weeks', price: '$249', rating: '4.7 (720)', badge: 'Hot Certification' },
    { title: 'Power BI', description: 'Master DAX, Power Query ETL, data modeling, storytelling, and building interactive executives dashboards.', duration: '12 Weeks', price: '$199', rating: '4.8 (640)', badge: 'Data Analytics' },
    { title: 'SQL', description: 'Master complex queries, indexing, joins, subqueries, store procedures, triggers, and performance tuning.', duration: '10 Weeks', price: '$149', rating: '4.9 (1.1K)', badge: 'Foundational' },
    { title: 'Python Programming', description: 'Master Python fundamentals, OOPs, data structures, algorithms, and script automation.', duration: '8 Weeks', price: '$99', rating: '4.8 (890)', badge: 'Beginner Friendly' }
  ];

  localStorage.setItem('saitech_courses', JSON.stringify(defaultCourses));
}

// Initialize course list and auth-related page mechanics
addDefaultCourses();
loadCourses();
applyAuthState();
