
(() => {
  const config = window.HOC_GALLERY_CONFIG || {};
  const endpoint = config.endpoint || '';
  const pageSize = Number(config.pageSize || 24);
  const refreshEveryMs = Number(config.refreshEveryMs || 300000);

  const state = {
    photos: { offset: 0, loading: false, hasMore: true, items: [], active: 0 },
    videos: { offset: 0, loading: false, hasMore: true, items: [], active: 0 },
    metaads: { offset: 0, loading: false, hasMore: true, items: [], active: 0 },
    bts: { loading: false, items: [], active: 0 }
  };

  const $ = id => document.getElementById(id);

  const esc = (value = '') => String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  const configured = Boolean(endpoint && !endpoint.includes('PASTE_YOUR_'));

  // ==========================================
  // STATUS MESSAGES
  // ==========================================

  function setStatus(type, message, isError = false) {
    const statusIds = {
      photos: 'photo-status',
      videos: 'video-status',
      metaads: 'metaads-status'
    };

    const el = $(statusIds[type]);
    if (!el) return;

    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
    el.hidden = !message;
  }

  function setBTSStatus(message, isError = false) {
    const el = $('bts-status');
    if (!el) return;

    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
    el.hidden = !message;
  }

  // ==========================================
  // GOOGLE APPS SCRIPT JSONP CONNECTION
  // ==========================================

  function jsonp(params) {
    return new Promise((resolve, reject) => {
      const callbackName =
        `hocDriveCallback_${Date.now()}_${Math.random().toString(36).slice(2)}`;

      const script = document.createElement('script');
      let finished = false;

      const timeout = window.setTimeout(
        () => finish(new Error('Google Drive gallery request timed out.')),
        20000
      );

      function finish(error, data) {
        if (finished) return;

        finished = true;
        window.clearTimeout(timeout);
        delete window[callbackName];
        script.remove();

        error ? reject(error) : resolve(data);
      }

      window[callbackName] = data => {
        if (!data || data.ok !== true) {
          return finish(
            new Error(data?.error || 'Unable to load Drive files.')
          );
        }

        finish(null, data);
      };

      const query = new URLSearchParams({
        ...params,
        callback: callbackName,
        _: Date.now()
      });

      script.src =
        `${endpoint}${endpoint.includes('?') ? '&' : '?'}${query.toString()}`;

      script.onerror = () => finish(
        new Error('Could not reach the gallery service. Check the Apps Script deployment URL.')
      );

      document.head.appendChild(script);
    });
  }

  // ==========================================
  // PHOTO CARD
  // ==========================================

  function photoCard(file, index) {
    const thumb = file.thumbnailUrl || file.previewUrl || '';
    const full = file.fullUrl || file.previewUrl || thumb;
    const label = file.name || `HOC Photograph ${index + 1}`;

    return `
      <button
        class="photo-item"
        type="button"
        data-hoc-photo="${esc(full)}"
        data-hoc-alt="${esc(label)}"
        data-carousel-index="${index}"
        aria-label="Show ${esc(label)}"
      >
        <img
          loading="lazy"
          draggable="false"
          src="${esc(thumb)}"
          alt="${esc(label)}"
        >
        <span>
          ${String(index + 1).padStart(2, '0')} /
          ${esc(file.category || 'HOC PHOTOGRAPHY')}
        </span>
      </button>
    `;
  }

  // ==========================================
  // VIDEO CARD
  // ==========================================

  function videoCard(file, index) {
    const title = file.name || `HOC Video ${index + 1}`;
    const preview = file.previewUrl || '';
    const thumb = file.thumbnailUrl || '';

    return `
      <button
        class="video-card"
        type="button"
        data-hoc-video="${esc(preview)}"
        data-carousel-index="${index}"
        aria-label="Show ${esc(title)}"
      >
        <span class="video-thumb">
          ${
            thumb
              ? `<img loading="lazy" draggable="false" src="${esc(thumb)}" alt="${esc(title)}">`
              : '<span class="video-placeholder">HOC<br>VIDEO</span>'
          }
          <i>▶</i>
          <small>HOC VIDEO / ${String(index + 1).padStart(2, '0')}</small>
        </span>

        <b>${esc(title)}</b>
        <small>${esc(file.createdLabel || 'HOUSE OF CREATORS')}</small>
      </button>
    `;
  }

  // ==========================================
  // META ADS CARD
  // ==========================================

  function metaAdCard(file, index) {
    const title = file.name || `HOC Meta Ads Report ${index + 1}`;
    const isPdf =
      String(file.mimeType || '').toLowerCase() === 'application/pdf';

    const thumb = file.thumbnailUrl || '';

    const target = isPdf
      ? (file.previewUrl || file.webViewUrl || '')
      : (file.fullUrl || thumb);

    return `
      <button
        class="meta-ad-card"
        type="button"
        data-hoc-metaads="${esc(target)}"
        data-hoc-metaads-kind="${isPdf ? 'pdf' : 'image'}"
        data-carousel-index="${index}"
        aria-label="Open ${esc(title)}"
      >
        <span class="meta-ad-preview">
          ${
            thumb
              ? `<img loading="lazy" draggable="false" src="${esc(thumb)}" alt="${esc(title)}" onerror="this.style.display='none';this.nextElementSibling.hidden=false">`
              : ''
          }

          <span class="meta-ad-file" ${thumb ? 'hidden' : ''}>
            ${isPdf ? 'PDF REPORT' : 'META ADS'}
          </span>

          <i>↗</i>
        </span>

        <span class="meta-ad-caption">
          <b>META ADS PERFORMANCE</b>
          <small>${esc(file.createdLabel || 'HOC CAMPAIGN REPORT')}</small>
        </span>
      </button>
    `;
  }

  // ==========================================
  // GET CAROUSEL ELEMENTS
  // ==========================================

  function getElements(type) {
    const ids = {
      photos: ['photo-stage', 'photo-grid'],
      videos: ['video-stage', 'video-grid'],
      metaads: ['metaads-stage', 'metaads-grid']
    };

    return {
      stage: $(ids[type][0]),
      track: $(ids[type][1])
    };
  }

  // ==========================================
  // ORIGINAL THREE-CARD COVERFLOW
  // ==========================================

  function refreshCarousel(type) {
    const { stage, track } = getElements(type);

    if (!stage || !track) return;

    const cards = Array.from(track.children);
    const count = cards.length;

    if (!count) return;

    state[type].active =
      ((state[type].active % count) + count) % count;

    const activeIndex = state[type].active;

    const sideShift = Math.min(
      205,
      Math.max(145, stage.clientWidth * 0.17)
    );

    cards.forEach((card, index) => {
      let relative = (index - activeIndex + count) % count;

      if (relative > count / 2) relative -= count;

      const isActive = relative === 0;
      const isNeighbour = Math.abs(relative) === 1;
      const isVisible = isActive || isNeighbour;

      card.style.visibility = isVisible ? 'visible' : 'hidden';
      card.style.pointerEvents = isVisible ? 'auto' : 'none';
      card.style.zIndex = isActive ? '5' : '2';

      card.style.opacity = isActive
        ? '1'
        : (isNeighbour ? '0.48' : '0');

      card.style.filter = isActive
        ? 'blur(0px) brightness(1)'
        : 'blur(2.5px) brightness(.68)';

      card.style.transform = isActive
        ? 'translate(-50%, -50%) translateX(0) rotateY(0deg) scale(1)'
        : `translate(-50%, -50%) translateX(${relative * sideShift}px) rotateY(${relative * -17}deg) scale(.78)`;

      card.setAttribute('aria-hidden', isVisible ? 'false' : 'true');
      card.tabIndex = isVisible ? 0 : -1;
      card.dataset.carouselIndex = String(index);

      card.classList.toggle('is-active', isActive);
      card.classList.toggle('is-neighbour', isNeighbour);
    });
  }

  // ==========================================
  // ORIGINAL CARD CLICK EVENTS
  // ==========================================

  function bindCards(type) {
    const { track } = getElements(type);

    if (!track) return;

    track.querySelectorAll('[data-carousel-index]').forEach(card => {
      card.onclick = event => {
        const index = Number(card.dataset.carouselIndex);

        if (index !== state[type].active) {
          event.preventDefault();

          state[type].active = index;
          refreshCarousel(type);

          return;
        }

        if (type === 'photos') {
          window.HOCGalleryUI?.openPhoto(
            card.dataset.hocPhoto,
            card.dataset.hocAlt
          );

        } else if (type === 'videos' && card.dataset.hocVideo) {
          window.HOCGalleryUI?.openDriveVideo(
            card.dataset.hocVideo
          );

        } else if (type === 'metaads' && card.dataset.hocMetaads) {
          if (card.dataset.hocMetaadsKind === 'pdf') {
            window.HOCGalleryUI?.openDriveVideo(
              card.dataset.hocMetaads
            );
          } else {
            window.HOCGalleryUI?.openPhoto(
              card.dataset.hocMetaads,
              card.querySelector('img')?.alt || 'HOC Meta Ads report'
            );
          }
        }
      };
    });
  }

  // ==========================================
  // LOAD PHOTOS / VIDEOS / META ADS
  // ==========================================

  async function loadType(type, reset = false) {
    const s = state[type];

    if (!configured) {
      setStatus(
        type,
        'Add the deployed Apps Script Web App URL in js/config.js to display your Google Drive uploads.'
      );
      return;
    }

    if (s.loading || (!reset && !s.hasMore)) return;

    if (reset) {
      s.offset = 0;
      s.items = [];
      s.hasMore = true;
      s.active = 0;
    }

    s.loading = true;

    setStatus(
      type,
      reset
        ? `Loading ${type} from Google Drive…`
        : 'Loading more…'
    );

    try {
      const data = await jsonp({
        type,
        offset: s.offset,
        limit: pageSize
      });

      const items = Array.isArray(data.files) ? data.files : [];

      s.items = reset
        ? items
        : s.items.concat(items);

      s.offset += items.length;
      s.hasMore = Boolean(data.hasMore);

      const { track } = getElements(type);

      const renderCard =
        type === 'photos'
          ? photoCard
          : type === 'videos'
            ? videoCard
            : metaAdCard;

      if (track) {
        track.innerHTML = s.items
          .map((file, index) => renderCard(file, index))
          .join('');
      }

      const uploadHint =
        type === 'photos'
          ? 'JPG, PNG or WEBP images'
          : type === 'videos'
            ? 'MP4 videos'
            : 'report screenshots or PDF files';

      setStatus(
        type,
        s.items.length
          ? ''
          : `No ${type === 'metaads' ? 'Meta Ads reports' : type} found yet. Upload ${uploadHint} to the connected Google Drive folder.`
      );

      const moreIds = {
        photos: 'photo-load-more',
        videos: 'video-load-more',
        metaads: 'metaads-load-more'
      };

      const more = $(moreIds[type]);

      if (more) {
        more.hidden = !s.hasMore || !s.items.length;
      }

      bindCards(type);
      refreshCarousel(type);

      if (track) {
        window.HOCGalleryUI?.observeReveals(track);
      }

    } catch (error) {
      setStatus(
        type,
        `${error.message} Confirm that the latest Apps Script version is deployed for anyone and all three Drive folders are accessible.`,
        true
      );

      const moreIds = {
        photos: 'photo-load-more',
        videos: 'video-load-more',
        metaads: 'metaads-load-more'
      };

      const more = $(moreIds[type]);

      if (more) more.hidden = true;

    } finally {
      s.loading = false;
    }
  }

  // ==========================================
  // BTS GOOGLE DRIVE GALLERY - 3D COVERFLOW
  // ==========================================

  const btsViewport = $('bts-viewport');
  const btsTrack = $('bts-track');

  function refreshBTSCarousel() {
    if (!btsViewport || !btsTrack) return;

    const cards = Array.from(btsTrack.querySelectorAll('.bts-card'));
    const count = cards.length;

    if (!count) return;

    state.bts.active =
      ((state.bts.active % count) + count) % count;

    const activeIndex = state.bts.active;

    const sideShift = Math.min(
      205,
      Math.max(145, btsViewport.clientWidth * 0.17)
    );

    cards.forEach((card, index) => {
      let relative = (index - activeIndex + count) % count;

      if (relative > count / 2) relative -= count;

      const isActive = relative === 0;
      const isNeighbour = Math.abs(relative) === 1;
      const isVisible = isActive || isNeighbour;

      card.style.visibility = isVisible ? 'visible' : 'hidden';
      card.style.pointerEvents = isVisible ? 'auto' : 'none';
      card.style.zIndex = isActive ? '5' : '2';

      card.style.opacity = isActive
        ? '1'
        : (isNeighbour ? '0.48' : '0');

      card.style.filter = isActive
        ? 'blur(0px) brightness(1)'
        : 'blur(2.5px) brightness(.68)';

      card.style.transform = isActive
        ? 'translate(-50%, -50%) translateX(0) rotateY(0deg) scale(1)'
        : `translate(-50%, -50%) translateX(${relative * sideShift}px) rotateY(${relative * -17}deg) scale(.78)`;

      card.setAttribute('aria-hidden', isVisible ? 'false' : 'true');
      card.classList.toggle('is-active', isActive);
      card.classList.toggle('is-neighbour', isNeighbour);

      const button = card.querySelector('.bts-card-open');

      if (button) {
        button.tabIndex = isVisible ? 0 : -1;
        button.setAttribute(
          'aria-label',
          isActive
            ? 'Open behind-the-scenes media'
            : 'Show this behind-the-scenes media'
        );
      }
    });
  }

  function moveBTS(direction) {
    const count = state.bts.items.length;

    if (count < 2) return;

    state.bts.active =
      (state.bts.active + direction + count) % count;

    refreshBTSCarousel();
  }

  async function loadBTS() {
    if (!configured || !btsTrack) {
      setBTSStatus(
        'BTS gallery configuration or HTML elements are missing.',
        true
      );
      return;
    }

    if (state.bts.loading) return;

    state.bts.loading = true;

    setBTSStatus('Loading behind-the-scenes photos and videos…');

    try {
      const data = await jsonp({
        type: 'bts',
        offset: 0,
        limit: pageSize
      });

      const files = Array.isArray(data.files)
        ? data.files
        : [];

      state.bts.items = files;
      state.bts.active = 0;

      if (!files.length) {
        btsTrack.innerHTML = '';

        setBTSStatus(
          'No behind-the-scenes photos or videos found. Upload files to your connected BTS Google Drive folder.'
        );

        return;
      }

      btsTrack.innerHTML = files.map((file, index) => {
        const isVideo =
          file.mediaType === 'video' ||
          String(file.mimeType || '').startsWith('video/');

        const title =
          file.name || `HOC BTS ${index + 1}`;

        const thumbnail =
          file.thumbnailUrl || '';

        const preview =
          file.previewUrl || '';

        const full =
          file.fullUrl || preview || thumbnail;

        const date =
          file.createdLabel || 'HOUSE OF CREATORS';

        return `
          <article
            class="bts-card"
            data-carousel-index="${index}"
          >
            <button
              class="bts-card-open"
              type="button"
              data-bts-type="${isVideo ? 'video' : 'image'}"
              data-bts-full="${esc(full)}"
              data-bts-preview="${esc(preview)}"
              data-bts-title="${esc(title)}"
              aria-label="Open behind-the-scenes media"
            >
              <span class="bts-card-media">
                ${
                  thumbnail
                    ? `<img
                        src="${esc(thumbnail)}"
                        alt="${esc(isVideo ? 'Behind the scenes video' : 'Behind the scenes photo')}"
                        loading="lazy"
                        draggable="false"
                        onerror="this.style.display='none'"
                      >`
                    : '<span class="bts-media-placeholder">HOC</span>'
                }

                ${
                  isVideo
                    ? '<span class="bts-play-icon">▶</span>'
                    : ''
                }

                <span class="bts-type-label">
                  ${isVideo ? 'VIDEO' : 'PHOTO'} / BEHIND THE SCENES
                </span>
              </span>

              <span class="bts-card-caption">
                <b>${isVideo ? 'BEHIND THE SCENES VIDEO' : 'BEHIND THE SCENES PHOTO'}</b>
                <small>${esc(date)}</small>
              </span>
            </button>
          </article>
        `;
      }).join('');

      setBTSStatus('');

      refreshBTSCarousel();

      window.HOCGalleryUI?.observeReveals(btsTrack);

    } catch (error) {
      setBTSStatus(
        `Unable to load BTS gallery: ${error.message}`,
        true
      );

    } finally {
      state.bts.loading = false;
    }
  }

  // ==========================================
  // BTS IMAGE / VIDEO OPENING
  // ==========================================

  // Side card click: bring it to the centre.
  // Centre card click: open its image or video.

  btsTrack?.addEventListener('click', event => {
    const button = event.target.closest('.bts-card-open');

    if (!button) return;

    const card = button.closest('.bts-card');

    if (!card) return;

    const index = Number(card.dataset.carouselIndex || 0);

    if (index !== state.bts.active) {
      state.bts.active = index;
      refreshBTSCarousel();
      return;
    }

    const type = button.dataset.btsType;

    if (type === 'video') {
      if (button.dataset.btsPreview) {
        window.HOCGalleryUI?.openDriveVideo(
          button.dataset.btsPreview
        );
      }

    } else {
      if (button.dataset.btsFull) {
        window.HOCGalleryUI?.openPhoto(
          button.dataset.btsFull,
          button.dataset.btsTitle || 'HOC Behind The Scenes'
        );
      }
    }
  });

  // ==========================================
  // BTS PREVIOUS / NEXT CONTROLS
  // ==========================================

  $('bts-prev')?.addEventListener('click', () => {
    moveBTS(-1);
  });

  $('bts-next')?.addEventListener('click', () => {
    moveBTS(1);
  });

  // ==========================================
  // BTS SWIPE SUPPORT
  // ==========================================

  if (btsViewport) {
    let btsStartX = 0;
    let btsStartY = 0;
    let btsPointerId = null;
    let btsSuppressClick = false;

    btsViewport.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }

      btsStartX = event.clientX;
      btsStartY = event.clientY;
      btsPointerId = event.pointerId;

      btsViewport.classList.add('is-dragging');
    });

    btsViewport.addEventListener('pointerup', event => {
      if (btsPointerId !== event.pointerId) return;

      const dx = event.clientX - btsStartX;
      const dy = event.clientY - btsStartY;

      btsPointerId = null;

      btsViewport.classList.remove('is-dragging');

      if (
        Math.abs(dx) > 42 &&
        Math.abs(dx) > Math.abs(dy) * 1.15
      ) {
        moveBTS(dx < 0 ? 1 : -1);

        btsSuppressClick = true;

        window.setTimeout(() => {
          btsSuppressClick = false;
        }, 220);
      }
    });

    btsViewport.addEventListener('pointercancel', () => {
      btsPointerId = null;
      btsViewport.classList.remove('is-dragging');
    });

    btsViewport.addEventListener('click', event => {
      if (btsSuppressClick) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }

  // ==========================================
  // ORIGINAL CAROUSEL NAVIGATION
  // ==========================================

  function moveCarousel(type, direction) {
    const count = state[type].items.length;

    if (count < 2) return;

    state[type].active =
      (state[type].active + direction + count) % count;

    refreshCarousel(type);
  }

  $('photo-prev')?.addEventListener('click', () => {
    moveCarousel('photos', -1);
  });

  $('photo-next')?.addEventListener('click', () => {
    moveCarousel('photos', 1);
  });

  $('video-prev')?.addEventListener('click', () => {
    moveCarousel('videos', -1);
  });

  $('video-next')?.addEventListener('click', () => {
    moveCarousel('videos', 1);
  });

  $('photo-load-more')?.addEventListener('click', () => {
    loadType('photos');
  });

  $('video-load-more')?.addEventListener('click', () => {
    loadType('videos');
  });

  $('metaads-prev')?.addEventListener('click', () => {
    moveCarousel('metaads', -1);
  });

  $('metaads-next')?.addEventListener('click', () => {
    moveCarousel('metaads', 1);
  });

  $('metaads-load-more')?.addEventListener('click', () => {
    loadType('metaads');
  });

  // ==========================================
  // ORIGINAL SWIPE SUPPORT
  // ==========================================

  function bindSwipe(type) {
    const { stage } = getElements(type);

    if (!stage) return;

    let startX = 0;
    let startY = 0;
    let pointerId = null;
    let suppressClick = false;

    stage.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) {
        return;
      }

      startX = event.clientX;
      startY = event.clientY;
      pointerId = event.pointerId;

      stage.classList.add('is-dragging');
    });

    stage.addEventListener('pointerup', event => {
      if (pointerId !== event.pointerId) return;

      const dx = event.clientX - startX;
      const dy = event.clientY - startY;

      stage.classList.remove('is-dragging');
      pointerId = null;

      if (
        Math.abs(dx) > 42 &&
        Math.abs(dx) > Math.abs(dy) * 1.15
      ) {
        moveCarousel(type, dx < 0 ? 1 : -1);

        suppressClick = true;

        window.setTimeout(() => {
          suppressClick = false;
        }, 220);
      }
    });

    stage.addEventListener('pointercancel', () => {
      pointerId = null;
      stage.classList.remove('is-dragging');
    });

    stage.addEventListener('click', event => {
      if (suppressClick) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }

  bindSwipe('photos');
  bindSwipe('videos');
  bindSwipe('metaads');

  // ==========================================
  // WINDOW RESIZE
  // ==========================================

  window.addEventListener('resize', () => {
    refreshCarousel('photos');
    refreshCarousel('videos');
    refreshCarousel('metaads');
    refreshBTSCarousel();
  }, { passive: true });

  // ==========================================
  // INITIAL GALLERY LOADING
  // ==========================================

  loadType('photos', true);
  loadType('videos', true);
  loadType('metaads', true);
  loadBTS();

  // ==========================================
  // AUTOMATIC REFRESH EVERY 5 MINUTES
  // ==========================================

  if (configured) {
    window.setInterval(() => {
      loadType('photos', true);
      loadType('videos', true);
      loadType('metaads', true);
      loadBTS();
    }, refreshEveryMs);
  }

})();
