const ThemeSound = (() => {
  'use strict';

  const BG_KEY = 'hibiki_wallpaper_id';
  const MUTE_KEY = 'unboard_sound_muted';

  const WALLPAPERS = [
    // Aurora, Glass & Abstract
    { id: 'vista-aurora.jpg',   name: 'Aurora' },
    { id: 'vista-northern.jpg', name: 'Northern Lights' },
    { id: 'xp-crystal.jpg',     name: 'Crystal' },
    { id: 'vista-velvet.jpg',   name: 'Velvet Glow' },
    { id: 'vista-emerald.jpg',  name: 'Emerald Haze' },
    { id: 'vista-cyanbeam.jpg', name: 'Cyan Beam' },
    { id: 'vista-prism.jpg',    name: 'Prism Mist' },
    { id: 'xp-ripple.jpg',      name: 'Azure Ripple' },
    { id: 'xp-vortec.jpg',      name: 'Blue Vortex' },
    { id: 'xp-peace.jpg',       name: 'Sky Mist' },
    { id: 'xp-moonflower.jpg',  name: 'Crimson Pulse' },
    { id: 'w7-bubbles.jpg',     name: 'Neon Orbs' },
    { id: 'w7-dandelion.jpg',   name: 'Dandelion Path' },
    { id: 'w98-science.jpg',    name: 'Cosmic Tracks' },

    // East Asia & Tranquil
    { id: 'win7-fuji.jpg',      name: 'Mt. Fuji Twilight' },
    { id: 'jp-torii.jpg',       name: 'Torii Fireworks' },
    { id: 'jp-sakura.jpg',      name: 'Sakura Bloom' },
    { id: 'win7-kyoto.jpg',     name: 'Kyoto Bamboo' },
    { id: 'jp-autumn.jpg',      name: 'Autumn Moss' },
    { id: 'w7-crane.jpg',       name: 'Snow Crane' },
    { id: 'w7-hanok.jpg',       name: 'Hanok Roofs' },
    { id: 'vista-koi.jpg',      name: 'Koi Pond' },
    { id: 'vista-guilin.jpg',   name: 'Misty Peaks' },

    // Retro Classics
    { id: 'w98-clouds.jpg',     name: 'Classic Clouds' },
    { id: 'w98-space.jpg',      name: 'Orbital Station' },
    { id: 'w98-circuits.jpg',   name: 'Vacuum Tubes' },
    { id: 'w98-underwater.jpg', name: 'Coral Reef' },
    { id: 'w98-mystery.jpg',    name: 'Candlelit Study' },
    { id: 'w98-nature.jpg',     name: 'Misty Woods' },
    { id: 'w98-jungle.jpg',     name: 'Rainforest' },
    { id: 'w98-travel.jpg',     name: 'Vintage Atlas' },
    { id: 'w98-davinci.jpg',    name: 'Renaissance Codex' },
    { id: 'w98-golden.jpg',     name: 'Golden Harvest' },
    { id: 'w98-retro60s.jpg',   name: 'Tie-Dye Retro' },

    // Skies, Mountains & Horizons
    { id: 'xp-bliss.jpg',       name: 'Bliss' },
    { id: 'xp-ascent.jpg',      name: 'Moonlit Peak' },
    { id: 'xp-redmoon.jpg',     name: 'Red Moon Desert' },
    { id: 'xp-radiance.jpg',    name: 'Lunar Surface' },
    { id: 'xp-azul.jpg',        name: 'Azul Coast' },
    { id: 'xp-wind.jpg',        name: 'Desert Wind' },
    { id: 'xp-stonehenge.jpg',  name: 'Stonehenge' },
    { id: 'vista-dusk.jpg',     name: 'Twilight Ridge' },
    { id: 'vista-meadow.jpg',   name: 'Sunlit Meadow' },
    { id: 'vista-alpine.jpg',   name: 'Alpine Reflection' },
    { id: 'vista-cove.jpg',     name: 'Golden Cove' },
    { id: 'w7-glacier.jpg',     name: 'Arctic Dawn' },
    { id: 'w7-coast.jpg',       name: 'Tidal Dusk' },
    { id: 'w7-canyon.jpg',      name: 'Red Canyon' },
    { id: 'win7-landscape.jpg', name: 'Sunset Valley' },
    { id: 'w7-canada.jpg',      name: 'Alpine Mirror' },
    { id: 'w7-prairie.jpg',     name: 'Prairie Sunset' },
    { id: 'w7-outback.jpg',     name: 'Outback Twilight' },
    { id: 'w7-rainbow.jpg',     name: 'River Rainbow' },

    // Nature & Botanical
    { id: 'w7-brazil.jpg',      name: 'Emerald Bay' },
    { id: 'w7-victoria.jpg',    name: 'Water Lilies' },
    { id: 'win7-waterfall.jpg', name: 'Forest Waterfall' },
    { id: 'win7-lavender.jpg',  name: 'Lavender Fields' },
    { id: 'xp-autumn.jpg',      name: 'Golden Autumn' },
    { id: 'xp-tulips.jpg',      name: 'Golden Tulips' },
    { id: 'vista-tropical.jpg', name: 'Tropical Palm' },
    { id: 'vista-grass.jpg',    name: 'Morning Grass' },
    { id: 'vista-leafbw.jpg',   name: 'Silver Leaf' },
    { id: 'w7-fronds.jpg',      name: 'Jade Fronds' },
    { id: 'win7-leaves.jpg',    name: 'Emerald Leaves' },
    { id: 'win7-nature.jpg',    name: 'Morning Dew' },
    { id: 'w7-dahlia.jpg',      name: 'Crimson Dahlia' },
    { id: 'w7-leaves-red.jpg',  name: 'Amber Canopy' },
    { id: 'xp-purple.jpg',      name: 'Violet Petal' },
    { id: 'vista-pebbles.jpg',  name: 'River Stones' },

    // Architecture & Landmarks
    { id: 'vista-city.jpg',     name: 'Noir Skyline' },
    { id: 'vista-ferry.jpg',    name: 'Monochrome Ferry' },
    { id: 'w7-seattle.jpg',     name: 'Skyline Spire' },
    { id: 'w7-archwave.jpg',    name: 'Blue Curve' },
    { id: 'w7-archdome.jpg',    name: 'Golden Arch' },
    { id: 'w7-whitecurve.jpg',  name: 'White Pavilion' },
    { id: 'w7-chrome.jpg',      name: 'Chrome Facade' },
    { id: 'w7-cinque.jpg',      name: 'Coastal Village' },
    { id: 'w7-aqueduct.jpg',    name: 'Stone Aqueduct' },
    { id: 'w7-bilbao.jpg',      name: 'Titanium Museum' },
    { id: 'w7-tower.jpg',       name: 'Harbor Tower' },
  ];

  // Audio notifications
  const AERO_SOUNDS = {
    success: 'assets/sounds/aero-save.wav',
    error:   'assets/sounds/aero-error.wav',
    undo:    'assets/sounds/aero-undo.wav',
    config:  'assets/sounds/aero-config.wav',
  };

  const audioCache = new Map();

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch { /* ignore */ }
  }

  let currentId = safeGet(BG_KEY) || 'vista-aurora.jpg';
  if (!WALLPAPERS.some(w => w.id === currentId)) currentId = 'vista-aurora.jpg';

  let muted = safeGet(MUTE_KEY) === '1';

  function getWallpaper(id = currentId) {
    return WALLPAPERS.find(w => w.id === id) || WALLPAPERS[0];
  }

  function applyWallpaper(id, persist = true) {
    const wp = getWallpaper(id);
    currentId = wp.id;
    if (persist) safeSet(BG_KEY, wp.id);

    const layer = document.getElementById('bg-layer');
    if (layer) {
      layer.style.backgroundImage = `url("assets/wallpapers/${wp.id}")`;
    }
    document.querySelectorAll('[data-wp-label]').forEach(el => {
      el.textContent = wp.name;
    });
  }

  function updateSoundUI() {
    document.querySelectorAll('[data-sound-toggle]').forEach(btn => {
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', String(muted));
    });
  }

  function toggleMute() {
    muted = !muted;
    safeSet(MUTE_KEY, muted ? '1' : '0');
    updateSoundUI();
  }

  function play(eventName) {
    if (muted) return;
    const src = AERO_SOUNDS[eventName];
    if (!src) return;
    try {
      let audio = audioCache.get(src);
      if (!audio) {
        audio = new Audio(src);
        audio.volume = 0.35;
        audioCache.set(src, audio);
      }
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch { /* ignore autoplay restrictions */ }
  }

  function renderGallery() {
    const grid = document.getElementById('wallpaper-gallery');
    if (!grid) return;
    grid.innerHTML = '';

    const activeLabel = typeof I18n !== 'undefined' ? I18n.t('activeBadge') : 'Active';
    const fragment = document.createDocumentFragment();

    WALLPAPERS.forEach(wp => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSel = wp.id === currentId;
      btn.className = 'wp-card' + (isSel ? ' selected' : '');

      const thumb = document.createElement('div');
      thumb.className = 'wp-thumb';

      const img = document.createElement('img');
      img.src = `assets/wallpapers/${wp.id}`;
      img.alt = wp.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      thumb.appendChild(img);

      if (isSel) {
        const dot = document.createElement('span');
        dot.className = 'wp-active-dot';
        dot.textContent = activeLabel;
        thumb.appendChild(dot);
      }

      const name = document.createElement('span');
      name.className = 'wp-name';
      name.textContent = wp.name;

      btn.appendChild(thumb);
      btn.appendChild(name);

      btn.addEventListener('click', () => {
        applyWallpaper(wp.id);
        renderGallery();
      });

      fragment.appendChild(btn);
    });

    grid.appendChild(fragment);
  }

  function openModal() {
    const modal = document.getElementById('themes-modal');
    if (!modal) return;
    renderGallery();
    modal.classList.remove('is-hidden');
  }

  function closeModal() {
    const modal = document.getElementById('themes-modal');
    if (!modal || modal.classList.contains('is-hidden')) return;
    modal.classList.add('is-hidden');
  }

  function init() {
    applyWallpaper(currentId, false);
    updateSoundUI();

    document.querySelectorAll('[data-sound-toggle]').forEach(btn => {
      btn.addEventListener('click', toggleMute);
    });

    const modal = document.getElementById('themes-modal');
    if (modal) {
      document.getElementById('themes-ok-btn')?.addEventListener('click', closeModal);
      document.getElementById('themes-close-x')?.addEventListener('click', closeModal);
      modal.addEventListener('click', e => {
        if (e.target === modal) closeModal();
      });
    }

    window.addEventListener('unboard:langchange', () => {
      if (!document.getElementById('themes-modal')?.classList.contains('is-hidden')) {
        renderGallery();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    play,
    openModal,
    closeModal,
    toggleMute,
    applyWallpaper,
    isMuted: () => muted,
  };
})();
