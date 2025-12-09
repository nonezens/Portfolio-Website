// app.js - shared for index.html and projects.html
// Updated to support both #primary-nav and nav.main-nav markup (mobile toggle + auto-active)
document.addEventListener('DOMContentLoaded', () => {
  const navToggle = document.getElementById('nav-toggle');
  // prefer #primary-nav, otherwise find a nav with class main-nav
  const primaryNav = document.getElementById('primary-nav') || document.querySelector('nav.main-nav');
  const themeToggle = document.getElementById('theme-toggle');
  const root = document.documentElement;

  // Nav toggle (mobile) - works if either nav exists
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const open = primaryNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    // close nav when a link is clicked (works for both nav types)
    primaryNav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        if (primaryNav.classList.contains('open')) {
          primaryNav.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  // Auto-set active nav link based on current path (so you don't need to hard-code .active)
  (function markActiveNav(){
    const path = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('#primary-nav a, nav.main-nav .nav-link, header nav#primary-nav a').forEach(a => {
      const href = (a.getAttribute('href') || '').split('?')[0];
      if (!href) return;
      if (href === path || (href === 'index.html' && (path === '' || path === 'index.html'))) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      } else {
        a.classList.remove('active');
        a.removeAttribute('aria-current');
      }
    });
  })();

  // Smooth scrolling for anchors
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId && targetId.startsWith('#')) {
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          // close mobile nav if open
          if (primaryNav && primaryNav.classList.contains('open')) {
            primaryNav.classList.remove('open');
            if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
          }
        }
      }
    });
  });

  // header shadow on scroll
  (function handleHeaderOnScroll() {
    const header = document.querySelector('header');
    if (!header) return;
    const onScroll = () => {
      if (window.scrollY > 8) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  })();

  // reveal animations + progress bars
  const revealElements = document.querySelectorAll('.section-title, .profile-pic, .about-text, .skills-group, .project-card, #contact-form, .project-grid');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('show');
        // animate progress bars inside entry
        entry.target.querySelectorAll('.progress-bar').forEach(bar => {
          const percent = parseInt(bar.getAttribute('data-percent') || '0', 10);
          bar.style.width = Math.max(0, Math.min(100, percent)) + '%';
        });
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealElements.forEach(el => {
    el.classList.add('hidden-fade');
    observer.observe(el);
  });

  // footer year(s)
  document.querySelectorAll('#year, #year-projects').forEach(el => {
    if (el) el.textContent = new Date().getFullYear();
  });

  // theme handling
  const saved = localStorage.getItem('theme') || 'light';
  setTheme(saved);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const curr = localStorage.getItem('theme') || 'light';
      setTheme(curr === 'light' ? 'dark' : 'light');
    });
  }

  function setTheme(name) {
    if (name === 'dark') {
      root.classList.add('dark-mode');
      localStorage.setItem('theme', 'dark');
      if (themeToggle) themeToggle.textContent = '☀️';
    } else {
      root.classList.remove('dark-mode');
      localStorage.setItem('theme', 'light');
      if (themeToggle) themeToggle.textContent = '🌙';
    }
  }

  // contact form (if present) will POST to /api/contact (existing backend)
  const form = document.getElementById('contact-form');
  const status = document.getElementById('contact-status');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (status) { status.classList.remove('sr-only'); status.textContent = 'Sending...'; }
      const payload = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        message: form.message.value.trim()
      };
      if (!payload.name || !payload.email || !payload.message) {
        if (status) status.textContent = 'Complete all fields.';
        return;
      }
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const json = await res.json();
        if (res.ok && json.ok) {
          if (status) status.textContent = 'Message sent — thank you!';
          form.reset();
        } else {
          if (status) status.textContent = json.error || 'Failed to send message.';
        }
      } catch (err) {
        if (status) status.textContent = 'Network error. Try again later.';
      }
    });
  }

  // optional: load projects from backend if you use /api/projects
  async function loadProjects() {
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) return;
      const { projects } = await res.json();
      if (!projects || !projects.length) return;
      const grid = document.querySelector('.project-grid');
      if (!grid) return;
      grid.innerHTML = '';
      projects.forEach(p => {
        const article = document.createElement('article');
        article.className = 'project-card';
        article.innerHTML = `
          <div class="card-head">
            <h3>${escapeHtml(p.title)}</h3>
            <a class="project-btn" href="${escapeHtml(p.url||'#')}" target="_blank" rel="noopener">View</a>
          </div>
          <p class="proj-desc">${escapeHtml(p.summary)}</p>
          <p class="proj-tech"><strong>Technologies:</strong> ${Array.isArray(p.tech)? escapeHtml(p.tech.join(', ')) : escapeHtml(String(p.tech||''))}</p>
        `;
        grid.appendChild(article);
      });
    } catch (err) { console.warn('loadProjects failed', err) }
  }
  // uncomment to use backend projects
  // loadProjects();

  function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
});

