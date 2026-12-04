const menu=document.querySelector('.menu'),sidebar=document.querySelector('#sidebar'),links=document.querySelectorAll('.sidebar nav a');function setMenu(open){sidebar.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.querySelector('em').textContent=open?'Cerrar':'Menú';document.body.classList.toggle('lock',open)}menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));links.forEach(a=>a.addEventListener('click',()=>setMenu(false)));document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
const reveals=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');reveals.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(e=>reveals.observe(e));const sections=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')===`#${e.target.id}`))}),{rootMargin:'-35% 0px -55%'});document.querySelectorAll('main section[id]').forEach(e=>sections.observe(e));
const dialog=document.querySelector('#dialog'),image=document.querySelector('#dialog-image'),caption=document.querySelector('#dialog-caption');document.querySelectorAll('.open-shot').forEach(b=>b.addEventListener('click',()=>{image.src=b.dataset.image;image.alt=b.querySelector('img').alt;caption.textContent=b.dataset.caption;dialog.showModal()}));document.querySelector('.close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});document.querySelector('#year').textContent=new Date().getFullYear();
document.querySelector('#demo-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const result = form.querySelector('#form-result');
  const button = form.querySelector('button[type="submit"], button:not([type])');
  if (button.disabled || !form.reportValidity()) return;

  const label = button.textContent;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  button.disabled = true;
  button.textContent = 'Enviando…';
  result.textContent = 'Estamos enviando tu solicitud.';

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
      signal: controller.signal,
    });
    const data = await response.json();
    if (!response.ok || (data.success !== true && data.success !== 'true')) {
      throw new Error('FormSubmit no confirmó el envío');
    }
    form.reset();
    result.textContent = '¡Solicitud recibida! Te vamos a contactar a la brevedad.';
  } catch {
    result.textContent = controller.signal.aborted
      ? 'El servicio tardó demasiado y no pudimos confirmar el envío. Tus datos siguen en el formulario.'
      : 'No pudimos confirmar el envío. Tus datos siguen en el formulario.';
    const emailLink = document.createElement('a');
    emailLink.href = 'mailto:nexoGestionIncidentes@proton.me?subject=Solicitud%20de%20demo%20de%20Nexo';
    emailLink.textContent = ' Escribinos por correo.';
    emailLink.style.textDecoration = 'underline';
    result.append(emailLink);
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
    button.textContent = label;
  }
});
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
