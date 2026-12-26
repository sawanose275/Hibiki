(async function () {
  'use strict';

  let currentUser = null;
  let allPlaylists = [];
  let currentPlaylist = null;
  let originalTracks = [];
  let currentTracks = [];
  let filteredTracks = [];
  let previousTracks = null;
  let currentSortType = null;
  let sortRestored = false;
  let loadRequestId = 0;
  let selectedFilteredIdx = -1;
  let isSavingPlaylist = false;

  // Virtual list configuration (handles 10,000+ tracks smoothly at 60 FPS)
  const ROW_HEIGHT = 56;
  const OVERSCAN = 10;
  let lastRenderStart = -1;
  let lastRenderEnd = -1;
  let searchTimerId = 0;

  const FALLBACK_IMG = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect fill="#162b38" width="1" height="1"/></svg>'
  );
  const TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  const screens = {
    login: document.getElementById('login-screen'),
    playlists: document.getElementById('playlists-screen'),
    organizer: document.getElementById('organizer-screen'),
  };

  const els = {
    // Login
    loginBtn: document.getElementById('login-btn'),
    configToggle: document.getElementById('config-toggle'),
    configPanel: document.getElementById('config-panel'),
    clientIdInput: document.getElementById('client-id'),
    redirectUriInput: document.getElementById('redirect-uri-input'),
    saveConfigBtn: document.getElementById('save-config-btn'),

    // Playlists
    playlistsGrid: document.getElementById('playlists-grid'),
    playlistsLoading: document.getElementById('playlists-loading'),
    playlistSearch: document.getElementById('playlist-search'),
    plViewGridBtn: document.getElementById('pl-view-grid-btn'),
    plViewListBtn: document.getElementById('pl-view-list-btn'),
    userAvatar: document.getElementById('user-avatar'),
    userName: document.getElementById('user-name'),
    logoutBtn: document.getElementById('logout-btn'),

    // Organizer
    organizerContent: document.querySelector('#organizer-screen .organizer-content'),
    tracksScroll: document.querySelector('#organizer-screen .tracks-scroll'),
    backBtn: document.getElementById('back-btn'),
    trackSearch: document.getElementById('track-search'),
    playlistCover: document.getElementById('playlist-cover'),
    playlistTitle: document.getElementById('playlist-title'),
    playlistDesc: document.getElementById('playlist-desc'),
    playlistStats: document.getElementById('playlist-stats'),
    sortSelect: document.getElementById('sort-select'),
    tracksList: document.getElementById('tracks-list'),
    tracksLoading: document.getElementById('tracks-loading'),
    organizerStatus: document.getElementById('organizer-status'),
    actionBar: document.getElementById('action-bar'),
    currentSortLabel: document.getElementById('current-sort-label'),
    undoBtn: document.getElementById('undo-btn'),
    applyBtn: document.getElementById('apply-btn'),
    userAvatar2: document.getElementById('user-avatar-2'),
    userName2: document.getElementById('user-name-2'),

    // Progress Modal
    progressModal: document.getElementById('progress-modal'),
    progressTitle: document.getElementById('progress-title'),
    progressText: document.getElementById('progress-text'),
    progressBar: document.getElementById('progress-bar'),

    // Toast
    toastContainer: document.getElementById('toast-container'),
  };

  // Virtual list DOM node (created once and reused)
  const vWindow = document.createElement('div');
  vWindow.className = 'v-window';

  function ensureVirtualContainers() {
    if (vWindow.parentNode !== els.tracksList) {
      els.tracksList.innerHTML = '';
      els.tracksList.appendChild(vWindow);
    }
  }

  function sfx(name) {
    if (typeof ThemeSound !== 'undefined') ThemeSound.play(name);
  }

  function escapeHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function safeImageUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return '';
    try {
      const parsed = new URL(url.trim());
      if (parsed.protocol === 'https:') return parsed.href;
    } catch { /* ignore */ }
    return '';
  }

  function showScreen(name) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
  }

  function setConfigOpen(open) {
    els.configToggle.classList.toggle('open', open);
    els.configPanel.classList.toggle('show', open);
    els.configToggle.setAttribute('aria-expanded', String(open));
  }

  function setUserAvatar(imgEl, url) {
    const safeUrl = safeImageUrl(url);
    if (safeUrl) {
      imgEl.src = safeUrl;
      imgEl.hidden = false;
    } else {
      imgEl.src = TRANSPARENT_PIXEL;
      imgEl.hidden = true;
    }
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const hours = Math.floor(totalSec / 3600);
    const min = Math.floor((totalSec % 3600) / 60);
    const sec = totalSec % 60;
    if (hours > 0) {
      return `${hours}:${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    }
    return `${min}:${sec.toString().padStart(2, '0')}`;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    try {
      return d.toLocaleDateString(I18n.getLocale(), { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return '—';
    }
  }

  function formatTotalDuration(tracks) {
    const totalMs = tracks.reduce((sum, t) => sum + (Number(t.duration) || 0), 0);
    const totalMin = Math.floor(totalMs / 60000);
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hours > 0) return `${hours} h ${mins} min`;
    return `${mins} min`;
  }

  function formatTrackCount(count) {
    return count === 1
      ? I18n.t('trackSingular', { count })
      : I18n.t('trackPlural', { count });
  }

  function prepareTracksMetadata(tracks) {
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      t._search = `${t.name || ''} ${t.artistName || ''} ${t.album?.name || ''}`.toLowerCase();
      t._thumb = safeImageUrl(t.album?.image) || FALLBACK_IMG;
      t._durationStr = formatDuration(t.duration);
      t._dateStr = formatDate(t.addedAt);
    }
  }

  function refreshTrackDateLabels(tracks) {
    for (let i = 0; i < tracks.length; i++) {
      tracks[i]._dateStr = formatDate(tracks[i].addedAt);
    }
  }

  function toast(message, type = 'info', soundKey = null) {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = message;
    els.toastContainer.appendChild(t);

    if (soundKey) sfx(soundKey);
    else if (type === 'error') sfx('error');

    setTimeout(() => {
      t.classList.add('out');
      setTimeout(() => t.remove(), 220);
    }, 4000);
  }

  function showProgressModal(title, text) {
    els.progressTitle.textContent = title;
    els.progressText.textContent = text;
    els.progressBar.style.width = '0%';
    els.progressModal.classList.remove('is-hidden');
  }

  function updateProgress(current, total) {
    const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
    els.progressBar.style.width = `${pct}%`;
    els.progressText.textContent = I18n.t('tracksProcessed', { current, total });
  }

  function hideProgressModal() {
    els.progressModal.classList.add('is-hidden');
  }

  function setPlaylistsViewMode(mode) {
    els.playlistsGrid.classList.toggle('view-grid', mode === 'grid');
    els.playlistsGrid.classList.toggle('view-list', mode === 'list');
    els.plViewGridBtn.classList.toggle('active', mode === 'grid');
    els.plViewGridBtn.setAttribute('aria-pressed', String(mode === 'grid'));
    els.plViewListBtn.classList.toggle('active', mode === 'list');
    els.plViewListBtn.setAttribute('aria-pressed', String(mode === 'list'));
  }

  function syncSortIndicators() {
    document.querySelectorAll('.sort-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.sort === currentSortType);
    });

    if (els.sortSelect) {
      const hasOption = Array.from(els.sortSelect.options).some(o => o.value === currentSortType);
      els.sortSelect.value = hasOption ? currentSortType : '';
    }

    document.querySelectorAll('.quick-pill').forEach(pill => {
      const k = pill.dataset.quickSort;
      const active =
        (k === 'name' && (currentSortType === 'name-asc' || currentSortType === 'name-desc')) ||
        (k === 'date' && (currentSortType === 'date-newest' || currentSortType === 'date-oldest')) ||
        (k === 'duration' && (currentSortType === 'duration-longest' || currentSortType === 'duration-shortest')) ||
        (k === 'popularity' && (currentSortType === 'popularity-desc' || currentSortType === 'popularity-asc'));
      pill.classList.toggle('active', active);
    });

    document.querySelectorAll('.col-sort-btn').forEach(btn => {
      const arrow = btn.querySelector('.col-arrow');
      if (!arrow) return;
      const col = btn.dataset.colSort;
      if (col === 'name' && currentSortType === 'name-asc') arrow.textContent = '▲';
      else if (col === 'name' && currentSortType === 'name-desc') arrow.textContent = '▼';
      else if (col === 'album' && currentSortType === 'album-asc') arrow.textContent = '▲';
      else if (col === 'album' && currentSortType === 'album-desc') arrow.textContent = '▼';
      else if (col === 'added' && currentSortType === 'added-newest') arrow.textContent = '▼';
      else if (col === 'added' && currentSortType === 'added-oldest') arrow.textContent = '▲';
      else if (col === 'duration' && currentSortType === 'duration-longest') arrow.textContent = '▼';
      else if (col === 'duration' && currentSortType === 'duration-shortest') arrow.textContent = '▲';
      else arrow.textContent = '';
    });
  }

  function clearVirtualList() {
    filteredTracks = [];
    selectedFilteredIdx = -1;
    lastRenderStart = -1;
    lastRenderEnd = -1;
    ensureVirtualContainers();
    els.tracksList.style.height = '0px';
    vWindow.style.transform = '';
    vWindow.innerHTML = '';
  }

  function resetOrganizerState() {
    loadRequestId++;
    currentPlaylist = null;
    originalTracks = [];
    currentTracks = [];
    previousTracks = null;
    currentSortType = null;
    sortRestored = false;
    els.playlistTitle.textContent = '';
    els.playlistDesc.textContent = '';
    els.playlistStats.textContent = '';
    els.trackSearch.value = '';
    els.playlistCover.src = TRANSPARENT_PIXEL;
    clearVirtualList();
    if (els.tracksScroll) els.tracksScroll.scrollTop = 0;
    if (els.organizerContent) els.organizerContent.scrollTop = 0;
    els.tracksLoading.classList.remove('show');
    els.organizerStatus.textContent = '';
    els.actionBar.classList.add('is-hidden');
    els.currentSortLabel.textContent = I18n.t('noSortApplied');
    els.undoBtn.disabled = true;
    els.applyBtn.disabled = true;
    document.title = 'Hibiki · 響';
    syncSortIndicators();
  }

  function resetAppState() {
    resetOrganizerState();
    currentUser = null;
    allPlaylists = [];
    els.playlistSearch.value = '';
    els.playlistsGrid.innerHTML = '';
    els.playlistsLoading.classList.remove('show');
    setUserAvatar(els.userAvatar, '');
    setUserAvatar(els.userAvatar2, '');
    els.userName.textContent = '';
    els.userName2.textContent = '';
  }

  function bindImageFallback(container) {
    container.querySelectorAll('img').forEach(img => {
      img.addEventListener('error', () => {
        if (img.src !== FALLBACK_IMG) img.src = FALLBACK_IMG;
      }, { once: true });
    });
  }

  function saveConfigFromInputs() {
    const id = els.clientIdInput.value.trim();
    const redirectUri = els.redirectUriInput ? els.redirectUriInput.value.trim() : '';

    if (!SpotifyAuth.isValidClientId(id)) {
      toast(I18n.t('toastInvalidClientId'), 'error');
      return false;
    }

    if (redirectUri && !SpotifyAuth.isValidRedirectUri(redirectUri)) {
      toast(I18n.t('toastInvalidRedirectUri'), 'error');
      return false;
    }

    SpotifyAuth.setClientId(id);
    if (redirectUri) {
      SpotifyAuth.setRedirectUri(redirectUri);
    } else {
      SpotifyAuth.setRedirectUri('');
      if (els.redirectUriInput) {
        els.redirectUriInput.value = SpotifyAuth.getRedirectUri();
      }
    }

    toast(I18n.t('toastConfigSaved'), 'success', 'config');
    return true;
  }

  /* ========================================================================
     VIRTUALIZED TRACK RENDERER (O(visible rows) — handles 10,000+ tracks)
     ======================================================================== */
  function renderVirtualWindow(force = false) {
    ensureVirtualContainers();
    const total = filteredTracks.length;

    if (total === 0) {
      els.tracksList.style.height = '0px';
      vWindow.style.transform = '';
      vWindow.innerHTML = '';
      lastRenderStart = -1;
      lastRenderEnd = -1;
      return;
    }

    const totalHeight = `${total * ROW_HEIGHT}px`;
    if (els.tracksList.style.height !== totalHeight) {
      els.tracksList.style.height = totalHeight;
    }

    const isMobileFlow = window.matchMedia('(max-width: 780px)').matches;
    const scrollEl = isMobileFlow ? els.organizerContent : els.tracksScroll;
    const viewRect = scrollEl ? scrollEl.getBoundingClientRect() : { top: 0, height: window.innerHeight };
    const listRect = els.tracksList.getBoundingClientRect();

    const offsetTop = Math.max(0, viewRect.top - listRect.top);
    const viewHeight = Math.max(240, viewRect.height || window.innerHeight);

    const start = Math.max(0, Math.floor(offsetTop / ROW_HEIGHT) - OVERSCAN);
    const end = Math.min(total, Math.ceil((offsetTop + viewHeight) / ROW_HEIGHT) + OVERSCAN);

    if (!force && start === lastRenderStart && end === lastRenderEnd) {
      return;
    }

    lastRenderStart = start;
    lastRenderEnd = end;

    vWindow.style.transform = `translateY(${start * ROW_HEIGHT}px)`;

    const parts = [];
    for (let i = start; i < end; i++) {
      const track = filteredTracks[i];
      const thumbUrl = track._thumb || safeImageUrl(track.album?.image) || FALLBACK_IMG;
      const dateStr = track._dateStr || formatDate(track.addedAt);
      const durStr = track._durationStr || formatDuration(track.duration);
      const selClass = i === selectedFilteredIdx ? ' selected' : '';

      parts.push(
        `<div class="track-row${selClass}" data-idx="${i}">` +
          `<span class="track-num">${i + 1}</span>` +
          `<div class="track-title-col">` +
            `<img class="track-thumb" src="${escapeHtml(thumbUrl)}" alt="" loading="lazy" decoding="async">` +
            `<div class="track-info">` +
              `<div class="track-name" title="${escapeHtml(track.name)}">${escapeHtml(track.name)}</div>` +
              `<div class="track-artist">${escapeHtml(track.artistName)}</div>` +
            `</div>` +
          `</div>` +
          `<span class="track-album-col" title="${escapeHtml(track.album.name)}">${escapeHtml(track.album.name)}</span>` +
          `<span class="track-date-col" title="${escapeHtml(dateStr)}">${escapeHtml(dateStr)}</span>` +
          `<span class="track-duration-col">${escapeHtml(durStr)}</span>` +
        `</div>`
      );
    }

    vWindow.innerHTML = parts.join('');
  }

  function scheduleVirtualRender() {
    if (screens.organizer.classList.contains('active') && filteredTracks.length > 0) {
      renderVirtualWindow(false);
    }
  }

  async function init() {
    I18n.applyDOM();

    if (els.redirectUriInput) {
      els.redirectUriInput.value = SpotifyAuth.getRedirectUri();
    }

    const savedId = SpotifyAuth.getClientId();
    if (savedId && els.clientIdInput) {
      els.clientIdInput.value = savedId;
    }

    bindEvents();

    try {
      await SpotifyAuth.handleCallback();
    } catch (err) {
      toast(err.message, 'error');
    }

    if (SpotifyAuth.isLoggedIn()) {
      await loadUserAndPlaylists();
    } else {
      showScreen('login');
    }
  }

  function bindEvents() {
    [els.userAvatar, els.userAvatar2].forEach(img => {
      img.addEventListener('error', () => { img.hidden = true; });
    });
    els.playlistCover.addEventListener('error', () => {
      if (els.playlistCover.src !== FALLBACK_IMG) els.playlistCover.src = FALLBACK_IMG;
    });

    // Event delegation for virtual track clicks & broken thumb fallbacks (1 listener for 10,000 tracks)
    els.tracksList.addEventListener('click', e => {
      const row = e.target.closest('.track-row');
      if (!row) return;
      const idx = Number(row.dataset.idx);
      if (!Number.isFinite(idx)) return;
      selectedFilteredIdx = idx;
      vWindow.querySelectorAll('.track-row.selected').forEach(el => el.classList.remove('selected'));
      row.classList.add('selected');
    });

    els.tracksList.addEventListener('error', e => {
      const img = e.target;
      if (img && img.tagName === 'IMG' && img.src !== FALLBACK_IMG) {
        img.src = FALLBACK_IMG;
      }
    }, true);

    // Virtual scroll listeners (desktop & mobile containers + viewport resize)
    if (els.tracksScroll) {
      els.tracksScroll.addEventListener('scroll', scheduleVirtualRender, { passive: true });
    }
    if (els.organizerContent) {
      els.organizerContent.addEventListener('scroll', scheduleVirtualRender, { passive: true });
    }
    window.addEventListener('resize', () => {
      if (screens.organizer.classList.contains('active') && filteredTracks.length > 0) {
        renderVirtualWindow(true);
      }
    }, { passive: true });

    // Warn before accidentally closing tab mid-save on huge playlists
    window.addEventListener('beforeunload', e => {
      if (isSavingPlaylist) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    els.loginBtn.addEventListener('click', async () => {
      try {
        const inputId = els.clientIdInput ? els.clientIdInput.value.trim() : '';
        const inputUri = els.redirectUriInput ? els.redirectUriInput.value.trim() : '';

        if (inputId) {
          if (!SpotifyAuth.isValidClientId(inputId)) {
            toast(I18n.t('toastInvalidClientId'), 'error');
            return;
          }
          SpotifyAuth.setClientId(inputId);
        }

        if (inputUri) {
          if (!SpotifyAuth.isValidRedirectUri(inputUri)) {
            toast(I18n.t('toastInvalidRedirectUri'), 'error');
            return;
          }
          SpotifyAuth.setRedirectUri(inputUri);
        }

        if (!SpotifyAuth.getClientId() && els.configPanel && !els.configPanel.classList.contains('show')) {
          setConfigOpen(true);
          els.clientIdInput.focus();
        }
        await SpotifyAuth.login();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    els.configToggle.addEventListener('click', () => {
      setConfigOpen(!els.configPanel.classList.contains('show'));
    });

    els.saveConfigBtn.addEventListener('click', saveConfigFromInputs);

    [els.clientIdInput, els.redirectUriInput].forEach(input => {
      if (!input) return;
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveConfigFromInputs();
        }
      });
    });

    els.playlistSearch.addEventListener('input', () => {
      filterPlaylists(els.playlistSearch.value.toLowerCase().trim());
    });

    els.plViewGridBtn.addEventListener('click', () => setPlaylistsViewMode('grid'));
    els.plViewListBtn.addEventListener('click', () => setPlaylistsViewMode('list'));

    // Debounced track search for 10,000-track playlists
    els.trackSearch.addEventListener('input', () => {
      clearTimeout(searchTimerId);
      searchTimerId = setTimeout(() => {
        renderFilteredTracks(true);
      }, 120);
    });

    els.logoutBtn.addEventListener('click', () => {
      SpotifyAuth.logout();
      resetAppState();
      showScreen('login');
    });

    els.backBtn.addEventListener('click', () => {
      resetOrganizerState();
      showScreen('playlists');
    });

    // 2x2 Shuffle tiles
    document.querySelectorAll('.sort-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (currentTracks.length === 0) return;
        applySortType(btn.dataset.sort);
      });
    });

    // Sort criteria dropdown
    els.sortSelect.addEventListener('change', () => {
      const val = els.sortSelect.value;
      if (!val || currentTracks.length === 0) return;
      applySortType(val);
    });

    // Quick shortcut pills
    document.querySelectorAll('.quick-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        if (currentTracks.length === 0) return;
        const k = pill.dataset.quickSort;
        let next = null;
        if (k === 'name') next = currentSortType === 'name-asc' ? 'name-desc' : 'name-asc';
        else if (k === 'date') next = currentSortType === 'date-newest' ? 'date-oldest' : 'date-newest';
        else if (k === 'duration') next = currentSortType === 'duration-longest' ? 'duration-shortest' : 'duration-longest';
        else if (k === 'popularity') next = currentSortType === 'popularity-desc' ? 'popularity-asc' : 'popularity-desc';
        if (next) applySortType(next);
      });
    });

    // Clickable column headers
    document.querySelectorAll('.col-sort-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!currentTracks.length) return;
        const col = btn.dataset.colSort;
        let next = null;
        if (col === 'name') next = currentSortType === 'name-asc' ? 'name-desc' : 'name-asc';
        else if (col === 'album') next = currentSortType === 'album-asc' ? 'album-desc' : 'album-asc';
        else if (col === 'added') next = currentSortType === 'added-newest' ? 'added-oldest' : 'added-newest';
        else if (col === 'duration') next = currentSortType === 'duration-longest' ? 'duration-shortest' : 'duration-longest';
        if (next) applySortType(next);
      });
    });

    els.undoBtn.addEventListener('click', () => {
      if (!previousTracks) return;
      currentTracks = previousTracks;
      previousTracks = null;
      currentSortType = null;
      sortRestored = true;
      renderFilteredTracks(true);
      els.undoBtn.disabled = true;
      els.currentSortLabel.textContent = I18n.t('orderRestored');
      syncSortIndicators();
      sfx('undo');
    });

    els.applyBtn.addEventListener('click', async () => {
      if (!currentPlaylist || currentTracks.length === 0 || els.applyBtn.disabled) return;

      els.applyBtn.disabled = true;
      isSavingPlaylist = true;
      try {
        showProgressModal(I18n.t('savingToSpotify'), I18n.t('preparing'));

        const uris = currentTracks.map(t => t.uri);
        await SpotifyAPI.reorderPlaylist(currentPlaylist.id, uris, (current, total) => {
          updateProgress(current, total);
        });

        hideProgressModal();

        originalTracks = [...currentTracks];
        previousTracks = null;
        els.undoBtn.disabled = true;
        toast(I18n.t('toastSavedSuccess'), 'success', 'success');
      } catch (err) {
        hideProgressModal();
        if (err.code === 'AUTH_EXPIRED') {
          resetAppState();
          showScreen('login');
          toast(err.message, 'error');
        } else if (err.status === 403 || (err.message && err.message.includes('Forbidden'))) {
          toast(I18n.t('forbiddenToast'), 'error');
        } else {
          toast(I18n.t('toastSaveError', { msg: err.message }), 'error');
        }
      } finally {
        isSavingPlaylist = false;
        els.applyBtn.disabled = currentTracks.length === 0;
      }
    });

    window.addEventListener('unboard:langchange', () => {
      if (allPlaylists.length) {
        filterPlaylists(els.playlistSearch.value.toLowerCase().trim());
      }
      if (currentPlaylist && originalTracks.length) {
        if (currentPlaylist.name) document.title = `${currentPlaylist.name} · Hibiki`;
        refreshTrackDateLabels(originalTracks);
        els.playlistStats.textContent = I18n.t('playlistStatsText', {
          count: formatTrackCount(originalTracks.length),
          duration: formatTotalDuration(originalTracks),
        });
        renderFilteredTracks(false);
      }
      if (currentSortType) {
        els.currentSortLabel.textContent = Sorters.getLabel(currentSortType);
      } else if (sortRestored) {
        els.currentSortLabel.textContent = I18n.t('orderRestored');
      }
    });
  }

  async function loadUserAndPlaylists() {
    try {
      showScreen('playlists');
      els.playlistsLoading.classList.add('show');
      els.playlistsGrid.innerHTML = '';

      currentUser = await SpotifyAPI.getMe();

      const avatarUrl = currentUser.images?.[0]?.url || '';
      setUserAvatar(els.userAvatar, avatarUrl);
      els.userName.textContent = currentUser.display_name || '';
      setUserAvatar(els.userAvatar2, avatarUrl);
      els.userName2.textContent = currentUser.display_name || '';

      allPlaylists = await SpotifyAPI.getAllMyPlaylists();
      els.playlistsLoading.classList.remove('show');
      renderPlaylists(allPlaylists);
    } catch (err) {
      els.playlistsLoading.classList.remove('show');
      toast(I18n.t('toastLoadError', { msg: err.message }), 'error');

      if (err.code === 'AUTH_EXPIRED') {
        SpotifyAuth.logout();
        resetAppState();
        showScreen('login');
      }
    }
  }

  function renderPlaylists(playlists) {
    els.playlistsGrid.innerHTML = playlists.map(pl => {
      const img = safeImageUrl(pl.images?.[0]?.url) || FALLBACK_IMG;
      const count = pl.tracks?.total ?? pl.items?.total ?? 0;
      const isMine = !currentUser || !pl.owner || pl.owner.id === currentUser.id;
      const ownerLabel = isMine
        ? ''
        : ` · ${escapeHtml(I18n.t('byOwner', { owner: pl.owner?.display_name || I18n.t('otherOwner') }))}`;
      return `
        <button type="button" class="playlist-card" data-id="${escapeHtml(pl.id)}">
          <img class="playlist-card-cover" src="${escapeHtml(img)}" alt="${escapeHtml(pl.name)}" loading="lazy">
          <span class="playlist-card-name" title="${escapeHtml(pl.name)}">${escapeHtml(pl.name)}</span>
          <span class="playlist-card-info">${escapeHtml(formatTrackCount(count))}${ownerLabel}</span>
        </button>
      `;
    }).join('');

    bindImageFallback(els.playlistsGrid);

    els.playlistsGrid.querySelectorAll('.playlist-card').forEach(card => {
      card.addEventListener('click', () => {
        const pl = allPlaylists.find(p => p.id === card.dataset.id);
        if (pl) openPlaylist(pl);
      });
    });
  }

  function filterPlaylists(query) {
    if (!query) {
      renderPlaylists(allPlaylists);
      return;
    }
    const filtered = allPlaylists.filter(pl =>
      (pl.name || '').toLowerCase().includes(query)
    );
    renderPlaylists(filtered);
  }

  async function openPlaylist(playlist) {
    resetOrganizerState();
    const reqId = ++loadRequestId;
    currentPlaylist = playlist;
    document.title = playlist.name ? `${playlist.name} · Hibiki` : 'Hibiki · 響';
    showScreen('organizer');

    els.playlistCover.src = safeImageUrl(playlist.images?.[0]?.url) || FALLBACK_IMG;
    els.playlistTitle.textContent = playlist.name || '';
    els.playlistDesc.textContent = playlist.description || '';
    els.playlistStats.textContent = I18n.t('loadingTracks');
    els.tracksLoading.classList.add('show');

    try {
      const loadedTracks = await SpotifyAPI.getAllPlaylistTracks(playlist.id, (loaded, total) => {
        if (reqId !== loadRequestId) return;
        els.playlistStats.textContent = I18n.t('loadingProgress', { loaded, total });
      });

      if (reqId !== loadRequestId) return;

      prepareTracksMetadata(loadedTracks);
      originalTracks = loadedTracks;
      currentTracks = [...originalTracks];
      els.playlistStats.textContent = I18n.t('playlistStatsText', {
        count: formatTrackCount(originalTracks.length),
        duration: formatTotalDuration(originalTracks),
      });
      els.tracksLoading.classList.remove('show');
      els.applyBtn.disabled = currentTracks.length === 0;

      renderFilteredTracks(true);
    } catch (err) {
      if (reqId !== loadRequestId) return;
      els.tracksLoading.classList.remove('show');
      if (err.code === 'AUTH_EXPIRED') {
        resetAppState();
        showScreen('login');
        toast(err.message, 'error');
      } else if (err.status === 403 || (err.message && (err.message.includes('Forbidden') || err.message.includes('403')))) {
        els.playlistStats.textContent = I18n.t('forbiddenStats');
        toast(I18n.t('forbiddenToast'), 'error');
      } else {
        els.playlistStats.textContent = I18n.t('errorPrefix', { msg: err.message });
        toast(I18n.t('toastLoadTracksError', { msg: err.message }), 'error');
      }
    }
  }

  function applySortType(type) {
    if (currentTracks.length === 0) return;

    previousTracks = [...currentTracks];
    currentSortType = type;
    sortRestored = false;

    currentTracks = Sorters.sort(type, originalTracks);

    renderFilteredTracks(true);

    els.actionBar.classList.remove('is-hidden');
    els.currentSortLabel.textContent = Sorters.getLabel(type);
    els.undoBtn.disabled = false;
    els.applyBtn.disabled = false;
    syncSortIndicators();
  }

  function renderFilteredTracks(resetScroll = false) {
    const q = (els.trackSearch.value || '').toLowerCase().trim();
    if (!q) {
      filteredTracks = currentTracks;
    } else {
      filteredTracks = currentTracks.filter(t =>
        (t._search || `${t.name || ''} ${t.artistName || ''} ${t.album?.name || ''}`.toLowerCase()).includes(q)
      );
    }

    selectedFilteredIdx = -1;
    els.organizerStatus.textContent = filteredTracks.length
      ? I18n.t('tracksCountStatus', { count: filteredTracks.length })
      : '';

    if (resetScroll && els.tracksScroll) {
      els.tracksScroll.scrollTop = 0;
    }

    renderVirtualWindow(true);
  }

  init();
})();
