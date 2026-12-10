(() => {
  'use strict';
  const root = document.documentElement;
  const mobile = matchMedia('(max-width: 1070px)');
  const header = document.querySelector('.header-inner');
  const nav = header.querySelector('.main-nav');
  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = 'menu-toggle';
  nav.id = 'site-nav';
  menu.setAttribute('aria-controls', nav.id);
  header.insertBefore(menu, nav);
  let open = false;
  function refreshMenu() {
    const ar = root.lang === 'ar';
    menu.textContent = open ? (ar ? 'إغلاق' : 'بستن') : (ar ? 'القائمة' : 'منو');
    menu.setAttribute('aria-label', open ? (ar ? 'إغلاق قائمة التنقل' : 'بستن منوی ناوبری') : (ar ? 'فتح قائمة التنقل' : 'بازکردن منوی ناوبری'));
    menu.setAttribute('aria-expanded', String(open));
    nav.hidden = mobile.matches && !open;
    menu.hidden = !mobile.matches;
  }
  header.dataset.menuReady = '';
  refreshMenu();
  menu.addEventListener('click', () => { open = !open; refreshMenu(); });
  mobile.addEventListener('change', () => { open = false; refreshMenu(); });
  new MutationObserver(refreshMenu).observe(root, {attributes:true, attributeFilter:['lang']});
  document.addEventListener('click', event => {
    if (open && !header.contains(event.target)) { open = false; refreshMenu(); }
  });
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open && !event.defaultPrevented && !header.querySelector('.service-nav').open) {
      open = false;
      refreshMenu();
      menu.focus();
    }
  });
  header.querySelector('.service-nav').addEventListener('keydown', event => {
    if (event.key === 'Escape' && event.target.closest('.service-nav')) event.stopPropagation();
  });

  const iraqNumber = window.MAABER_CONFIG?.iraqWhatsApp;
  if (iraqNumber && /^9647\d{9}$/.test(iraqNumber)) {
    const whatsapp = document.createElement('a');
    whatsapp.className = 'floating-whatsapp';
    whatsapp.href = `https://wa.me/${iraqNumber}?text=${encodeURIComponent('السلام عليكم، أود الاستفسار عن توريد البضائع من إيران')}`;
    whatsapp.target = '_blank';
    whatsapp.rel = 'noopener noreferrer';
    whatsapp.innerHTML = '<span aria-hidden="true">☏</span><span class="whatsapp-label"></span>';
    const label = whatsapp.querySelector('.whatsapp-label');
    const refreshWhatsapp = () => {
      const ar = root.lang === 'ar';
      label.textContent = ar ? 'واتساب' : 'واتساپ';
      whatsapp.setAttribute('aria-label', ar ? 'تواصل مع معابر عبر واتساب' : 'تماس با معابر از طریق واتساپ');
    };
    refreshWhatsapp();
    new MutationObserver(refreshWhatsapp).observe(root, {attributes:true, attributeFilter:['lang']});
    document.body.append(whatsapp);
  }

  function picker(container, controls, buttons, panels) {
    const group = container.querySelector(controls);
    const keys = [...group.querySelectorAll(buttons)];
    const items = [...container.querySelectorAll(panels)];
    let active = 0;
    function select(index, focus = false) {
      active = (index + keys.length) % keys.length;
      keys.forEach((key, i) => {
        key.setAttribute('aria-pressed', String(i === active));
        items[i].hidden = i !== active;
      });
      if (focus) keys[active].focus();
    }
    keys.forEach((key, index) => key.addEventListener('click', () => select(index)));
    group.addEventListener('keydown', event => {
      const focused = keys.indexOf(document.activeElement);
      if (focused < 0) return;
      const next = {ArrowLeft:focused + 1, ArrowRight:focused - 1, ArrowDown:focused + 1, ArrowUp:focused - 1, Home:0, End:keys.length - 1};
      if (!Object.hasOwn(next, event.key)) return;
      event.preventDefault();
      select(next[event.key], true);
    });
    group.hidden = false;
    container.dataset.enhanced = '';
    select(0);
    return delta => select(active + delta);
  }
  const flip = document.querySelector('[data-flip]');
  if (flip) {
    const advance = picker(flip,'.flip-controls','[data-flip-index]','.flip-panel');
    let start;
    const deck = flip.querySelector('.flip-deck');
    deck.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0 && !event.target.closest('a')) start = [event.pointerId,event.clientX,event.clientY];
    });
    deck.addEventListener('pointercancel', () => { start = null; });
    deck.addEventListener('pointerup', event => {
      if (start && start[0] === event.pointerId) {
        const x = event.clientX - start[1];
        const y = event.clientY - start[2];
        if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.4) advance(x > 0 ? 1 : -1);
      }
      start = null;
    });
    deck.addEventListener('dragstart', event => event.preventDefault());
  }
  const steps = document.querySelector('[data-steps]');
  if (steps) picker(steps,'.steps-chips','[data-step-index]','.steps-panel');

  const progress = document.createElement('div');
  progress.className = 'read-progress';
  progress.setAttribute('aria-hidden','true');
  document.body.append(progress);
  let queued = false;
  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      const distance = root.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${distance > 0 ? Math.min(1,Math.max(0,scrollY / distance)) : 0})`;
      queued = false;
    });
  }
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  update();
})();
