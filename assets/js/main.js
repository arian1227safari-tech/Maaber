(() => {
  'use strict';

  // Only the language preference is stored. Form values live in the current DOM.
  const byId = id => document.getElementById(id);
  const root = document.documentElement;
  const languageKey = 'maaber-language';
  const languages = document.querySelector('.languages');
  const switchers = document.querySelectorAll('[data-lang]');
  const messages = window.MAABER_MESSAGES;
  let language = root.lang === 'ar' ? 'ar' : 'fa';

  const translatable = [
    ['[data-ar]', 'textContent', 'ar'],
    ['[data-ar-alt]', 'alt', 'arAlt'],
    ['[data-ar-content]', 'content', 'arContent'],
    ['[data-ar-label]', 'aria-label', 'arLabel']
  ].flatMap(([selector, property, source]) => [...document.querySelectorAll(selector)].map(el => ({
    el, property, ar: el.dataset[source], fa: property === 'textContent'
      ? (el.dataset.fa || el.textContent)
      : property === 'content'
        ? (el.dataset.faContent || el.getAttribute(property))
        : property === 'alt'
          ? (el.dataset.faAlt || el.getAttribute(property))
          : property === 'aria-label'
            ? (el.dataset.faLabel || el.getAttribute(property))
            : el.getAttribute(property)
  })));

  const iraqNumber = window.MAABER_CONFIG?.iraqWhatsApp;
  // Syntax check only. Account ownership and WhatsApp activation need a real test.
  const iraqURL = typeof iraqNumber === 'string' && /^9647\d{9}$/.test(iraqNumber)
    ? `https://wa.me/${iraqNumber}` : null;
  const contactIraq = byId('iraq-whatsapp');
  if (contactIraq && iraqURL) {
    contactIraq.href = iraqURL;
    contactIraq.hidden = false;
    byId('iraq-pending').hidden = true;
  }

  const serviceMenu = document.querySelector('.service-nav');
  serviceMenu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && serviceMenu.open) {
      serviceMenu.open = false;
      serviceMenu.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (serviceMenu.open && !serviceMenu.contains(event.target)) serviceMenu.open = false;
  });

  // Form controls are initially disabled in the HTML; enable them only once handlers are ready.
  const form = byId('request-form');
  const fields = form ? [...form.querySelectorAll('input, select, textarea')] : [];
  const preview = byId('preview');
  const message = byId('message');
  const launch = byId('open-whatsapp');
  const fallback = byId('fallback');
  const fallbackLink = byId('fallback-link');
  const destinationError = byId('whatsapp-destination-error');
  const copyStatus = byId('copy-status');
  const errors = new Map();
  let copyState = '';

  function setError(field, code) {
    const error = byId(`${field.id}-error`);
    if (code) {
      errors.set(field, code);
      field.setAttribute('aria-invalid', 'true');
      error.textContent = messages[language][code];
      error.hidden = false;
    } else {
      errors.delete(field);
      field.removeAttribute('aria-invalid');
      error.textContent = '';
      error.hidden = true;
    }
  }

  // Keep Persian/Arabic phone input readable, but validate normalized digits.
  function normalizeDigits(value) {
    return value.replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0) - 0x06F0))
      .replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0) - 0x0660));
  }

  function check(field) {
    const value = field.value.trim();
    if (field.required && !value) return 'required';
    if (field.maxLength >= 0 && value.length > field.maxLength) return 'tooLong';
    if (field.type === 'tel') {
      const normalized = normalizeDigits(value);
      if (!/^\+?[0-9 ()-]+$/.test(normalized) || !/^\d{6,15}$/.test(normalized.replace(/\D/g, ''))) return 'number';
    }
    return '';
  }

  function refreshPreview() {
    const lines = fields.flatMap(field => {
      const value = field.tagName === 'SELECT'
        ? (field.value ? field.selectedOptions[0]?.textContent : '')
        : field.value.trim();
      return value ? [`${field.labels[0].textContent}: ${value}`] : [];
    });
    // Replace any unpaired surrogate (e.g. pasted text at a maxlength boundary).
    const text = [messages[language].messageTitle, '', ...lines].join('\n')
      .replace(/([\uD800-\uDBFF][\uDC00-\uDFFF])|[\uD800-\uDFFF]/g, (part, pair) => pair || '\uFFFD');
    message.value = text;
    destinationError.textContent = iraqURL ? '' : messages[language].destination;
    destinationError.hidden = Boolean(iraqURL);
    if (iraqURL) {
      const url = `${iraqURL}?text=${encodeURIComponent(text)}`;
      launch.href = url;
      fallbackLink.href = url;
      launch.hidden = false;
      fallback.hidden = false;
    }
  }

  function setLanguage(next) {
    language = next === 'ar' ? 'ar' : 'fa';
    root.lang = language;
    root.dir = 'rtl';
    for (const entry of translatable) {
      if (entry.property === 'textContent') entry.el.textContent = entry[language];
      else entry.el.setAttribute(entry.property, entry[language]);
    }
    const titleEntry = translatable.find(entry => entry.el.tagName === 'TITLE');
    const descriptionEntry = translatable.find(entry => entry.el.matches('meta[name="description"]'));
    if (titleEntry) document.title = language === 'ar' ? titleEntry.ar : titleEntry.fa;
    if (descriptionEntry) descriptionEntry.el.content = language === 'ar' ? descriptionEntry.ar : descriptionEntry.fa;
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    if (ogTitle && titleEntry) ogTitle.content = document.title;
    if (ogDescription && descriptionEntry) ogDescription.content = descriptionEntry.el.content;
    if (ogLocale) ogLocale.content = language === 'ar' ? 'ar_IQ' : 'fa_IR';
    for (const button of switchers) button.setAttribute('aria-pressed', String(button.dataset.lang === language));
    for (const [field, code] of errors) setError(field, code);
    if (preview && !preview.hidden) {
      refreshPreview();
      copyState = '';
      copyStatus.textContent = '';
    }
  }

  for (const button of switchers) button.addEventListener('click', () => {
    setLanguage(button.dataset.lang);
    try { localStorage.setItem(languageKey, language); } catch { /* Optional preference. */ }
  });
  try {
    const arabicRoute = /^\/ar(?:\/|$)/.test(location.pathname);
    setLanguage(arabicRoute ? 'ar' : (localStorage.getItem(languageKey) || language));
  } catch { setLanguage(language); }
  languages.hidden = false;
  if (!form) return;

  const category = new URLSearchParams(location.search).get('category');
  const select = byId('category');
  if (category && [...select.options].some(option => option.value === category)) select.value = category;

  function clearPreview() {
    preview.hidden = true;
    message.value = '';
    launch.hidden = true;
    fallback.hidden = true;
    launch.removeAttribute('href');
    fallbackLink.removeAttribute('href');
    copyState = '';
    copyStatus.textContent = '';
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    clearPreview();
    let firstError;
    for (const field of fields) {
      const code = check(field);
      setError(field, code);
      if (code && !firstError) firstError = field;
    }
    if (firstError) { firstError.focus(); return; }
    refreshPreview();
    preview.hidden = false;
    if (iraqURL) {
      window.location.assign(launch.href);
    } else {
      byId('preview-title').focus();
    }
  });

  form.addEventListener('input', event => {
    if (errors.has(event.target)) setError(event.target, check(event.target));
    if (!preview.hidden) clearPreview();
  });

  byId('copy-message').addEventListener('click', async () => {
    if (preview.hidden) return;
    const text = message.value;
    try {
      await navigator.clipboard.writeText(text);
      if (!preview.hidden && message.value === text) copyState = 'copied';
    } catch {
      if (!preview.hidden && message.value === text) {
        message.focus();
        message.select();
        copyState = 'copyFailed';
      }
    }
    copyStatus.textContent = copyState ? messages[language][copyState] : '';
  });

  byId('request-fields').disabled = false;
})();
