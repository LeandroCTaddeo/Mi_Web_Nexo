'use strict'

function setupNavigation() {
  const menu = document.querySelector('.menu')
  const sidebar = document.querySelector('#sidebar')
  const links = sidebar.querySelectorAll('nav a')
  const mobile = matchMedia('(max-width: 760px)')
  const content = document.querySelector('main')
  const footer = document.querySelector('.page-footer')

  function setMenu(open) {
    sidebar.classList.toggle('open', open)
    menu.setAttribute('aria-expanded', String(open))
    menu.querySelector('em').textContent = open ? 'Cerrar' : 'Menú'
    document.body.classList.toggle('lock', open)
    content.inert = footer.inert = open
    sidebar.inert = mobile.matches && !open
    if (open) links[0].focus()
  }

  setMenu(false)
  mobile.addEventListener('change', () => setMenu(false))
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'))
  sidebar.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    setMenu(false)
    document.querySelector(link.hash)?.focus({ preventScroll: true })
  }))
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sidebar.classList.contains('open')) {
      setMenu(false)
      menu.focus()
    }
  })

  if (!('IntersectionObserver' in window)) return
  const sections = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      for (const link of links) {
        const current = link.hash === '#' + entry.target.id
        link.classList.toggle('active', current)
        if (current) link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      }
    }
  }, { rootMargin: '-35% 0px -55%' })
  document.querySelectorAll('main section[id]').forEach(section => sections.observe(section))
}

function setupReveals() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('visible')
      observer.unobserve(entry.target)
    }
  })
  document.documentElement.classList.add('animated')
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element))
}

function setupGallery() {
  const dialog = document.querySelector('#dialog')
  const image = document.querySelector('#dialog-image')
  const caption = document.querySelector('#dialog-caption')
  document.querySelectorAll('.open-shot').forEach(button => {
    button.addEventListener('click', () => {
      image.src = button.dataset.image
      image.alt = button.querySelector('img').alt
      caption.textContent = button.dataset.caption
      dialog.showModal()
    })
  })
  dialog.querySelector('.close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
}

function setupDemo() {
  const form = document.querySelector('#demo-form')
  let preset = ''
  for (const link of document.querySelectorAll('[data-demo]')) {
    link.addEventListener('click', () => {
      const message = form.elements.message
      if (message.value && message.value !== preset) return
      preset = 'Me interesa una demo de Nexo ' + link.dataset.demo + '.'
      message.value = preset
    })
  }
  let lastDemoSubmission;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const result = form.querySelector('#form-result');
    const button = form.querySelector('button[type="submit"], button:not([type])');
    if (button.disabled || !form.reportValidity()) return;

    for (const field of form.querySelectorAll('input, textarea')) field.value = field.value.trim()
    if (!form.reportValidity()) return
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Enviando…';
    result.textContent = '';
    try {
      const payload = new URLSearchParams(new FormData(form));
      const fingerprint = payload.toString();
      if (lastDemoSubmission?.fingerprint !== fingerprint) {
        lastDemoSubmission = { fingerprint, id: crypto.randomUUID() };
      }
      const requestId = lastDemoSubmission.id;
      payload.set('requestId', requestId);
      const endpoint = new URL(form.action)
      const local = location.protocol === 'https:' && endpoint.href === location.origin + '/solicitudes'
      if (!local && (endpoint.origin !== 'https://script.google.com' || !endpoint.pathname.startsWith('/macros/s/'))) {
        throw new Error('Destino inválido')
      }
      const response = await fetch(endpoint, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(20000),
        method: 'POST',
        body: payload,
      });
      const data = await response.json();
      if (!response.ok || data.success !== true || data.requestId !== requestId) {
        throw new Error('Apps Script no confirmó el guardado');
      }
      if (new URLSearchParams(new FormData(form)).toString() !== fingerprint) {
        result.textContent = 'Solicitud recibida. Los cambios posteriores al envío siguen en el formulario.'
        lastDemoSubmission = undefined
        return
      }
      form.reset();
      lastDemoSubmission = undefined;
      result.textContent = 'Solicitud recibida. Te vamos a contactar a la brevedad.';
    } catch {
      result.textContent = 'No pudimos confirmar el envío. Tus datos siguen en el formulario.';
      const contacto = form.dataset.contacto;
      if (contacto) {
        const emailLink = document.createElement('a');
        emailLink.href = 'mailto:' + encodeURIComponent(contacto).replace('%40', '@') + '?subject=Solicitud%20de%20demo%20de%20Nexo';
        emailLink.textContent = ' Escribinos por correo.';
        emailLink.style.textDecoration = 'underline';
        result.append(emailLink);
      }
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
}

function setupTheme() {
  const themeRoot = document.documentElement;
  const themeToggle = document.createElement('button');
  themeToggle.type = 'button';
  themeToggle.className = 'theme-toggle';
  document.querySelector('.menu').after(themeToggle);

  function applyTheme(dark) {
    themeRoot.dataset.theme = dark ? 'dark' : 'light';
    themeToggle.textContent = dark ? '☀️' : '🌙';
    const label = dark ? 'Activar modo claro' : 'Activar modo oscuro';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.title = label;
  }

  let savedTheme;
  try {
    savedTheme = localStorage.getItem('lenexo-theme');
  } catch {}
  applyTheme(savedTheme === 'dark');

  themeToggle.addEventListener('click', () => {
    const dark = themeRoot.dataset.theme !== 'dark';
    applyTheme(dark);
    try {
      localStorage.setItem('lenexo-theme', themeRoot.dataset.theme);
    } catch {}
  });
}

setupNavigation()
setupGallery()
setupDemo()
setupTheme()
setupReveals()
document.querySelector('#year').textContent = new Date().getFullYear()
