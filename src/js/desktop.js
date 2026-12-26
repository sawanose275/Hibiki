(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const langMenu = $('#lang-menu');
  const infoModal = $('#info-modal');
  const infoTitle = $('#info-title');
  const infoIcon = $('#info-icon');
  const infoText = $('#info-text');

  let activeLangBtn = null;

  function createLangRow(labelNode, isSelected, onClick) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'lang-item' + (isSelected ? ' selected' : '');
    row.setAttribute('role', 'menuitemradio');
    row.setAttribute('aria-checked', String(isSelected));

    const check = document.createElement('span');
    check.setAttribute('aria-hidden', 'true');
    check.textContent = isSelected ? '✓' : '';

    row.appendChild(labelNode);
    row.appendChild(check);
    row.addEventListener('click', onClick);
    return row;
  }

  function updateLangTriggers() {
    const badge = I18n.getBadge();
    const tip = I18n.t('langBtnTip', { lang: I18n.getNativeName() });
    $$('[data-lang-trigger]').forEach(btn => {
      btn.textContent = badge;
      btn.title = tip;
    });
  }

  function renderLanguageMenu() {
    const pref = I18n.getPreference();
    const detected = I18n.getDetectedLang();

    updateLangTriggers();
    langMenu.innerHTML = '';

    const autoLabel = document.createElement('span');
    autoLabel.textContent = I18n.t('langAuto', { lang: I18n.getNativeName(detected) });
    langMenu.appendChild(createLangRow(autoLabel, pref === 'auto', () => {
      I18n.setLang('auto');
      closeLangMenu();
    }));

    const sep = document.createElement('div');
    sep.className = 'lang-sep';
    sep.setAttribute('role', 'separator');
    langMenu.appendChild(sep);

    I18n.LANGUAGES.forEach(l => {
      const wrap = document.createElement('span');
      wrap.className = 'lang-name-wrap';

      const codeSpan = document.createElement('span');
      codeSpan.className = 'lang-code';
      codeSpan.textContent = l.badge;

      const nativeSpan = document.createElement('span');
      nativeSpan.textContent = l.native;

      wrap.appendChild(codeSpan);
      wrap.appendChild(nativeSpan);

      langMenu.appendChild(createLangRow(wrap, pref === l.code, () => {
        I18n.setLang(l.code);
        closeLangMenu();
      }));
    });
  }

  function closeLangMenu() {
    langMenu.classList.remove('open');
    $$('[data-lang-trigger]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    activeLangBtn = null;
  }

  function openLangMenu(triggerBtn) {
    renderLanguageMenu();
    const rect = triggerBtn.getBoundingClientRect();
    const menuW = 190;
    const menuH = Math.min(320, window.innerHeight - 24);

    const left = Math.min(Math.max(10, rect.right - menuW), window.innerWidth - menuW - 10);
    const openUp = rect.bottom + menuH + 12 > window.innerHeight;
    const top = openUp
      ? Math.max(10, rect.top - menuH - 8)
      : Math.min(window.innerHeight - menuH - 10, rect.bottom + 8);

    langMenu.style.left = `${Math.round(left)}px`;
    langMenu.style.top = `${Math.round(top)}px`;
    langMenu.classList.add('open');
    triggerBtn.setAttribute('aria-expanded', 'true');
    activeLangBtn = triggerBtn;
  }

  $$('[data-lang-trigger]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (langMenu.classList.contains('open') && activeLangBtn === btn) {
        closeLangMenu();
      } else {
        openLangMenu(btn);
      }
    });
  });

  function showInfo(title, iconSrc, html) {
    infoTitle.textContent = title;
    infoIcon.src = iconSrc;
    infoText.innerHTML = html;
    infoModal.classList.remove('is-hidden');
    $('#info-ok').focus();
  }

  function hideInfo() {
    if (infoModal.classList.contains('is-hidden')) return;
    infoModal.classList.add('is-hidden');
  }

  $('#info-ok').addEventListener('click', hideInfo);
  $('#info-close-x').addEventListener('click', hideInfo);
  infoModal.addEventListener('click', e => {
    if (e.target === infoModal) hideInfo();
  });

  function handleCommand(cmd) {
    switch (cmd) {
      case 'about':
        showInfo(I18n.t('aboutTitle'), 'assets/icons/aero/info.ico', I18n.t('aboutHtml'));
        break;
      case 'help':
        showInfo(I18n.t('helpTitle'), 'assets/icons/aero/help.ico', I18n.t('helpHtml'));
        break;
      case 'themes':
        if (typeof ThemeSound !== 'undefined') ThemeSound.openModal();
        break;
    }
  }

  $$('[data-menu]').forEach(item => {
    item.addEventListener('click', () => handleCommand(item.dataset.menu));
  });

  document.addEventListener('click', e => {
    if (!langMenu.contains(e.target) && !e.target.closest('[data-lang-trigger]')) {
      closeLangMenu();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeLangMenu();
      hideInfo();
      if (typeof ThemeSound !== 'undefined') ThemeSound.closeModal();
    }
  });

  window.addEventListener('resize', closeLangMenu);

  window.addEventListener('unboard:langchange', () => {
    updateLangTriggers();
  });

  updateLangTriggers();
})();
