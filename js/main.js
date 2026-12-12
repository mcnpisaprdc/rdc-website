/**
 * RDC Website - MCNP & ISAP
 * JavaScript Core Interactivity
 */

const MOBILE_NAV_BREAKPOINT = 1150;
const DOWNLOADABLE_EXTENSIONS = new Set([
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'rar', 'csv', 'txt', 'rtf', '7z'
]);

// Global helper for GA4 custom event tracking
window.trackEvent = function (eventName, eventParams = {}) {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, eventParams);
    } else if (window.dataLayer && Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...eventParams });
    }
  } catch (err) {
    // Fail silently if analytics is blocked
  }
};

// Keep inline toast actions available on pages that use onclick handlers.
window.showToast = function (message, type = 'success') {
  const colors = {
    success: '#0d5c3a',
    info: '#0b3c5d',
    error: '#e11d48'
  };
  const toast = document.createElement('div');
  toast.className = 'rdc-toast';
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    left: 50%;
    z-index: 9999;
    padding: 12px 20px;
    border-radius: 8px;
    background: ${colors[type] || colors.info};
    color: #fff;
    font-size: 0.88rem;
    font-weight: 600;
    transform: translate(-50%, 20px);
    opacity: 0;
    transition: opacity 0.3s ease, transform 0.3s ease;
  `;
  document.querySelector('.rdc-toast')?.remove();
  document.body.appendChild(toast);
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translate(-50%, 0)';
  });
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translate(-50%, 20px)';
    setTimeout(() => toast.remove(), 300);
  }, 3200);
};

document.addEventListener('DOMContentLoaded', () => {
  // =========================================================================
  // Enhanced Google Analytics (GA4) Tracking Suite
  // - File Downloads (PDFs, DOCX, XLSX, etc.)
  // - Outbound Link Clicks (Facebook, external sites)
  // - Mailto & Tel Contact Clicks
  // - Key Action & UI Element Clicks
  // - Form Submissions
  // =========================================================================
  const initGlobalAnalytics = () => {
    // 1. Unified Click Tracker: Downloads, Outbound Links, Mailto/Tel, & UI Buttons
    document.addEventListener('click', (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      // --- A. Link Clicks (Downloads, Outbound, Contact) ---
      const link = target.closest('a');
      if (link && link.href) {
        const rawHref = link.getAttribute('href') || '';

        // Contact link: mailto:
        if (rawHref.startsWith('mailto:')) {
          window.trackEvent('contact_click', {
            contact_type: 'email',
            email_address: rawHref.replace(/^mailto:/i, '').split('?')[0],
            link_text: link.textContent.trim().replace(/\s+/g, ' '),
            page_location: window.location.href
          });
          return;
        }

        // Contact link: tel:
        if (rawHref.startsWith('tel:')) {
          window.trackEvent('contact_click', {
            contact_type: 'phone',
            phone_number: rawHref.replace(/^tel:/i, '').split('?')[0],
            link_text: link.textContent.trim().replace(/\s+/g, ' '),
            page_location: window.location.href
          });
          return;
        }

        // Standard Web URLs
        if (!rawHref.startsWith('javascript:') && rawHref !== '#') {
          try {
            const url = new URL(link.href, window.location.href);
            const isExternal = url.origin && url.origin !== window.location.origin;
            const filename = url.pathname.split('/').pop() || '';
            const extension = filename.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() || '';
            const isDownload = link.hasAttribute('download') || DOWNLOADABLE_EXTENSIONS.has(extension);

            // PDF & Resource Downloads
            if (isDownload) {
              window.trackEvent('file_download', {
                file_name: link.getAttribute('download') || filename,
                file_extension: extension || 'file',
                link_text: link.textContent.trim().replace(/\s+/g, ' ') || filename,
                link_url: url.href,
                page_location: window.location.href
              });
              return;
            }

            // Outbound External Links (e.g. Facebook, CHED, DOST, etc.)
            if (isExternal) {
              window.trackEvent('click', {
                link_url: url.href,
                link_domain: url.hostname,
                link_text: link.textContent.trim().replace(/\s+/g, ' '),
                outbound: true
              });
              window.trackEvent('outbound_click', {
                link_url: url.href,
                link_domain: url.hostname,
                link_text: link.textContent.trim().replace(/\s+/g, ' '),
                page_location: window.location.href
              });
              return;
            }
          } catch (e) {
            // ignore malformed URLs
          }
        }
      }

      // --- B. Click Tracking for Buttons, Modals, Tabs, Filters, & Copy Links ---
      const clickable = target.closest('button, [role="button"], .btn, .nav-link, .dropdown-link, .news-link, .tab-btn, .pill-btn, .event-pill-btn, .cal-filter-btn, .sdg-filter-btn');
      if (clickable) {
        const btnText = (clickable.getAttribute('aria-label') || clickable.getAttribute('title') || clickable.textContent || '').trim().replace(/\s+/g, ' ');
        const btnId = clickable.id || '';
        const btnClass = clickable.className || '';

        let category = 'ui_button';
        if (btnId.includes('Copy') || btnClass.includes('copy')) {
          category = 'share_copy_link';
        } else if (btnClass.includes('nav-link') || btnClass.includes('dropdown-link')) {
          category = 'navigation';
        } else if (btnClass.includes('tab-btn') || btnClass.includes('filter') || btnClass.includes('pill')) {
          category = 'tab_filter';
        } else if (btnClass.includes('print')) {
          category = 'print_action';
        } else if (btnClass.includes('modal') || clickable.getAttribute('onclick')?.includes('Modal')) {
          category = 'modal_open';
        } else if (btnClass.includes('btn') || btnClass.includes('news-link')) {
          category = 'cta_button';
        }

        if (btnText && btnText.length <= 100) {
          window.trackEvent('click', {
            click_category: category,
            click_text: btnText,
            element_id: btnId || undefined,
            element_type: clickable.tagName.toLowerCase(),
            page_location: window.location.href
          });
        }
      }
    });

    // 2. Global Form Submission Tracker
    document.addEventListener('submit', (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;

      const formId = form.id || form.getAttribute('name') || 'standard_form';
      const formName = form.getAttribute('aria-label') || form.getAttribute('name') || formId;
      const formDestination = form.getAttribute('action') || window.location.pathname;

      window.trackEvent('form_submit', {
        form_id: formId,
        form_name: formName,
        form_destination: formDestination,
        page_location: window.location.href,
        page_title: document.title
      });
    }, true);
  };

  initGlobalAnalytics();

  // 1. Mobile Menu Navigation Toggle
  const mobileToggle = document.querySelector('.mobile-toggle');
  const navMenu = document.querySelector('.nav-menu');
  const mainHeader = document.querySelector('.main-header');

  const updateMobileNavPosition = () => {
    if (mainHeader) {
      document.documentElement.style.setProperty(
        '--main-header-height',
        `${mainHeader.getBoundingClientRect().height}px`
      );
    }
  };

  updateMobileNavPosition();

  if (mobileToggle && navMenu) {
    navMenu.id ||= 'primary-navigation';
    mobileToggle.setAttribute('aria-controls', navMenu.id);
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileToggle.setAttribute('aria-label', 'Open navigation');

    const labelEl = mobileToggle.querySelector('.mobile-toggle-label');

    const setMobileNavState = (isOpen) => {
      updateMobileNavPosition();
      navMenu.classList.toggle('active', isOpen);
      document.body.classList.toggle('nav-open', isOpen);
      mobileToggle.classList.toggle('active', isOpen);
      mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      mobileToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');

      if (labelEl) {
        labelEl.textContent = isOpen ? 'Close' : 'Menu';
      } else {
        mobileToggle.textContent = isOpen ? 'Close' : 'Menu';
      }

      if (!isOpen) {
        navMenu.querySelectorAll('.nav-item.dropdown.open').forEach((item) => {
          item.classList.remove('open');
          item.querySelector('.nav-link')?.setAttribute('aria-expanded', 'false');
        });
      }
    };

    const closeMobileNav = () => setMobileNavState(false);

    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !navMenu.classList.contains('active');
      setMobileNavState(isOpen);
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= MOBILE_NAV_BREAKPOINT) {
          // If this link is not a dropdown header toggle, close the mobile drawer
          if (!link.classList.contains('nav-link') || !link.closest('.nav-item.dropdown')) {
            closeMobileNav();
          }
        }
      });
    });

    // Close mobile nav when clicking or tapping outside on backdrop or document
    const handleOutsideInteraction = (event) => {
      if (
        navMenu.classList.contains('active') &&
        !navMenu.contains(event.target) &&
        !mobileToggle.contains(event.target)
      ) {
        closeMobileNav();
      }
    };

    document.addEventListener('click', handleOutsideInteraction);
    document.addEventListener('touchend', (event) => {
      if (
        navMenu.classList.contains('active') &&
        !navMenu.contains(event.target) &&
        !mobileToggle.contains(event.target)
      ) {
        closeMobileNav();
      }
    }, { passive: true });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navMenu.classList.contains('active')) {
        closeMobileNav();
        mobileToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      updateMobileNavPosition();
      if (window.innerWidth > MOBILE_NAV_BREAKPOINT) closeMobileNav();
    });
  } else {
    window.addEventListener('resize', updateMobileNavPosition);
  }

  // 2. Mobile & Touch Dropdown Toggle (Accordion on small screens + tap-to-open on touch devices)
  const dropdownItems = document.querySelectorAll('.nav-item.dropdown');
  const isTouchInput = () =>
    window.innerWidth <= MOBILE_NAV_BREAKPOINT ||
    (window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches);

  dropdownItems.forEach((item) => {
    const link = item.querySelector('.nav-link');
    if (link) {
      link.setAttribute('aria-haspopup', 'true');
      link.setAttribute('aria-expanded', 'false');
      if (item.matches('.nav-item-news, .nav-item-rdc')) {
        const updateExpanded = () => {
          if (!isTouchInput()) {
            link.setAttribute('aria-expanded', String(item.matches(':hover') || item.contains(document.activeElement)));
          }
        };
        item.addEventListener('mouseenter', updateExpanded);
        item.addEventListener('mouseleave', updateExpanded);
        item.addEventListener('focusin', updateExpanded);
        item.addEventListener('focusout', () => requestAnimationFrame(updateExpanded));
      }
      link.addEventListener('click', (e) => {
        if (isTouchInput()) {
          // On touch/mobile: first tap opens dropdown; second tap on an already-open desktop touch item navigates
          const isAlreadyOpen = item.classList.contains('open');
          if (window.innerWidth <= MOBILE_NAV_BREAKPOINT || !isAlreadyOpen) {
            e.preventDefault();
            item.classList.toggle('open');
            link.setAttribute('aria-expanded', String(item.classList.contains('open')));

            // Close other open dropdowns
            dropdownItems.forEach((other) => {
              if (other !== item) {
                other.classList.remove('open');
                other.querySelector('.nav-link')?.setAttribute('aria-expanded', 'false');
              }
            });
          }
        }
      });
    }
  });

  // Close open touch dropdowns when tapping outside or pressing Escape
  document.addEventListener('click', (event) => {
    dropdownItems.forEach((item) => {
      if (item.classList.contains('open') && !item.contains(event.target)) {
        item.classList.remove('open');
        item.querySelector('.nav-link')?.setAttribute('aria-expanded', 'false');
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      dropdownItems.forEach((item) => {
        if (item.classList.contains('open')) {
          item.classList.remove('open');
          const link = item.querySelector('.nav-link');
          link?.setAttribute('aria-expanded', 'false');
          link?.focus();
        }
      });
    }
  });

  // 3. Highlight Active Nav Item based on current path
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-link, .dropdown-link');

  navLinks.forEach((link) => {
    const href = link.getAttribute('data-nav-page') || link.getAttribute('href');
    if (
      href &&
      (href === currentPath ||
        (currentPath === '' && href === 'index.html') ||
        (currentPath === 'news.html' && href === 'news-events.html') ||
        (currentPath === 'resources.html' && href === 'resources-mcnp.html'))
    ) {
      link.classList.add('active');
      // If it's a dropdown link, highlight the parent nav-link too
      const parentDropdown = link.closest('.nav-item.dropdown');
      if (parentDropdown) {
        const parentLink = parentDropdown.querySelector('.nav-link');
        if (parentLink) parentLink.classList.add('active');
      }
    }
  });

  // 4. Counter Animation for Metrics
  const metricNumbers = document.querySelectorAll('.metric-number[data-target]');
  if (metricNumbers.length > 0) {
    const animateCounters = () => {
      metricNumbers.forEach((counter) => {
        const target = +counter.getAttribute('data-target');
        const count = +counter.innerText.replace(/[^0-9]/g, '') || 0;
        const increment = Math.ceil(target / 40);

        if (count < target) {
          const nextVal = Math.min(count + increment, target);
          const suffix = counter.getAttribute('data-suffix') || '';
          counter.innerText = nextVal + suffix;
          setTimeout(animateCounters, 30);
        } else {
          const suffix = counter.getAttribute('data-suffix') || '';
          counter.innerText = target + suffix;
        }
      });
    };

    // Trigger on scroll or view
    let triggered = false;
    window.addEventListener('scroll', () => {
      const metricsSection = document.querySelector('.metrics-section');
      if (metricsSection && !triggered) {
        const rect = metricsSection.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.9) {
          animateCounters();
          triggered = true;
        }
      }
    });

    // Also trigger if already in view on load
    setTimeout(() => {
      if (!triggered) {
        animateCounters();
        triggered = true;
      }
    }, 400);
  }

  // 5. Journal Tabs Filtering
  const tabBtns = document.querySelectorAll('.tab-btn[data-filter]');
  const articleCards = document.querySelectorAll('.article-card[data-journal]');

  if (tabBtns.length > 0 && articleCards.length > 0) {
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabBtns.forEach((b) => b.classList.remove('active', 'isap-active', 'admin-active'));
        if (btn.dataset.filter === 'isap') {
          btn.classList.add('isap-active');
        } else if (btn.dataset.filter === 'admin') {
          btn.classList.add('admin-active');
        } else {
          btn.classList.add('active');
        }

        const filter = btn.getAttribute('data-filter');
        articleCards.forEach((card) => {
          if (filter === 'all' || card.getAttribute('data-journal') === filter) {
            card.style.display = 'flex';
          } else {
            card.style.display = 'none';
          }
        });
      });
    });
  }

  // 6. Generic Modal Open / Close Handler
  const modalTriggers = document.querySelectorAll('[data-modal-target]');
  const modalClosers = document.querySelectorAll('[data-modal-close]');
  const modalBackdrops = document.querySelectorAll('.modal-backdrop');

  modalTriggers.forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = trigger.getAttribute('data-modal-target');
      const targetModal = document.getElementById(targetId);
      if (targetModal) {
        targetModal.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  modalClosers.forEach((closer) => {
    closer.addEventListener('click', () => {
      const modal = closer.closest('.modal-backdrop');
      if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  });

  modalBackdrops.forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  });

  // 7. Toast Notification Utility
  const legacyShowToast = function (message, type = 'success') {
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-container';
      toastContainer.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        display: flex;
        flex-direction: column;
        gap: 10px;
      `;
      document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    const bgColor = type === 'success' ? '#0d5c3a' : type === 'info' ? '#0b3c5d' : '#e11d48';
    toast.style.cssText = `
      background: ${bgColor};
      color: #fff;
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 0.88rem;
      font-weight: 600;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
      transform: translateY(20px);
      opacity: 0;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      gap: 10px;
      border-left: 4px solid #d4af37;
    `;
    toast.innerHTML = `<span></span> <div>${message}</div>`;
    toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(15px)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  };

  // ===== Global Image Lightbox Modal =====
  let lightboxEl = document.querySelector('.rdc-lightbox-overlay');
  if (!lightboxEl) {
    lightboxEl = document.createElement('div');
    lightboxEl.className = 'rdc-lightbox-overlay';
    lightboxEl.setAttribute('role', 'dialog');
    lightboxEl.setAttribute('aria-modal', 'true');
    lightboxEl.setAttribute('aria-label', 'Image preview');
    lightboxEl.innerHTML = `
      <div class="rdc-lightbox-header">
        <span class="rdc-lightbox-counter" id="rdcLightboxCounter">1 / 1 Photos</span>
        <button class="rdc-lightbox-close" id="rdcLightboxClose" type="button" aria-label="Close image preview">Close</button>
      </div>
      <button class="rdc-lightbox-nav prev" id="rdcLightboxPrev" type="button" aria-label="Previous image">Previous</button>
      <div class="rdc-lightbox-content">
        <img src="" alt="" class="rdc-lightbox-img" id="rdcLightboxImg">
      </div>
      <button class="rdc-lightbox-nav next" id="rdcLightboxNext" type="button" aria-label="Next image">Next</button>
    `;
    document.body.appendChild(lightboxEl);
  }

  let lightboxImages = [];
  let lightboxIndex = 0;
  const lbImg = document.getElementById('rdcLightboxImg');
  const lbCounter = document.getElementById('rdcLightboxCounter');
  const lbClose = document.getElementById('rdcLightboxClose');
  const lbPrev = document.getElementById('rdcLightboxPrev');
  const lbNext = document.getElementById('rdcLightboxNext');

  const updateLightbox = () => {
    if (!lightboxImages.length) return;
    const item = lightboxImages[lightboxIndex];
    lbImg.src = typeof item === 'string' ? item : item.src;
    lbImg.alt = typeof item === 'string' ? 'Enlarged photo' : (item.alt || 'Enlarged photo');
    lbCounter.textContent = `${lightboxIndex + 1} / ${lightboxImages.length} Photos`;
    if (lightboxImages.length <= 1) {
      lbPrev.style.display = 'none';
      lbNext.style.display = 'none';
    } else {
      lbPrev.style.display = 'flex';
      lbNext.style.display = 'flex';
    }
  };

  window.openLightbox = function (items, startIndex = 0) {
    if (!items || !items.length) return;
    lightboxImages = items;
    lightboxIndex = (startIndex + items.length) % items.length;
    updateLightbox();
    lightboxEl.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    lightboxEl.classList.remove('active');
    document.body.style.overflow = '';
  };

  lbClose?.addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });
  lbPrev?.addEventListener('click', (e) => {
    e.stopPropagation();
    lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
    updateLightbox();
  });
  lbNext?.addEventListener('click', (e) => {
    e.stopPropagation();
    lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
    updateLightbox();
  });
  lightboxEl?.addEventListener('click', (e) => {
    if (e.target === lightboxEl || e.target.classList.contains('rdc-lightbox-content')) {
      closeLightbox();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (!lightboxEl.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft' && lightboxImages.length > 1) {
      lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
      updateLightbox();
    }
    if (e.key === 'ArrowRight' && lightboxImages.length > 1) {
      lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
      updateLightbox();
    }
  });

  // Mobile Touch Swipe Gesture for Lightbox
  let lbTouchStartX = 0;
  let lbTouchStartY = 0;
  lightboxEl?.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      lbTouchStartX = e.touches[0].clientX;
      lbTouchStartY = e.touches[0].clientY;
    }
  }, { passive: true });

  lightboxEl?.addEventListener('touchend', (e) => {
    if (e.changedTouches.length === 1 && lightboxImages.length > 1) {
      const diffX = e.changedTouches[0].clientX - lbTouchStartX;
      const diffY = e.changedTouches[0].clientY - lbTouchStartY;
      if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX < 0) {
          lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
          updateLightbox();
        } else {
          lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
          updateLightbox();
        }
      }
    }
  }, { passive: true });

  // ===== Interactive Photo Gallery Sliders =====
  document.querySelectorAll('[data-gallery-slider]').forEach((slider) => {
    const slides = Array.from(slider.querySelectorAll('.event-gallery-slide'));
    if (!slides.length) return;
    let currentSlide = 0;
    const counterEl = slider.querySelector('.event-gallery-counter');
    const prevBtn = slider.querySelector('[data-gallery-prev]');
    const nextBtn = slider.querySelector('[data-gallery-next]');
    const fullscreenButton = slider.querySelector('[data-gallery-fullscreen]');

    // Extract image metadata
    const imgList = slides.map((slide, idx) => {
      const img = slide.querySelector('img');
      return {
        src: img ? img.getAttribute('src') : '',
        alt: img ? (img.getAttribute('alt') || `Event photo ${idx + 1}`) : `Event photo ${idx + 1}`
      };
    });

    // Auto-generate horizontal thumbnail strip if more than 1 photo exists
    let thumbstrip = slider.nextElementSibling?.classList.contains('event-gallery-thumbstrip')
      ? slider.nextElementSibling
      : null;

    if (!thumbstrip && slides.length > 1) {
      thumbstrip = document.createElement('div');
      thumbstrip.className = 'event-gallery-thumbstrip';
      thumbstrip.setAttribute('aria-label', 'Photo thumbnails');
      thumbstrip.innerHTML = imgList.map((img, idx) => `
        <button class="event-gallery-thumb${idx === 0 ? ' active' : ''}" type="button" data-thumb-idx="${idx}" aria-label="Jump to photo ${idx + 1}">
          <img src="${img.src}" alt="Thumbnail ${idx + 1}" loading="lazy">
        </button>
      `).join('');
      slider.insertAdjacentElement('afterend', thumbstrip);

      thumbstrip.querySelectorAll('.event-gallery-thumb').forEach((thumb) => {
        thumb.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetIdx = parseInt(thumb.getAttribute('data-thumb-idx'), 10);
          showSlide(targetIdx);
        });
      });
    }

    const showSlide = (index) => {
      currentSlide = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        slide.classList.toggle('active', slideIndex === currentSlide);
      });
      if (counterEl) {
        counterEl.textContent = `${currentSlide + 1} / ${slides.length} Photos`;
      }
      if (thumbstrip) {
        const thumbs = thumbstrip.querySelectorAll('.event-gallery-thumb');
        thumbs.forEach((thumb, tIdx) => {
          thumb.classList.toggle('active', tIdx === currentSlide);
        });
        const activeThumb = thumbs[currentSlide];
        if (activeThumb) {
          activeThumb.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      }
    };

    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showSlide(currentSlide - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showSlide(currentSlide + 1);
      });
    }

    // Clicking slide opens full-screen Lightbox
    slides.forEach((slide, sIdx) => {
      slide.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.openLightbox) {
          window.openLightbox(imgList, sIdx);
        }
      });
    });

    // Touch swipe support for mobile
    let touchStartX = 0;
    let touchEndX = 0;
    slider.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    slider.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchEndX - touchStartX;
      if (Math.abs(diff) > 40) {
        if (diff < 0) showSlide(currentSlide + 1);
        else showSlide(currentSlide - 1);
      }
    }, { passive: true });

    if (fullscreenButton) {
      const updateFullscreenLabel = () => {
        const isFullscreen = document.fullscreenElement === slider;
        fullscreenButton.textContent = isFullscreen ? '\u2716' : '\u26f6';
        fullscreenButton.setAttribute('aria-label', isFullscreen ? 'Exit gallery fullscreen' : 'Open gallery fullscreen');
        fullscreenButton.title = isFullscreen ? 'Exit gallery fullscreen' : 'Open gallery fullscreen';
      };

      fullscreenButton.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (document.fullscreenElement === slider) {
          await document.exitFullscreen();
        } else if (slider.requestFullscreen) {
          await slider.requestFullscreen();
        }
        updateFullscreenLabel();
      });

      document.addEventListener('fullscreenchange', updateFullscreenLabel);
    }
  });

  const sdgDetails = {
    1: ['SDG 1: No Poverty', [['Community Health Caravans', 'Free consultations, diagnostic tests, and medicines bring essential services to underserved communities.'], ['Barangay Outreach Partnerships', 'Community partners help identify families who need health, education, and social support.']]],
    2: ['SDG 2: Zero Hunger', [['Nutrition and Food Security Outreach', 'Research and community activities promote nutrition awareness and practical food-security solutions.'], ['Community Nutrition Education', 'Students and faculty share food planning and healthy-living practices with families.']]],
    3: ['SDG 3: Good Health and Well-Being', [['Alagang Dr. Guzman Health Caravans', 'MCNP health teams provide medical consultations, laboratory services, screenings, and medicines.'], ['Community Health Worker Training', 'Frontline volunteers receive training in vital signs monitoring, triage, and health reporting.'], ['Maternal and Child Health Outreach', 'Health education supports safer care for mothers, children, and vulnerable residents.']]],
    4: ['SDG 4: Quality Education', [['Research Skills and Continuing Education', 'Faculty and students build research capacity through mentoring, training, and community learning activities.'], ['Student Statistics Competitions', 'MCNP and ISAP students develop analytical and critical-thinking skills through statistics competitions.']]],
    5: ['SDG 5: Gender Equality', [['Legal Literacy and Safe Communities', 'Community workshops support gender sensitivity, rights awareness, and access to appropriate assistance.'], ['Gender Sensitivity Education', 'Research and student activities encourage respectful, inclusive, and equitable communities.']]],
    6: ['SDG 6: Clean Water and Sanitation', [['Cagayan River Water Quality Assessment', 'Research and outreach activities promote water-quality monitoring and sanitation practices.'], ['Community Waste and Sanitation Seminars', 'Residents learn practical ways to protect water sources and improve local sanitation.']]],
    7: ['SDG 7: Affordable and Clean Energy', [['Sustainable Campus Practices', 'Research encourages practical resource conservation and responsible facilities management.'], ['Energy-Efficient Learning Spaces', 'Applied projects explore responsible energy use in classrooms, laboratories, and offices.']]],
    8: ['SDG 8: Decent Work and Economic Growth', [['Skills Enhancement for Community Workers', 'Training and applied research strengthen community livelihoods and professional capabilities.'], ['Alumni Employability Research', 'Institutional research examines graduate employment, workplace readiness, and career development.']]],
    9: ['SDG 9: Industry, Innovation and Infrastructure', [['Applied Research and Technology Solutions', 'MCNP and ISAP develop evidence-based tools, systems, and innovations for institutional and community needs.'], ['Digital Infographics and Technology Projects', 'Students apply design and technology skills to communicate research and solve practical problems.']]],
    10: ['SDG 10: Reduced Inequalities', [['Inclusive Community Extension', 'Outreach programs prioritize underserved communities and broaden access to education, health, and support services.'], ['Accessible Research Communication', 'The RDC shares findings in formats that communities, students, and partner organizations can use.']]],
    11: ['SDG 11: Sustainable Cities and Communities', [['Community Development Partnerships', 'RDC collaborations support safer, healthier, and more resilient communities across Cagayan Valley.'], ['Public Safety and Barangay Research', 'Research helps partners understand community needs and strengthen local responses.']]],
    12: ['SDG 12: Responsible Consumption and Production', [['Waste Reduction and Resource Stewardship', 'Community education encourages responsible consumption, waste segregation, and sustainable practices.'], ['Laboratory Safety and Resource Management', 'Research facilities promote careful use, handling, and disposal of materials.']]],
    13: ['SDG 13: Climate Action', [['River Basin Eco-Resilience', 'Tree planting, environmental monitoring, and disaster-risk research help communities respond to climate hazards.'], ['Disaster Risk Management Education', 'Students and communities study preparedness for floods, typhoons, earthquakes, and other hazards.']]],
    14: ['SDG 14: Life Below Water', [['Waterway Protection Activities', 'Environmental stewardship supports the protection of waterways and aquatic ecosystems.'], ['River Monitoring and Community Awareness', 'Local monitoring and education encourage communities to reduce pollution entering rivers.']]],
    15: ['SDG 15: Life on Land', [['Cagayan Riverbank Reforestation', 'Faculty and students participate in native tree planting and local ecological conservation.'], ['Biodiversity and Local Land-Use Research', 'Research supports the protection of habitats and responsible development in Cagayan.']]],
    16: ['SDG 16: Peace, Justice and Strong Institutions', [['Legal Literacy and Crime Prevention Clinics', 'ISAP-led activities promote public safety, rights awareness, dispute mediation, and community trust.'], ['Research and Institutional Ethics', 'Evidence-based research and ethical review strengthen responsible institutions and public confidence.']]],
    17: ['SDG 17: Partnerships for the Goals', [['MCNP-ISAP Research Collaborations', 'The RDC works with schools, government offices, communities, and partner organizations to expand research impact.'], ['CBCP-UST Collaborative Project', 'The RDC participated in a collaborative research project with the Catholic Bishops’ Conference of the Philippines and UST.'], ['Regional Data Festival Participation', 'Faculty and students share research, statistics, and innovation with partner institutions.']]]
  };

  const initCardSlider = (slider) => {
    const slides = Array.from(slider.querySelectorAll('.sdg-card-slide'));
    const prevButton = slider.querySelector('.sdg-card-prev');
    const nextButton = slider.querySelector('.sdg-card-next');

    if (!slides.length) return;

    let currentIndex = 0;
    const showSlide = (index) => {
      currentIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        slide.classList.toggle('active', slideIndex === currentIndex);
      });
    };

    prevButton?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      showSlide(currentIndex - 1);
    });

    nextButton?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      showSlide(currentIndex + 1);
    });

    showSlide(0);
  };

  const sdgModal = document.querySelector('[data-sdg-modal]');
  if (sdgModal) {
    const modalGallery = sdgModal.querySelector('[data-sdg-modal-gallery]');
    const modalLink = sdgModal.querySelector('[data-sdg-modal-link]');
    const modalEvents = sdgModal.querySelector('[data-sdg-modal-events]');
    let currentSlide = 0;
    let currentImages = [];

    const renderModalGallery = (goalNumber) => {
      currentImages = [`assets/E%20SDG%20Icons%20WEB/E-WEB-Goal-${String(goalNumber).padStart(2, '0')}.png`];
      currentSlide = 0;

      modalGallery.innerHTML = `
        <div class="sdg-card-slider" aria-live="polite">
          <div class="sdg-slider-track">
            ${currentImages.map((src, index) => `
              <div class="sdg-slider-slide ${index === 0 ? 'active' : ''}" data-sdg-slide-index="${index}">
                <img src="${src}" alt="SDG ${goalNumber} icon">
              </div>
            `).join('')}
          </div>
          ${currentImages.length > 1 ? `
            <button class="sdg-slider-arrow sdg-slider-prev" type="button" aria-label="Previous image">Previous</button>
            <button class="sdg-slider-arrow sdg-slider-next" type="button" aria-label="Next image">Next</button>
            <div class="sdg-slider-dots">
              ${currentImages.map((_, index) => `
                <button class="sdg-slider-dot ${index === 0 ? 'active' : ''}" type="button" data-sdg-dot-index="${index}" aria-label="Go to image ${index + 1}"></button>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;

      if (currentImages.length > 1) {
        modalGallery.querySelector('.sdg-slider-prev')?.addEventListener('click', () => goToSlide(currentSlide - 1));
        modalGallery.querySelector('.sdg-slider-next')?.addEventListener('click', () => goToSlide(currentSlide + 1));
        modalGallery.querySelectorAll('.sdg-slider-dot').forEach((dot) => {
          dot.addEventListener('click', () => goToSlide(Number(dot.getAttribute('data-sdg-dot-index'))));
        });
      }
    };

    const goToSlide = (index) => {
      if (!currentImages.length) return;
      currentSlide = (index + currentImages.length) % currentImages.length;
      modalGallery.querySelectorAll('[data-sdg-slide-index]').forEach((slide) => {
        slide.classList.toggle('active', Number(slide.getAttribute('data-sdg-slide-index')) === currentSlide);
      });
      modalGallery.querySelectorAll('.sdg-slider-dot').forEach((dot, dotIndex) => {
        dot.classList.toggle('active', dotIndex === currentSlide);
      });
    };

    const closeModal = () => {
      sdgModal.classList.remove('active');
      document.body.style.overflow = '';
      currentSlide = 0;
    };

    document.querySelectorAll('[data-sdg-card]').forEach((card) => {
      card.addEventListener('click', (event) => {
        if (event.target.closest('a')) return;

        const goal = card.getAttribute('data-goal');
        const detail = sdgDetails[goal];

        renderModalGallery(goal);

        modalLink.textContent = detail[0];
        modalEvents.innerHTML = detail[1].map(([eventTitle, description]) => `
          <article class="sdg-event-item">
            <h4><a href="news-events.html#event-highlights-title">${eventTitle}</a></h4>
            <p>${description}</p>
          </article>
        `).join('');

        sdgModal.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    });

    sdgModal.querySelector('[data-sdg-close]').addEventListener('click', closeModal);
    sdgModal.addEventListener('click', (event) => {
      if (event.target === sdgModal) closeModal();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && sdgModal.classList.contains('active')) closeModal();
      if (sdgModal.classList.contains('active') && event.key === 'ArrowLeft') goToSlide(currentSlide - 1);
      if (sdgModal.classList.contains('active') && event.key === 'ArrowRight') goToSlide(currentSlide + 1);
    });
  }

  // 8. Contact Form Handler
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      window.showToast('Thank you for your message. The RDC secretariat will respond shortly.', 'info');
      contactForm.reset();
    });
  }
});

// 9. SDG Interactive Showcase Filter
window.filterSDG = function (type, btn) {
  document.querySelectorAll('.sdg-filter-btn').forEach((b) => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const cards = document.querySelectorAll('.sdg-goal-card:not(.sdg-goal-cta), .sdg-tile');
  cards.forEach((card) => {
    const count = parseInt(card.getAttribute('data-events') || '0', 10);
    if (type === 'active') {
      if (count === 0) {
        card.classList.add('dimmed');
      } else {
        card.classList.remove('dimmed');
      }
    } else {
      card.classList.remove('dimmed');
    }
  });
};

// 10. RDC SOP Stage Accordion Toggle (Expand / Collapse All)
window.toggleAllSop = function (expand) {
  const stages = document.querySelectorAll('.rdc-sop-stage');
  stages.forEach((stage) => {
    if (expand) {
      stage.setAttribute('open', '');
    } else {
      stage.removeAttribute('open');
    }
  });
};

/* ==========================================================================
   11. INNOVATES RESEARCH AGENDA INTERACTIVITY (MODAL & TABS)
   Priority Areas, Strategic Focus, Expected Outcomes & Subtopics
   Medical Colleges of Northern Philippines & International School of Asia and the Pacific
   ========================================================================== */
window.agendaData = {
  "inspire": {
    "key": "inspire",
    "letter": "I",
    "name": "INSPIRE",
    "title": "INSPIRE: Culture, Capability, and Engagement",
    "subtitle": "This strategic area promotes a culture in which members of the academic community are empowered to learn, lead, collaborate, innovate, and contribute meaningfully to institutional goals. It addresses professional development, participation, recognition, mentoring, motivation, and the conditions that enable people to perform and grow.",
    "description": "This strategic area promotes a culture in which members of the academic community are empowered to learn, lead, collaborate, innovate, and contribute meaningfully to institutional goals. It addresses professional development, participation, recognition, mentoring, motivation, and the conditions that enable people to perform and grow.",
    "focus": "Develop competent, motivated, value-driven, and actively engaged learners, faculty members, employees, and institutional leaders.",
    "expectedOutcomes": [
      "Increased participation and engagement among learners and employees.",
      "Improved professional, leadership, digital, and interpersonal competencies.",
      "Stronger mentoring, recognition, career development, and succession systems.",
      "A more collaborative, motivated, and values-driven academic community."
    ],
    "subtopicCategories": [
      {
        "category": "Capability Development",
        "items": [
          "Professional and technical competencies",
          "Leadership and management development",
          "Communication and interpersonal skills",
          "Data literacy; digital competence",
          "Critical thinking",
          "Problem-solving",
          "Creativity",
          "Project management",
          "Continuing professional development"
        ]
      },
      {
        "category": "Employee and Learner Engagement",
        "items": [
          "Motivation and participation",
          "Sense of Belonging",
          "Institutional Commitment",
          "Student Involvement",
          "Employee Engagement",
          "Volunteerism",
          "Co-curricular Participation",
          "Recognition and Reward Systems"
        ]
      },
      {
        "category": "Mentoring and Career Development",
        "items": [
          "Faculty and Staff Mentoring",
          "Student Coaching",
          "Leadership Succession",
          "Career Pathways",
          "Performance Support",
          "Peer Learning",
          "Professional Networking",
          "Talent Development and Retention"
        ]
      },
      {
        "category": "Learning and Growth Opportunities",
        "items": [
          "Orientation and Onboarding",
          "Workplace Learning",
          "Seminars and Workshops",
          "Communities of Practice",
          "Cross training",
          "Scholarship and Professional-certification Opportunities",
          "Leadership Formation"
        ]
      },
      {
        "category": "Enabling Conditions",
        "items": [
          "Workload management",
          "Equitable Access to Training",
          "Supportive Supervision",
          "Adequate Tools and Resources",
          "Inclusive Learning and Working Arrangements",
          "Employee and Student Support Mechanisms"
        ]
      },
      {
        "category": "Institutional Culture",
        "items": [
          "Shared Values",
          "Collaboration Across Units",
          "Service Orientation",
          "Openness to Improvement",
          "Leadership Manager",
          "Accountability",
          "Appreciation of Excellence and Innovation."
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-1-inspire.png",
    "badges": [
      {
        "text": "INSPIRE",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Lead: Teacher Education & Allied Health",
        "bg": "#0b3c5d",
        "color": "#fff"
      },
      {
        "text": "UN SDG 4: Quality Education",
        "bg": "#c5192d",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 6 & 7",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "nurture": {
    "key": "nurture",
    "letter": "N",
    "name": "NURTURE",
    "title": "NURTURE: Ethics, Quality, and Accountability",
    "subtitle": "This strategic area ensures that academic, administrative, student, and community-related processes are carried out fairly, transparently, consistently, and in accordance with applicable laws, policies, professional standards, and institutional values.",
    "description": "This strategic area ensures that academic, administrative, student, and community-related processes are carried out fairly, transparently, consistently, and in accordance with applicable laws, policies, professional standards, and institutional values.",
    "focus": "Strengthen ethical conduct, quality assurance, good governance, accountability, and consistent institutional standards.",
    "expectedOutcomes": [
      "More consistent, transparent, and accountable institutional processes.",
      "Stronger compliance with ethical, legal, professional, and quality standards.",
      "Improved protection of learners, employees, partners, and institutional information.",
      "A sustained culture of integrity and continuous improvement."
    ],
    "subtopicCategories": [
      {
        "category": "Ethics and Integrity",
        "items": [
          "Academic Integrity",
          "professional Ethics",
          "Responsible Conduct",
          "Conflict-of-interest Management",
          "Honesty",
          "Fairness and Accountability",
          "Prevention of Fraud",
          "Plagiarism",
          "Harassment",
          "Misconduct"
        ]
      },
      {
        "category": "Quality Assurance",
        "items": [
          "Outcomes-based Quality Assurance",
          "Accreditation Readiness",
          "Internal Audits",
          "Service Standards",
          "Process Evaluation",
          "Evidence-based Improvement",
          "Benchmarking",
          "Quality Documentation"
        ]
      },
      {
        "category": "Governance and Accountability",
        "items": [
          "Clear Roles and Responsibilities",
          "Participatory Decision-making",
          "Transparent Procedures",
          "Delegation and Accountability",
          "Policy Implementation",
          "Performance Monitoring",
          "Grievance and Appeal Mechanisms"
        ]
      },
      {
        "category": "Data Privacy and Information Stewardship",
        "items": [
          "Privacy Protection",
          "Confidentiality",
          "Secure Records",
          "Records Retention and Disposal",
          "Cybersecurity Responsibilities",
          "Appropriate Access to Institutional Information"
        ]
      },
      {
        "category": "Inclusive and Fair Practices",
        "items": [
          "Gender Responsiveness",
          "Accessibility",
          "Cultural Sensitivity",
          "Protection of Vulnerable Groups",
          "Equitable Services",
          "Reasonable Accommodation",
          "Respectful Learning and Working Environments."
        ]
      },
      {
        "category": "Risk and Compliance Management",
        "items": [
          "Legal and Regulatory Compliance",
          "Institutional Risk Management",
          "Incident Reporting",
          "Corrective and Preventive Action",
          "Business Continuity",
          "Compliance Monitoring"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-2-nurture.png",
    "badges": [
      {
        "text": "NURTURE",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Lead: ISAP Criminology Wing",
        "bg": "#0b3c5d",
        "color": "#fff"
      },
      {
        "text": "UN SDG 16: Peace, Justice & Strong Institutions",
        "bg": "#00689d",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 3 & 8",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "navigate": {
    "key": "navigate",
    "letter": "N",
    "name": "NAVIGATE",
    "title": "NAVIGATE: Digital Transformation and Infrastructure",
    "subtitle": "This strategic area supports the effective use of technology in teaching, learning, administration, communication, healthcare education, student services, community engagement, and institutional decision-making. It also addresses digital access, cybersecurity, infrastructure readiness, and responsible technology use.",
    "description": "This strategic area supports the effective use of technology in teaching, learning, administration, communication, healthcare education, student services, community engagement, and institutional decision-making. It also addresses digital access, cybersecurity, infrastructure readiness, and responsible technology use.",
    "focus": "Advance responsible digital transformation, emerging technologies, accessible information systems, and reliable institutional infrastructure.",
    "expectedOutcomes": [
      "More accessible, efficient, secure, and user-friendly institutional services.",
      "Improved digital competence and responsible technology adoption.",
      "Stronger information systems, connectivity, laboratories, and learning infrastructure.",
      "Increased use of reliable data in academic and administrative decision-making."
    ],
    "subtopicCategories": [
      {
        "category": "Digital Teaching and Learning",
        "items": [
          "Learning-management Systems",
          "Educational Technology",
          "Smart Classrooms",
          "Simulation",
          "Online and Blended Learning",
          "Digital Assessment",
          "Open Educational Resources",
          "Assistive Technology"
        ]
      },
      {
        "category": "Administrative Digitalization",
        "items": [
          "Paperless Transactions",
          "Electronic Records",
          "Online Requests and Approvals",
          "Automated Workflows",
          "Integrated Information Systems",
          "Digital Payment and Enrollment Services",
          "Document Tracking"
        ]
      },
      {
        "category": "Artificial Intelligence and Emerging Technologies",
        "items": [
          "Responsible AI use",
          "Automation",
          "Data Analytics",
          "Robotics",
          "Virtual and Augmented Reality",
          "Digital Health",
          "Health Informatics",
          "Emerging Technologies in professional education and institutional services"
        ]
      },
      {
        "category": "Infrastructure and Systems",
        "items": [
          "Reliable Connectivity",
          "Hardware and Software Access",
          "Laboratory Modernization",
          "Equipment Maintenance",
          "System Interoperability",
          "Cloud Services",
          "Backup and Recovery",
          "Technology Lifecycle Management"
        ]
      },
      {
        "category": "Cybersecurity and Digital Trust",
        "items": [
          "Information Security",
          "Privacy Awareness",
          "Cyber Incident Preparedness",
          "Phishing and Misinformation Resilience",
          "Responsible Social-media Use",
          "System Reliability and User Confidence"
        ]
      },
      {
        "category": "Digital Inclusion",
        "items": [
          "Device and Connectivity Access",
          "Accessible Digital Platforms",
          "Digital Literacy for Learners",
          "Employees",
          "Older Adults",
          "Persons with Disabilities",
          "Underserved Communities",
          "Low-bandwidth Service Option"
        ]
      },
      {
        "category": "Data-informed Management",
        "items": [
          "Institutional Dashboards",
          "Real-time Monitoring",
          "Data Quality",
          "Analytics for Enrollment",
          "Learning",
          "Services",
          "Finance",
          "Human resources",
          "Community Programs",
          "Responsible Decision-support Systems"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-3-navigate.png",
    "badges": [
      {
        "text": "NAVIGATE",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Joint: MCNP & ISAP Informatics",
        "bg": "#0d5c3a",
        "color": "#fff"
      },
      {
        "text": "UN SDG 9: Industry, Innovation & Infrastructure",
        "bg": "#f36e24",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 12 & 13",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "operationalize": {
    "key": "operationalize",
    "letter": "O",
    "name": "OPERATIONALIZE",
    "title": "OPERATIONALIZE: Knowledge Utilization, Innovation, and Improvement",
    "subtitle": "This strategic area emphasizes action. It ensures that lessons from assessments, evaluations, stakeholder feedback, professional practice, institutional data, and completed studies are translated into practical improvements and sustainable solutions.",
    "description": "This strategic area emphasizes action. It ensures that lessons from assessments, evaluations, stakeholder feedback, professional practice, institutional data, and completed studies are translated into practical improvements and sustainable solutions.",
    "focus": "Convert knowledge, evidence, ideas, and institutional learning into improved policies, practices, services, programs, and innovations.",
    "expectedOutcomes": [
      "Increased use of evidence and stakeholder feedback in institutional decisions.",
      "More efficient academic, administrative, and support-service processes.",
      "Increased development, adoption, and scaling of useful innovations.",
      "Better documentation and sharing of institutional knowledge and good practices."
    ],
    "subtopicCategories": [
      {
        "category": "Evidence-to-action",
        "items": [
          "Use of Institutional Data",
          "Evaluation Results",
          "Stakeholder Feedback",
          "Professional Evidence in planning, policy development, curriculum improvement, and service enhancement"
        ]
      },
      {
        "category": "Process Improvement",
        "items": [
          "Simplification of Procedures",
          "Removal of Service Bottlenecks",
          "Cycle-time Reduction",
          "Lean and Quality-improvement Initiatives",
          "Workflow Redesign",
          "Service Recovery",
          "Standardization of Effective Practices"
        ]
      },
      {
        "category": "Innovation Development",
        "items": [
          "New programs",
          "Services",
          "Tools",
          "Products",
          "Technologies",
          "Learning Resources",
          "Community Solutions",
          "Idea-generation Platforms",
          "Innovation Challenges",
          "Prototyping and pilot testing"
        ]
      },
      {
        "category": "Knowledge Management",
        "items": [
          "Documentation of Good Practices",
          "Institutional Manuals and Toolkits",
          "Knowledge Repositories",
          "Lesson-learned Systems",
          "Community of Practice",
          "Preservation of Institutional Knowledge"
        ]
      },
      {
        "category": "Adoption and Scaling",
        "items": [
          "Feasibility Testing",
          "Implementation Support",
          "Replication of Successful Initiatives",
          "Cost-effectiveness",
          "User Acceptance",
          "Sustainability Planning",
          "Institutionalization of Proven Approaches"
        ]
      },
      {
        "category": "Intellectual Property and Entrepreneurship",
        "items": [
          "Intellectual-property Awareness",
          "Ownership and Benefit-sharing",
          "Technology Transfer",
          "Commercialization",
          "Student and Employee Entrepreneurship",
          "Social Enterprise Development"
        ]
      },
      {
        "category": "Communication and Utilization",
        "items": [
          "Policy Briefs",
          "Management Reports",
          "Public information Materials",
          "Local Language Resources",
          "Stakeholder Dialogues",
          "Dissemination of Innovations and Institutional Accomplishments"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-4-operationalize.png",
    "badges": [
      {
        "text": "OPERATIONALIZE",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Lead: Systems & Innovation Directorate",
        "bg": "#0d5c3a",
        "color": "#fff"
      },
      {
        "text": "UN SDG 9: Industry, Innovation & Infrastructure",
        "bg": "#f36e24",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 4 & 13",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "value": {
    "key": "value",
    "letter": "V",
    "name": "VALUE",
    "title": "VALUE: Health, Safety, and Well-Being",
    "subtitle": "This strategic area brings together health promotion, professional healthcare practice, campus safety, psychosocial support, emergency preparedness, security, and healthy learning and working environments.",
    "description": "This strategic area brings together health promotion, professional healthcare practice, campus safety, psychosocial support, emergency preparedness, security, and healthy learning and working environments.",
    "focus": "Promote the physical, mental, social, and occupational well-being, safety, and resilience of the academic community and partner communities.",
    "expectedOutcomes": [
      "Improved health knowledge, practices, and access to appropriate support.",
      "Safer learning, working, clinical, and community environments.",
      "Stronger mental health, wellness, emergency, and security programs.",
      "Improved quality and safety of professional and institutional services."
    ],
    "subtopicCategories": [
      {
        "category": "Health Promotion and Services",
        "items": [
          "Health Literacy",
          "Preventive Care",
          "Nutrition",
          "Physical Activity",
          "Vaccination Awareness",
          "Maternal and Child Health",
          "Adolescent Health",
          "Healthy Aging",
          "Oral Health",
          "Noncommunicable and infectious disease prevention"
        ]
      },
      {
        "category": "Mental Health and Psychosocial Well-being",
        "items": [
          "Stress",
          "Burnout and Coping",
          "Psychological Resilience",
          "Help-seeking",
          "Counseling and Referral",
          "School Connectedness",
          "Work–life Balance",
          "Suicide Prevention",
          "Supportive learning and Working Environments"
        ]
      },
      {
        "category": "Occupational and Campus Safety",
        "items": [
          "Workplace Safety",
          "Clinical-placement Safety",
          "Needle-stick and Exposure Prevention",
          "Laboratory Safety",
          "Ergonomics",
          "Fire Safety",
          "Road and Transport Safety",
          "Incident Reporting",
          "Hazard Identification"
        ]
      },
      {
        "category": "Security and Protection",
        "items": [
          "Crime Prevention",
          "Violence and Bullying Prevention",
          "Child Safeguarding",
          "Gender-based Violence Prevention",
          "Substance Misuse and Vaping Prevention",
          "Illegal Gambling and Risky Behavior Prevention",
          "Security and Terrorism Preparedness"
        ]
      },
      {
        "category": "Emergency and Disaster Health",
        "items": [
          "First Aid",
          "Emergency Referral",
          "Disaster-health Response",
          "Evacuation Readiness",
          "Continuity of Essential Services",
          "Psychological First Aid",
          "Protection of Vulnerable Groups During Emergencies"
        ]
      },
      {
        "category": "Quality Professional Practice",
        "items": [
          "Patient Safety",
          "Quality of Care",
          "Interprofessional Collaboration",
          "Medication Safety",
          "Infection Prevention",
          "Antimicrobial Stewardship",
          "Digital Health",
          "Ethical and Culturally Responsive Care"
        ]
      },
      {
        "category": "Healthy Environments",
        "items": [
          "Safe Food and Water",
          "Sanitation and Hygiene",
          "Indoor-air Quality",
          "Ventilation",
          "Thermal Comfort",
          "Accessible Facilities",
          "Healthy Campus Design"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-5-value.png",
    "badges": [
      {
        "text": "VALUE",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Lead: MCNP Health Sciences Wing",
        "bg": "#0d5c3a",
        "color": "#fff"
      },
      {
        "text": "UN SDG 3: Good Health & Well-Being",
        "bg": "#4c9f38",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 1, 10 & 11",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "advance": {
    "key": "advance",
    "letter": "A",
    "name": "ADVANCE",
    "title": "ADVANCE: Sustainability and Climate Resilience",
    "subtitle": "This strategic area integrates sustainability into academic programs, campus management, resource use, infrastructure, procurement, community initiatives, and institutional decision-making.",
    "description": "This strategic area integrates sustainability into academic programs, campus management, resource use, infrastructure, procurement, community initiatives, and institutional decision-making.",
    "focus": "Strengthen environmental responsibility, sustainable institutional operations, and the climate and disaster resilience of the institution and its communities.",
    "expectedOutcomes": [
      "More efficient and responsible use of institutional resources.",
      "Improved environmental quality and sustainability practices across the campus.",
      "Stronger institutional and community resilience to climate and disaster risks.",
      "Measurable contributions to the Sustainable Development Goals."
    ],
    "subtopicCategories": [
      {
        "category": "Sustainable Campus Operations",
        "items": [
          "Energy and Water Efficiency",
          "Renewable Energy",
          "Waste Reduction and Segregation",
          "Healthcare and Laboratory Waste",
          "Single-use Plastic Reduction",
          "Sustainable Procurement",
          "Paper Reduction",
          "Responsible Consumption"
        ]
      },
      {
        "category": "Climate-responsive Infrastructure",
        "items": [
          "Heat and shade Management",
          "Ventilation and Indoor Environmental Quality",
          "Energy-efficient Lighting",
          "Thermal Comfort",
          "Resilient Buildings",
          "Accessible Green Spaces",
          "Safe Drainage and Flood Management"
        ]
      },
      {
        "category": "Climate and Disaster Resilience",
        "items": [
          "Climate-risk Assessment",
          "Adaptation and Mitigation",
          "Disaster Preparedness",
          "Business and learning Continuity",
          "Early-warning Communication",
          "Evacuation Planning",
          "Resilient Supply Chains and Essential Services"
        ]
      },
      {
        "category": "Environmental Protection",
        "items": [
          "Pollution Prevention",
          "Biodiversity and Ecosystem Protection",
          "River and Watershed Stewardship",
          "Air and Water Quality",
          "Green Criminology",
          "Environmental Justice",
          "Community-based Environmental Monitoring"
        ]
      },
      {
        "category": "Sustainable Food and Resource Systems",
        "items": [
          "Food Security",
          "Nutrition-sensitive Programs",
          "Food-waste Reduction",
          "Sustainable Agriculture",
          "Local Sourcing",
          "Responsible use of Natural Resources"
        ]
      },
      {
        "category": "Education and Behavior",
        "items": [
          "Integration of the SDGs into Curriculum and Operations",
          "Environmental Literacy",
          "Sustainable Lifestyles",
          "Employee and Student Participation",
          "Citizen Science",
          "Sustainability Campaigns"
        ]
      },
      {
        "category": "Community Adaptation",
        "items": [
          "Household preparedness",
          "Safe Water and Sanitation After Disasters",
          "Climate-resilient Livelihoods",
          "Protection of Women and Vulnerable Groups",
          "Local Hazard Mapping",
          "Community Resilience Planning"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-6-advance.png",
    "badges": [
      {
        "text": "ADVANCE",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Joint: SDG Advocacies Synergy",
        "bg": "#0d5c3a",
        "color": "#fff"
      },
      {
        "text": "UN SDG 13: Climate Action",
        "bg": "#3f7e44",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 2 & 8",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "transform": {
    "key": "transform",
    "letter": "T",
    "name": "TRANSFORM",
    "title": "TRANSFORM: Community Engagement and Social Impact",
    "subtitle": "This strategic area ensures that community engagement and extension begin with genuine needs and available community assets. It promotes co-design, meaningful participation, coordinated implementation, outcome evaluation, and the sustainability of effective interventions.",
    "description": "This strategic area ensures that community engagement and extension begin with genuine needs and available community assets. It promotes co-design, meaningful participation, coordinated implementation, outcome evaluation, and the sustainability of effective interventions.",
    "focus": "Develop participatory, responsive, inclusive, and sustainable programs that address documented community needs and generate measurable social benefits.",
    "expectedOutcomes": [
      "Community programs grounded in documented needs, assets, and stakeholder participation.",
      "Improved access to relevant services, opportunities, and support among partner communities.",
      "Stronger partner ownership, trust, and accountability.",
      "More sustainable, replicable, and measurable community-development initiatives."
    ],
    "subtopicCategories": [
      {
        "category": "Community Needs and Assets",
        "items": [
          "Standardized Needs Assessment",
          "Community Profiling",
          "Asset Mapping",
          "Stakeholder Consultation",
          "Priority Setting",
          "Use of Local Data",
          "Identification of Vulnerable and Underserved Groups"
        ]
      },
      {
        "category": "Participatory Planning",
        "items": [
          "Community Representation",
          "Co-design of Programs",
          "Clear Partner Roles",
          "Culturally Appropriate Approaches",
          "Local Language Communication",
          "Informed Participation and Shared Accountability"
        ]
      },
      {
        "category": "Health, Education, and Safety Initiatives",
        "items": [
          "Community Health Promotion",
          "Literacy and Learning Support",
          "Legal and Digital Literacy",
          "Disaster Preparedness",
          "Crime Prevention",
          "Environmental Health",
          "Referral and Support Systems"
        ]
      },
      {
        "category": "Livelihood and Local Development",
        "items": [
          "Skills training",
          "Entrepreneurship",
          "Financial Literacy",
          "Youth Employability",
          "Community Enterprises",
          "Sustainable Tourism",
          "Food and Nutrition Security",
          "Local-product Development"
        ]
      },
      {
        "category": "Inclusion and Social Protection",
        "items": [
          "Programs for Persons with Disabilities",
          "Older Adults, Women Children, Indigenous Peoples, Out-of-school Youth, Low-income Families, and other Vulnerable Groups"
        ]
      },
      {
        "category": "Program Quality and Accountability",
        "items": [
          "Service Standards",
          "Volunteer Preparation",
          "Safeguarding",
          "Beneficiary Feedback",
          "Grievance Mechanisms",
          "Resource Transparency",
          "Monitoring of Participation, Outputs, and Outcomes"
        ]
      },
      {
        "category": "Sustainability and Impact",
        "items": [
          "Beneficiary Tracking",
          "Long-term Outcome Assessment",
          "Social Return on Investment",
          "Partner Capacity-building",
          "Exit and Handover Plans",
          "Replication and Scaling of Effective Initiatives"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-7-transform.png",
    "badges": [
      {
        "text": "TRANSFORM",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Lead: Community Extension & Social Sciences",
        "bg": "#0b3c5d",
        "color": "#fff"
      },
      {
        "text": "UN SDG 10: Reduced Inequalities",
        "bg": "#dd1367",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 5 & 8",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "expand": {
    "key": "expand",
    "letter": "E",
    "name": "EXPAND",
    "title": "EXPAND: Partnerships, Networks, and Global Engagement",
    "subtitle": "This strategic area recognizes that institutional goals are strengthened through collaboration within MCNP–ISAP and with government, industry, healthcare institutions, schools, communities, professional organizations, alumni, civil society, and international partners.",
    "description": "This strategic area recognizes that institutional goals are strengthened through collaboration within MCNP–ISAP and with government, industry, healthcare institutions, schools, communities, professional organizations, alumni, civil society, and international partners.",
    "focus": "Build mutually beneficial partnerships that expand learning, expertise, resources, mobility, service, innovation, and institutional visibility.",
    "expectedOutcomes": [
      "More active and mutually beneficial institutional partnerships.",
      "Expanded opportunities for learners and employees, including training, mobility, practice exposure, and professional networking.",
      "Increased access to external expertise, resources, grants, and shared facilities.",
      "Stronger regional, national, and international visibility and engagement."
    ],
    "subtopicCategories": [
      {
        "category": "Internal Collaboration",
        "items": [
          "Interdepartmental Projects",
          "Shared Services",
          "Cross-program Initiatives",
          "Faculty–student Collaboration",
          "Joint Academic",
          "Administrative and community activities",
          "Interdisciplinary problem-solving"
        ]
      },
      {
        "category": "Government and Community Partnerships",
        "items": [
          "Collaboration with Local and National Agencies, Barangays, Schools, Hospitals, Consortia, and Civil-society Organizations",
          "Coordination of Public-service Initiatives",
          "Regional Development Participation"
        ]
      },
      {
        "category": "Industry and Professional Linkages",
        "items": [
          "Internship and Clinical-placement Partnerships",
          "Employer Engagement",
          "Curriculum Consultation",
          "Industry-led Training",
          "Professional Networks",
          "Workforce Development",
          "Shared Facilities and Expertise"
        ]
      },
      {
        "category": "Internationalization",
        "items": [
          "International Academic Cooperation",
          "Student and Employee Mobility",
          "Visiting Experts",
          "Comparative and Intercultural Programs",
          "Joint conferences",
          "Virtual Exchange",
          "Global Competency Development"
        ]
      },
      {
        "category": "Resource Mobilization",
        "items": [
          "Grants",
          "Sponsorships",
          "Donations",
          "Commissioned Projects",
          "Shared Equipment",
          "Technical Assistance",
          "Alumni Support",
          "Collaborative Resource Development"
        ]
      },
      {
        "category": "Partnership governance",
        "items": [
          "Clear Agreements, roles and Responsibilities",
          "Data-sharing and Confidentiality",
          "Mutual Benefit",
          "Partner Feedback",
          "Performance Evaluation",
          "Ethical Engagement",
          "Continuity Beyond Project Funding"
        ]
      },
      {
        "category": "Institutional Visibility",
        "items": [
          "Participation in Networks, Rankings, Conferences, Competitions, Professional Organizations, and Knowledge-sharing Platforms",
          "Communication of Institutional Accomplishments and Impact"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-8-expand.png",
    "badges": [
      {
        "text": "EXPAND",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Joint: External Affairs & RDC Directorate",
        "bg": "#0b3c5d",
        "color": "#fff"
      },
      {
        "text": "UN SDG 17: Partnerships for the Goals",
        "bg": "#19486a",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 9 & 17",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  },
  "strengthen": {
    "key": "strengthen",
    "letter": "S",
    "name": "STRENGTHEN",
    "title": "STRENGTHEN: Education and Institutional Performance",
    "subtitle": "This strategic area brings together the institution’s central responsibilities for educational quality, student development, employee effectiveness, service excellence, sound governance, resource management, and evidence-based improvement.",
    "description": "This strategic area brings together the institution’s central responsibilities for educational quality, student development, employee effectiveness, service excellence, sound governance, resource management, and evidence-based improvement.",
    "focus": "Improve teaching and learning, learner success, leadership, institutional services, organizational effectiveness, and long-term sustainability.",
    "expectedOutcomes": [
      "Improved teaching quality, learner experience, progression, competency, and graduate outcomes.",
      "More responsive, inclusive, and efficient institutional services.",
      "Stronger leadership, employee engagement, governance, and organizational performance.",
      "Improved quality-assurance, accreditation, financial, and sustainability outcomes."
    ],
    "subtopicCategories": [
      {
        "category": "Teaching and Learning",
        "items": [
          "Teaching effectiveness",
          "Instructional Innovation",
          "Curriculum Relevance and Responsiveness",
          "Competency Attainment",
          "Assessment Quality",
          "Experiential Learning",
          "Academic Support",
          "Responsible Integration of Technology"
        ]
      },
      {
        "category": "Learner Success and Experience",
        "items": [
          "Admission-to-graduation Journey",
          "Retention, Progression, and Completion",
          "Licensure Readiness",
          "Academic Advising",
          "Student Engagement",
          "Values Formation",
          "Conduct",
          "Leadership",
          "Co-curricular Development",
          "Student voice and grievance resolution."
        ]
      },
      {
        "category": "Equity and Inclusion",
        "items": [
          "Financial Barriers",
          "Bridging Programs",
          "Support for Students at Risk of Stopping Out",
          "Inclusive Instruction",
          "Accessibility",
          "Gender-responsive Services",
          "Support for Working Students and First-generation Learners"
        ]
      },
      {
        "category": "Graduate and Workforce Outcomes",
        "items": [
          "Employability",
          "Employer-required Competencies",
          "Internships and Clinical Placements",
          "Career Guidance",
          "Workplace Transition",
          "Alumni Engagement",
          "Graduate Tracking",
          "Continuing Professional Development"
        ]
      },
      {
        "category": "Leadership and People Management",
        "items": [
          "Leadership Effectiveness",
          "Middle-management Capability",
          "Workforce Planning",
          "Workload",
          "Performance Management",
          "Employee Engagement",
          "Organizational Climate",
          "Communication",
          "Civility",
          "Retention and Succession"
        ]
      },
      {
        "category": "Institutional Services",
        "items": [
          "Quality and accessibility of Registrar, Admissions, Finance, Library, Laboratory, ICT, Student Affairs, Health, Guidance, Security, Facilities, and other Support Services",
          "Stakeholder Satisfaction",
          "Service Recovery"
        ]
      },
      {
        "category": "Governance and Operational Effectiveness",
        "items": [
          "Educational Organization Management Systems",
          "Policy Implementation",
          "Meeting Effectiveness",
          "Process Cycle Time",
          "Risk Management",
          "Data-informed Decision-making",
          "Accreditation",
          "Internal Quality Assurance",
          "Documentation of Good Practices"
        ]
      },
      {
        "category": "Resource and Financial Sustainability",
        "items": [
          "Enrollment and Recruitment",
          "Program Viability",
          "Resource Allocation",
          "Budgeting",
          "Procurement",
          "Facilities Utilization",
          "Revenue Generation",
          "Cost Efficiency",
          "Financial Resilience",
          "Maintenance Planning"
        ]
      },
      {
        "category": "Institutional Reputation and Future Readiness",
        "items": [
          "Benchmarking",
          "Responsiveness to emerging Professions",
          "Institutional Branding",
          "Internationalization",
          "Innovation Readiness",
          "Scenario Planning",
          "Continuity and Sustainability •\tContinuity and Sustainability"
        ]
      }
    ],
    "emblem": "assets/agenda/agenda-9-strengthen.png",
    "badges": [
      {
        "text": "STRENGTHEN",
        "bg": "#7b1113",
        "color": "#fff"
      },
      {
        "text": "Lead: Customs Administration & Business Management",
        "bg": "#0b3c5d",
        "color": "#fff"
      },
      {
        "text": "UN SDG 8: Decent Work & Economic Growth",
        "bg": "#a21942",
        "color": "#fff"
      },
      {
        "text": "Institutional Area 5 & 7",
        "bg": "#d97706",
        "color": "#fff"
      }
    ],
    "studies": [],
    "activities": []
  }
};

let currentAgendaKey = 'inspire';
let currentAgendaTab = 'focus';

function ensureAgendaModalExists() {
  let modal = document.getElementById('agendaModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'agendaModal';
  modal.className = 'agenda-modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'agendaModalTitle');

  modal.innerHTML = `
    <div class="agenda-modal-container">
      <div class="agenda-modal-header">
        <div class="agenda-modal-emblem-wrap">
          <img id="agendaModalEmblem" src="" alt="Agenda Emblem">
        </div>
        <div class="agenda-modal-title-area">
          <div class="agenda-modal-badges" id="agendaModalBadges"></div>
          <h3 class="agenda-modal-title" id="agendaModalTitle"></h3>
          <p class="agenda-modal-sub" id="agendaModalSub"></p>
        </div>
        <button type="button" class="agenda-modal-close" onclick="closeAgendaModal()" aria-label="Close dialog">Close</button>
      </div>

      <div class="agenda-modal-nav-tabs" role="tablist">
        <button type="button" class="agenda-tab-btn active" id="agendaTabBtnFocus" onclick="switchAgendaTab('focus')" role="tab" aria-selected="true">
          <span> Focus &amp; Outcomes</span>
          <span class="agenda-tab-badge" id="agendaBadgeOutcomesCount">4</span>
        </button>
        <button type="button" class="agenda-tab-btn" id="agendaTabBtnSubtopics" onclick="switchAgendaTab('subtopics')" role="tab" aria-selected="false">
          <span> Priority Subtopics</span>
          <span class="agenda-tab-badge" id="agendaBadgeSubtopicsCount">0</span>
        </button>
        <button type="button" class="agenda-tab-btn" id="agendaTabBtnStudies" onclick="switchAgendaTab('studies')" role="tab" aria-selected="false">
          <span> Studies</span>
          <span class="agenda-tab-badge" id="agendaBadgeStudiesCount">0</span>
        </button>
        <button type="button" class="agenda-tab-btn" id="agendaTabBtnActivities" onclick="switchAgendaTab('activities')" role="tab" aria-selected="false">
          <span> Activities</span>
          <span class="agenda-tab-badge" id="agendaBadgeActivitiesCount">0</span>
        </button>
      </div>

      <div class="agenda-modal-body">
        <div class="agenda-tab-pane active" id="agendaPaneFocus" role="tabpanel"></div>
        <div class="agenda-tab-pane" id="agendaPaneSubtopics" role="tabpanel"></div>
        <div class="agenda-tab-pane" id="agendaPaneStudies" role="tabpanel"></div>
        <div class="agenda-tab-pane" id="agendaPaneActivities" role="tabpanel"></div>
      </div>

      <div class="agenda-modal-footer">
        <div class="agenda-switcher-label">Switch INNOVATES Agenda:</div>
        <div class="agenda-pillar-switcher" id="agendaPillarSwitcher"></div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeAgendaModal();
    }
  });

  return modal;
}

window.openAgendaModal = function (pillarKey, tabName = 'focus') {
  if (!pillarKey) pillarKey = 'inspire';
  const cleanKey = String(pillarKey).toLowerCase().replace(/^pillar-?/, '').trim();
  const validKey = window.agendaData[cleanKey] ? cleanKey : 'inspire';
  const data = window.agendaData[validKey];

  currentAgendaKey = validKey;
  if (document.querySelector('.innovates-showcase-card') && window.location.hash !== '#pillar-' + validKey) {
    history.pushState(null, '', '#pillar-' + validKey);
  }
  const modal = ensureAgendaModalExists();

  // Emblem
  const emblemImg = document.getElementById('agendaModalEmblem');
  emblemImg.src = data.emblem;
  emblemImg.alt = data.title;

  // Badges
  const badgesWrap = document.getElementById('agendaModalBadges');
  badgesWrap.innerHTML = data.badges.map(b =>
    `<span class="dropdown-badge" style="background:${b.bg}; color:${b.color};">${b.text}</span>`
  ).join('');

  // Title & Subtitle (Show concise Focus statement in header)
  document.getElementById('agendaModalTitle').textContent = data.title;
  document.getElementById('agendaModalSub').textContent = data.focus;

  // Counts (Clean compact numbers)
  const totalSubtopics = data.subtopicCategories.reduce((acc, c) => acc + c.items.length, 0);
  document.getElementById('agendaBadgeOutcomesCount').textContent = data.expectedOutcomes.length;
  document.getElementById('agendaBadgeSubtopicsCount').textContent = totalSubtopics;
  document.getElementById('agendaBadgeStudiesCount').textContent = data.studies.length;
  const badgeActivities = document.getElementById('agendaBadgeActivitiesCount');
  if (badgeActivities) badgeActivities.textContent = data.activities.length;

  // Render Pane 1: Focus & Expected Outcomes
  const paneFocus = document.getElementById('agendaPaneFocus');
  paneFocus.innerHTML = `
    <div class="agenda-narrative-box">
      <div class="agenda-narrative-header">
        <span class="agenda-narrative-badge">Strategic Scope &amp; Purpose</span>
        <span class="agenda-narrative-lead">${data.badges[1]?.text || ''}</span>
      </div>
      <p class="agenda-narrative-p">${data.description}</p>
    </div>

    <div class="agenda-focus-box">

      <div class="agenda-focus-content">
        <div class="agenda-focus-label">Strategic Focus</div>
        <p class="agenda-focus-p">${data.focus}</p>
      </div>
    </div>

    <div class="agenda-outcomes-wrap">
      <h4 class="agenda-subpane-title"> Expected Institutional Outcomes</h4>
      <div class="agenda-outcomes-grid">
        ${data.expectedOutcomes.map((outcome, idx) => `
          <div class="agenda-outcome-card">
            <div class="agenda-outcome-number">${idx + 1}</div>
            <div class="agenda-outcome-text">${outcome}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Render Pane 2: Priority Research Subtopics
  const paneSubtopics = document.getElementById('agendaPaneSubtopics');
  paneSubtopics.innerHTML = `
    <div class="agenda-subtopics-header">
      <div>
        <h4 class="agenda-subpane-title" style="margin-bottom:0.25rem;"> Priority Research Subtopics</h4>
        <p style="margin:0; font-size:0.88rem; color:#64748b;">
          Granular thematic inquiry lines and capstone research clusters aligned with ${data.name}.
        </p>
      </div>
      <span class="agenda-subtopics-count-badge">${totalSubtopics} Topics across ${data.subtopicCategories.length} Categories</span>
    </div>
    <div class="agenda-subtopic-categories-grid">
      ${data.subtopicCategories.map(cat => `
        <div class="agenda-subtopic-cat-card">
          <div class="agenda-cat-title-row">
            <h5 class="agenda-cat-name">${cat.category}</h5>
            <span class="agenda-cat-count">${cat.items.length} topics</span>
          </div>
          <ul class="agenda-cat-items-list">
            ${cat.items.map(item => `
              <li class="agenda-cat-item">
                <span class="agenda-item-bullet">&bull;</span>
                <span>${item}</span>
              </li>
            `).join('')}
          </ul>
        </div>
      `).join('')}
    </div>
  `;

  // Render Pane 3: Studies
  const paneStudies = document.getElementById('agendaPaneStudies');
  paneStudies.innerHTML = '';

  // Render Pane 4: Activities
  const paneActivities = document.getElementById('agendaPaneActivities');
  if (paneActivities) {
    paneActivities.innerHTML = '';
  }

  // Switcher in footer
  const switcherWrap = document.getElementById('agendaPillarSwitcher');
  const pillarsList = [
    { k: 'inspire', label: 'I: INSPIRE' },
    { k: 'nurture', label: 'N: NURTURE' },
    { k: 'navigate', label: 'N: NAVIGATE' },
    { k: 'operationalize', label: 'O: OPERATIONALIZE' },
    { k: 'value', label: 'V: VALUE' },
    { k: 'advance', label: 'A: ADVANCE' },
    { k: 'transform', label: 'T: TRANSFORM' },
    { k: 'expand', label: 'E: EXPAND' },
    { k: 'strengthen', label: 'S: STRENGTHEN' }
  ];

  switcherWrap.innerHTML = pillarsList.map(p => `
    <button type="button" class="pillar-pill-btn ${p.k === validKey ? 'active' : ''}" onclick="openAgendaModal('${p.k}', currentAgendaTab)">
      ${p.label}
    </button>
  `).join('');

  // Normalize tabName
  if (tabName === 'priority') tabName = 'focus';
  switchAgendaTab(tabName);

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
};

window.switchAgendaTab = function (tabName) {
  if (tabName === 'priority') tabName = 'focus';
  currentAgendaTab = tabName;

  const tabBtns = {
    focus: document.getElementById('agendaTabBtnFocus'),
    subtopics: document.getElementById('agendaTabBtnSubtopics'),
    studies: document.getElementById('agendaTabBtnStudies'),
    activities: document.getElementById('agendaTabBtnActivities')
  };

  const panes = {
    focus: document.getElementById('agendaPaneFocus'),
    subtopics: document.getElementById('agendaPaneSubtopics'),
    studies: document.getElementById('agendaPaneStudies'),
    activities: document.getElementById('agendaPaneActivities')
  };

  for (const [key, btn] of Object.entries(tabBtns)) {
    const pane = panes[key];
    if (btn && pane) {
      if (key === tabName) {
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        pane.classList.add('active');
      } else {
        btn.classList.remove('active');
        btn.setAttribute('aria-selected', 'false');
        pane.classList.remove('active');
      }
    }
  }
};

window.closeAgendaModal = function () {
  if (document.querySelector('.innovates-showcase-card') && /^#pillar-[a-z]+$/.test(location.hash)) {
    history.replaceState(null, '', location.pathname + location.search);
  }
  const modal = document.getElementById('agendaModal');
  if (modal) {
    modal.classList.remove('active');
  }
  document.body.style.overflow = '';
};

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    const modal = document.getElementById('agendaModal');
    if (modal && modal.classList.contains('active')) {
      closeAgendaModal();
    }
  }
});

function openAgendaFromUrl() {
  if (!document.querySelector('.innovates-showcase-card')) return;
  const hashKey = window.location.hash.match(/^#pillar-([a-z]+)$/);
  const key = hashKey ? hashKey[1] : new URLSearchParams(window.location.search).get('pillar');
  if (key && Object.prototype.hasOwnProperty.call(window.agendaData, key.toLowerCase())) {
    openAgendaModal(key.toLowerCase());
  } else {
    closeAgendaModal();
  }
}
document.addEventListener('DOMContentLoaded', openAgendaFromUrl);
window.addEventListener('hashchange', openAgendaFromUrl);
window.addEventListener('popstate', openAgendaFromUrl);

/* ==========================================================================
   12. RESEARCH TRAINING CALENDAR & FAQ ACCORDION INTERACTIVITY
   ========================================================================== */

// --- Training Calendar Filtering & Search ---
window.filterCalendar = function(category, btnElement) {
  const filterBtns = document.querySelectorAll('.cal-filter-btn');
  filterBtns.forEach(btn => btn.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');

  const rows = document.querySelectorAll('.calendar-row');
  const searchInput = document.getElementById('calendarSearchInput');
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  rows.forEach(row => {
    const rowCategory = row.getAttribute('data-category') || '';
    const rowText = row.textContent.toLowerCase();

    const matchesCategory = (category === 'all' || rowCategory.includes(category));
    const matchesQuery = !query || rowText.includes(query);

    if (matchesCategory && matchesQuery) {
      row.style.display = '';
    } else {
      row.style.display = 'none';
    }
  });

  // Check empty state
  const visibleRows = document.querySelectorAll('.calendar-row:not([style*="display: none"])');
  let emptyMsg = document.getElementById('calendarEmptyMsg');
  if (visibleRows.length === 0) {
    if (!emptyMsg) {
      const tbody = document.querySelector('.calendar-table tbody');
      if (tbody) {
        emptyMsg = document.createElement('tr');
        emptyMsg.id = 'calendarEmptyMsg';
        emptyMsg.innerHTML = '<td colspan="4" style="text-align:center; padding: 2.5rem; color: #64748b;">No scheduled workshops found matching your criteria. Contact the secretariat to suggest or request a workshop session.</td>';
        tbody.appendChild(emptyMsg);
      }
    }
  } else if (emptyMsg) {
    emptyMsg.remove();
  }

  // Also synchronize Interactive Month Calendar with category filter
  if (category !== 'all' && typeof window.jumpToCalendarDate === 'function') {
    const matched = (window.trainingCalendarEvents || []).find(e => (e.category || '').includes(category));
    if (matched && matched.dates && matched.dates[0]) {
      window.jumpToCalendarDate(matched.dates[0]);
    }
  }
};

window.searchCalendar = function(query) {
  const activeBtn = document.querySelector('.cal-filter-btn.active');
  const category = activeBtn ? activeBtn.getAttribute('data-filter') : 'all';
  window.filterCalendar(category, activeBtn);

  // If search query matches an upcoming event title, jump calendar to it
  const cleanQ = (query || '').toLowerCase().trim();
  if (cleanQ.length >= 3 && typeof window.jumpToCalendarDate === 'function') {
    const matched = (window.trainingCalendarEvents || []).find(e =>
      e.title.toLowerCase().includes(cleanQ) ||
      e.desc.toLowerCase().includes(cleanQ) ||
      (e.shortTag && e.shortTag.toLowerCase().includes(cleanQ))
    );
    if (matched && matched.dates && matched.dates[0]) {
      window.jumpToCalendarDate(matched.dates[0]);
    }
  }
};

// --- Interactive Monthly Date Calendar & Event Inspector ---
// Add status: 'confirmed' only after the RDC confirms the scheduled dates.
window.trainingCalendarEvents = [
  {
    id: 132,
    dates: ['2026-12-02', '2026-12-03'],
    displayDate: 'December 2–3, 2026',
    pillText: 'Institutional Unified',
    pillClass: 'cal-pill-unified',
    shortTag: 'Pre-OPS Seminar',
    title: 'Pre-OPS Seminar',
    desc: 'Pre-OPS Seminar listed on the December schedule board. Time and venue to be confirmed.',
    category: 'mcnp isap'
  },
  {
    id: 133,
    dates: ['2026-12-04'],
    displayDate: 'December 4, 2026',
    pillText: 'MCNP Health Sciences',
    pillClass: 'cal-pill-mcnp',
    shortTag: 'BSMLS Proposal',
    title: 'BSMLS Proposal Defense',
    desc: 'Proposal defense for BS Medical Laboratory Science. Time and venue to be confirmed.',
    category: 'mcnp'
  },
  {
    id: 135,
    dates: ['2026-12-07'],
    displayDate: 'December 7, 2026',
    pillText: 'MCNP Health Sciences',
    pillClass: 'cal-pill-mcnp',
    shortTag: 'BSMLS Proposal',
    title: 'BSMLS Proposal Defense',
    desc: 'Proposal defense for BS Medical Laboratory Science. Time and venue to be confirmed.',
    category: 'mcnp'
  },
  {
    id: 136,
    dates: ['2026-12-08'],
    displayDate: 'December 8, 2026',
    pillText: 'MCNP Health Sciences',
    pillClass: 'cal-pill-mcnp',
    shortTag: 'BSN 3K Proposal',
    title: 'BSN 3K Proposal Defense',
    desc: 'Proposal defense for BS Nursing section 3K. Time and venue to be confirmed.',
    category: 'mcnp'
  },
  {
    id: 137,
    dates: ['2026-12-09'],
    displayDate: 'December 9, 2026',
    pillText: 'MCNP Health Sciences',
    pillClass: 'cal-pill-mcnp',
    shortTag: 'BSMLS Proposal',
    title: 'BSMLS Proposal Defense',
    desc: 'Proposal defense for BS Medical Laboratory Science. Time and venue to be confirmed.',
    category: 'mcnp'
  },
  {
    id: 138,
    dates: ['2026-12-14', '2026-12-15'],
    displayDate: 'December 14–15, 2026',
    pillText: 'MCNP Health Sciences',
    pillClass: 'cal-pill-mcnp',
    shortTag: 'BSN 3L Proposal',
    title: 'BSN 3L Proposal Defense',
    desc: 'Proposal defense for BS Nursing section 3L. Time and venue to be confirmed.',
    category: 'mcnp'
  },
  {
    id: 139,
    dates: ['2026-12-15'],
    displayDate: 'December 15, 2026',
    pillText: 'Institutional Unified',
    pillClass: 'cal-pill-unified',
    shortTag: 'Action Plans',
    title: 'Presentation of Action Plans',
    desc: 'Presentation of Action Plans listed on the December schedule board. Time and venue to be confirmed.',
    category: 'mcnp isap'
  },
  {
    id: 140,
    dates: ['2026-12-16'],
    displayDate: 'December 16, 2026',
    pillText: 'MCNP Health Sciences',
    pillClass: 'cal-pill-mcnp',
    shortTag: 'BSN 3J Proposal',
    title: 'BSN 3J Proposal Defense',
    desc: 'Proposal defense for BS Nursing section 3J. Time and venue to be confirmed.',
    category: 'mcnp'
  }
];

window.pastCalendarEvents = [
  {
    id: 131,
    dates: ['2026-12-01'],
    displayDate: 'December 1, 2026',
    pillText: 'MCNP Health Sciences',
    pillClass: 'cal-pill-mcnp',
    shortTag: 'BSMLS Proposal',
    title: 'BSMLS Proposal Defense',
    desc: 'BS Medical Laboratory Science students presented their proposed studies and received feedback on their research objectives, methods, and feasibility.',
    category: 'mcnp',
    isPastEvent: true,
    cardId: 'article-bsmls-proposal-defense-dec1-2026'
  },
  {
    id: 134,
    dates: ['2026-12-04'],
    displayDate: 'December 4, 2026',
    pillText: 'Institutional Unified',
    pillClass: 'cal-pill-unified',
    shortTag: 'CVHRDC Review',
    title: 'DOST-CVHRDC Year-End Performance Review',
    desc: 'Year-End Performance Review and Awarding Ceremony at NGN Gran Hotel, Tuguegarao City.',
    category: 'mcnp isap',
    isPastEvent: true,
    cardId: 'article-cvhrdc-mou-signing-dec4-2026'
  },
{
  "id": 130,
  "dates": [
    "2026-11-25"
  ],
  "displayDate": "November 25, 2026",
  "pillText": "ISAP Multidisciplinary",
  "pillClass": "cal-pill-isap",
  "shortTag": "BSCRIM Final",
  "title": "BSCRIM Final Defense",
  "desc": "Final Defense for BS Criminology (BSCRIM), completed on November 25, 2026.",
  "participants": "BS Criminology (BSCRIM)",
  "venue": "To be confirmed",
  "lead": "To be confirmed",
  "category": "isap",
  "isPastEvent": true
},
{
  "id": 129,
  "dates": [
    "2026-11-24"
  ],
  "displayDate": "November 24, 2026",
  "pillText": "ISAP Multidisciplinary",
  "pillClass": "cal-pill-isap",
  "shortTag": "BSCRIM Final",
  "title": "BSCRIM Final Defense",
  "desc": "Final Defense for BS Criminology (BSCRIM), completed on November 24, 2026.",
  "participants": "BS Criminology (BSCRIM)",
  "venue": "To be confirmed",
  "lead": "To be confirmed",
  "category": "isap",
  "isPastEvent": true
},
  {
    "id": 125,
    "dates": [
      "2026-11-19"
    ],
    "displayDate": "November 19, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSPH Final",
    "title": "BSPH Final Defense",
    "desc": "Final Defense for BSPH, completed on November 19, 2026.",
    "participants": "BSPH",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": 128,
    "dates": [
      "2026-11-20"
    ],
    "displayDate": "November 20, 2026",
    "pillText": "Institutional Unified",
    "pillClass": "cal-pill-unified",
    "shortTag": "HS Faculty Proposal",
    "title": "HS Faculty Proposal Defense",
    "desc": "Proposal Defense for HS Faculty, completed on November 20, 2026.",
    "participants": "HS Faculty",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp isap",
    "isPastEvent": true
  },
  {
    "id": 126,
    "dates": [
      "2026-11-23"
    ],
    "displayDate": "November 23, 2026",
    "pillText": "Institutional Unified",
    "pillClass": "cal-pill-unified",
    "shortTag": "Catch Up Plan Report",
    "title": "Catch Up Plan Report",
    "desc": "Catch Up Plan Report, completed on November 23, 2026.",
    "participants": "To be confirmed",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp isap",
    "isPastEvent": true
  },
  {
    "id": 101,
    "dates": [
      "2026-10-05"
    ],
    "displayDate": "October 05, 2026",
    "pillText": "Institutional Unified",
    "pillClass": "cal-pill-unified",
    "shortTag": "PSQ Quiz",
    "title": "34th Philippine Statistics Quiz (PSQ) Institutional Coordination & Coaching",
    "desc": "Institutional orientation, candidate selection, and preliminary elimination coaching for MCNP and ISAP student contenders and faculty statistical advisers competing in the annual Philippine Statistics Quiz (PSQ) provincial and regional competitions.",
    "participants": "Student Statistics Quiz Contestants, Mathematics/Statistics Faculty & Department Coaches",
    "venue": " RDC Secretariat Conference Room & Online Consultation",
    "lead": "Ms. Sharon & Ms. Jane (Institutional Statistical Coordinators)",
    "category": "stats mcnp isap",
    "isPastEvent": true
  },
  {
    "id": 102,
    "dates": [
      "2026-10-12",
      "2026-10-13"
    ],
    "displayDate": "October 12–13, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSMLS Defense",
    "title": "Bachelor of Science in Medical Laboratory Science (BSMLS) Final Thesis Defense (Days 1–2)",
    "desc": "Comprehensive final oral thesis defense examinations, statistical verification, and oral deliberations for graduating BSMLS research candidate groups presenting completed laboratory and clinical diagnostic studies.",
    "participants": "Graduating BSMLS Student Proponents, Laboratory Advisers & Technical Defense Panel",
    "venue": " MCNP Health Sciences Defense Amphitheater / AVR",
    "lead": "Department of Medical Laboratory Science & RDC Defense Committee",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": 103,
    "dates": [
      "2026-10-12",
      "2026-10-13"
    ],
    "displayDate": "October 12–13, 2026",
    "pillText": "ISAP Multidisciplinary",
    "pillClass": "cal-pill-isap",
    "shortTag": "BSTM 3 Defense",
    "title": "BS Tourism Management (BSTM Level 3) Research Proposal Defense",
    "desc": "Formal title and methodology proposal defense colloquium for 3rd-Year BS Tourism Management research groups presenting regional tourism potential, heritage preservation, and hospitality management investigations.",
    "participants": "BSTM 3rd-Year Research Proponents, Thesis Advisers & Interdisciplinary Evaluation Panel",
    "venue": " ISAP Hospitality Center / Case Room 2",
    "lead": "College of Hospitality & Tourism Management & RDC Research Panel",
    "category": "isap",
    "isPastEvent": true
  },
  {
    "id": 104,
    "dates": [
      "2026-10-14",
      "2026-10-15"
    ],
    "displayDate": "October 14–15, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3B Defense",
    "title": "Bachelor of Science in Nursing (BSN Level 3, Section B) Research Proposal Defense",
    "desc": "Institutional proposal hearings and methodology evaluations for BSN 3B student investigator groups presenting epidemiological, clinical bedside, and community health interventions for ethical and protocol clearance.",
    "participants": "BSN Level 3 Section B Proponents, Clinical Instructors & Nursing Research Panel",
    "venue": " MCNP Nursing Amphitheater / AVR 1",
    "lead": "College of Nursing & RDC Defense Committee",
    "category": "mcnp ethics",
    "isPastEvent": true
  },
  {
    "id": 105,
    "dates": [
      "2026-10-15"
    ],
    "displayDate": "October 15, 2026",
    "pillText": "Institutional Unified",
    "pillClass": "cal-pill-unified",
    "shortTag": "Research Colloq.",
    "title": "Student & Graduate Research Presentation Colloquium",
    "desc": "Institutional oral research dissemination session and peer review presentations showcasing notable student capstones, clinical theses, and graduate academic projects.",
    "participants": "Selected Undergraduate & Graduate Student Presenters, Faculty Research Mentors, Peer Reviewers",
    "venue": " MCNP-ISAP Audio-Visual Center (AVC) & Livestream",
    "lead": "RDC Secretariat & Academic Research Coordinators",
    "category": "mcnp isap",
    "isPastEvent": true
  },
  {
    "id": 106,
    "dates": [
      "2026-10-15",
      "2026-10-16"
    ],
    "displayDate": "October 15–16, 2026",
    "pillText": "Consortium & Grants",
    "pillClass": "cal-pill-unified",
    "shortTag": "CVHRDC Meeting",
    "title": "DOST Cagayan Valley Health Research and Development Consortium (CVHRDC) 3rd Quarter Meeting",
    "desc": "Official regional consortium quarterly assembly with DOST Region 02 CVHRDC executive council, evaluating regional health research priorities, collaborative grants, and multi-institutional project allocations.",
    "participants": "Institutional Consortium Representatives, RDC Director, Lead Health Researchers & DOST Delegates",
    "venue": " DOST Regional Office 02 / CVHRDC Boardroom & Virtual Bridge",
    "lead": "Sir Ryan (RDC Secretariat / CVHRDC Institutional Liaison)",
    "category": "grants mcnp isap",
    "isPastEvent": true
  },
  {
    "id": 107,
    "dates": [
      "2026-10-16"
    ],
    "displayDate": "October 16, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSMLS Defense",
    "title": "Bachelor of Science in Medical Laboratory Science (BSMLS) Final Thesis Defense (Day 3)",
    "desc": "Continuation of final oral defense deliberations and manuscript validations for remaining BSMLS graduating candidate groups before submission for binding and journal packaging.",
    "participants": "BSMLS Candidate Groups & Board of Evaluators",
    "venue": " MCNP Health Sciences Defense Amphitheater",
    "lead": "Department of Medical Laboratory Science & Research Panel",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": 108,
    "dates": [
      "2026-10-19",
      "2026-10-20"
    ],
    "displayDate": "October 19–20, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSMLS Defense",
    "title": "Bachelor of Science in Medical Laboratory Science (BSMLS) Final Thesis Defense (Concluding Clusters)",
    "desc": "Final round of oral examinations, statistical model defense, and rubric scoring for the concluding batches of BSMLS thesis proponents.",
    "participants": "BSMLS Finalists, Department Advisers & Panel Chairs",
    "venue": " MCNP Health Sciences Defense Amphitheater",
    "lead": "Department of Medical Laboratory Science & RDC Panel",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": 109,
    "dates": [
      "2026-10-20"
    ],
    "displayDate": "October 20, 2026 (1:30 PM)",
    "pillText": "Grants & Inter-Agency",
    "pillClass": "cal-pill-unified",
    "shortTag": "CPD Meeting",
    "title": "Commission on Population and Development (CPD / POPCOM) Institutional Partnership Meeting",
    "desc": "Inter-agency consultative session and demographic research alignment meeting with the Commission on Population and Development (CPD Region II / POPCOM) at 1:30 PM, focusing on adolescent health data, family planning, and population dynamics research.",
    "participants": "RDC Directorate, Health & Social Sciences Researchers, CPD Regional Officers",
    "venue": " RDC Executive Conference Room & Hybrid Zoom",
    "lead": "Sir Ryan (RDC Secretariat)",
    "category": "grants isap mcnp",
    "isPastEvent": true
  },
  {
    "id": 110,
    "dates": [
      "2026-10-21"
    ],
    "displayDate": "October 21, 2026",
    "pillText": "Institutional Unified",
    "pillClass": "cal-pill-unified",
    "shortTag": "Block Rosary",
    "title": "Institutional Block Rosary & October Marian Devotion",
    "desc": "Traditional October Marian Month institutional block rosary prayer gathering hosted by the Research and Development Center community, fostering institutional unity, reflection, and spiritual solidarity across twin campuses.",
    "participants": "RDC Staff, Faculty Researchers, Student Proponents, Campus Community",
    "venue": " RDC Secretariat Prayer Alcove & Campus Chapel",
    "lead": "Institutional Campus Ministry & RDC Community",
    "category": "mcnp isap",
    "isPastEvent": true
  },
  {
    "id": 111,
    "dates": [
      "2026-10-21",
      "2026-10-22"
    ],
    "displayDate": "October 21–22, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3A Defense",
    "title": "Bachelor of Science in Nursing (BSN Level 3, Section A) Research Proposal Defense",
    "desc": "Proposal defense hearings and clinical methodology vetting for BSN Level 3 Section A researcher cohorts, addressing specialized maternal-child health, patient safety, and geriatric nursing care.",
    "participants": "BSN Level 3 Section A Proponents, Clinical Preceptors & Defense Panelists",
    "venue": " MCNP Nursing Amphitheater / AVR 1",
    "lead": "College of Nursing & RDC Defense Committee",
    "category": "mcnp ethics",
    "isPastEvent": true
  },
  {
    "id": 114,
    "dates": [
      "2026-10-23"
    ],
    "displayDate": "October 23, 2026",
    "pillText": "ISAP Multidisciplinary",
    "pillClass": "cal-pill-isap",
    "shortTag": "BSIT 4 Final Defense",
    "title": "Bachelor of Science in Information Technology (BSIT Level 4) Final Thesis Defense",
    "desc": "Comprehensive final capstone project and thesis defense examinations, software demonstration, systems architecture vetting, and technical evaluation for graduating BSIT 4th-Year research groups.",
    "participants": "BSIT 4th-Year Graduating Proponents, Capstone Advisers & IT Defense Panel",
    "venue": " ISAP College of Information Technology (CICT) Computer Laboratory / AVR",
    "lead": "College of Information Technology & Engineering & RDC Defense Committee",
    "category": "isap",
    "isPastEvent": true
  },
  {
    "id": 112,
    "dates": [
      "2026-10-26",
      "2026-10-27"
    ],
    "displayDate": "October 26–27, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3N Defense",
    "title": "Bachelor of Science in Nursing (BSN Level 3, Section N) Research Proposal Defense",
    "desc": "Title and methodology defense colloquium for BSN Level 3 Section N research groups presenting acute care protocols, disaster risk management in healthcare, and community health nursing inquiries.",
    "participants": "BSN Level 3 Section N Proponents, Academic Advisers & Examining Panel",
    "venue": " MCNP Nursing Amphitheater / AVR 1",
    "lead": "College of Nursing & RDC Defense Committee",
    "category": "mcnp ethics",
    "isPastEvent": true
  },
  {
    "id": 113,
    "dates": [
      "2026-10-28",
      "2026-10-29"
    ],
    "displayDate": "October 28–29, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3D Defense",
    "title": "Bachelor of Science in Nursing (BSN Level 3, Section D) Research Proposal Defense",
    "desc": "Concluding cohort research proposal defense for BSN Level 3 Section D student researchers, focusing on instrument validation, ethics compliance, and data collection frameworks.",
    "participants": "BSN Level 3 Section D Proponents, Thesis Committee & Nursing Faculty",
    "venue": " MCNP Nursing Amphitheater / AVR 1",
    "lead": "College of Nursing & RDC Defense Committee",
    "category": "mcnp ethics",
    "isPastEvent": true
  },
  {
    "id": 115,
    "dates": [
      "2026-11-03",
      "2026-11-04",
      "2026-11-05"
    ],
    "displayDate": "November 3–5, 2026",
    "pillText": "ISAP Multidisciplinary",
    "pillClass": "cal-pill-isap",
    "shortTag": "BSTM Final",
    "title": "BSTM Final Defense",
    "desc": "Final Defense for BSTM, completed as posted on the November schedule board.",
    "participants": "BSTM",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "isap",
    "isPastEvent": true
  },
  {
    "id": 117,
    "dates": [
      "2026-11-06"
    ],
    "displayDate": "November 6, 2026",
    "pillText": "ISAP Multidisciplinary",
    "pillClass": "cal-pill-isap",
    "shortTag": "BSCA Final",
    "title": "BSCA Final Defense",
    "desc": "Final Defense for BSCA, completed as posted on the November schedule board.",
    "participants": "BSCA",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "isap",
    "isPastEvent": true
  },
  {
    "id": 118,
    "dates": [
      "2026-11-06"
    ],
    "displayDate": "November 6, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3D Proposal",
    "title": "BSN 3D Proposal Defense",
    "desc": "Proposal Defense for BSN 3D, completed as posted on the November schedule board.",
    "participants": "BSN 3D",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "status": "archived",
    "id": 119,
    "dates": [
      "2026-11-09"
    ],
    "displayDate": "November 9, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3 Proposal",
    "title": "BSN 3 Proposal Defense",
    "desc": "Proposal Defense for BSN 3, as posted on the November schedule board. Section, time and venue to be confirmed.",
    "participants": "BSN 3 (section to be confirmed)",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": 120,
    "dates": [
      "2026-11-09"
    ],
    "displayDate": "November 9, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3P Proposal",
    "title": "BSN 3P Proposal Defense",
    "desc": "Proposal Defense for BSN 3P, completed as posted on the November schedule board.",
    "participants": "BSN 3P",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": "past-event-community-needs-assessment",
    "cardId": "event-community-needs-assessment",
    "isPastEvent": true,
    "dates": [
      "2026-09-25"
    ],
    "displayDate": "Sep 25, 2026",
    "pillText": "RDC & CESO Collaboration",
    "pillClass": "cal-pill-past",
    "shortTag": "Community Needs",
    "title": "From Community Needs to Responsive Extension Programs",
    "desc": "The MCNP–ISAP Research and Development Center (RDC), in collaboration with the Community Extension Services Office (CESO), presented the results of the Communit...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/community-assessment-1.jpg"
  },
  {
    "id": "past-event-data-infographics",
    "cardId": "event-data-infographics",
    "isPastEvent": true,
    "dates": [
      "2026-09-25"
    ],
    "displayDate": "Sep 25, 2026",
    "pillText": "Statistical Month 2026",
    "pillClass": "cal-pill-past",
    "shortTag": "Data Infographics",
    "title": " Turning Data into Meaningful Stories",
    "desc": "The MCNP–ISAP Research and Development Center conducted the Statistical Month 2026: Data Interpretation and Infographics Activity on September 25, 2026. The act...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/data-interpretation-5.jpg"
  },
  {
    "id": "past-event-poster-art-showcase",
    "cardId": "event-poster-art-showcase",
    "isPastEvent": true,
    "dates": [
      "2026-09-24"
    ],
    "displayDate": "Sep 24, 2026",
    "pillText": "Poster Art Showcase",
    "pillClass": "cal-pill-past",
    "shortTag": "Data Art Showcase",
    "title": " When Data Finds Its Voice Through Art",
    "desc": "The Sep 24 showcase featured winning entries from the Sep 23 MCNP–ISAP Statistical Month Poster-Making Contest, highlighting how creativity can turn statistical concepts into visual stories.",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/poster-activity-1.jpg"
  },
  {
    "id": "past-event-poster-making-activity",
    "cardId": "event-poster-making-activity",
    "isPastEvent": true,
    "dates": [
      "2026-09-23"
    ],
    "displayDate": "Sep 23, 2026",
    "pillText": "Institutional Competition",
    "pillClass": "cal-pill-past",
    "shortTag": "Poster Making",
    "title": " Where Creativity Meets Statistics",
    "desc": "The MCNP–ISAP Research and Development Center conducted the Statistical Month 2026 Poster-Making Activity on September 23, 2026. Participants transformed statis...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/poster-activity-19.jpg"
  },
  {
    "id": "past-event-tourism-defense",
    "cardId": "event-tourism-defense",
    "isPastEvent": true,
    "dates": [
      "2026-09-22",
      "2026-09-23"
    ],
    "displayDate": "Sep 22–23, 2026",
    "pillText": "BS Tourism Management",
    "pillClass": "cal-pill-past",
    "shortTag": "Tourism Defense",
    "title": "BS Tourism Management Students Connect Research Proposals with Global Goals",
    "desc": "BS Tourism Management students successfully presented and defended their research proposals on September 22–23, 2026, demonstrating their developing competence ...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/tourism-defense-1.jpg"
  },
  {
    "id": "past-event-statistical-quiz-bee",
    "cardId": "event-statistical-quiz-bee",
    "isPastEvent": true,
    "dates": [
      "2026-09-21"
    ],
    "displayDate": "Sep 21, 2026",
    "pillText": "Statistical Month Quiz Bee",
    "pillClass": "cal-pill-past",
    "shortTag": "Stats Quiz Bee",
    "title": " Numbers, Knowledge, and a Winning Spirit!",
    "desc": "The MCNP–ISAP Statistical Month Institutional Quiz Bee brought students together on September 21, 2026, to test their knowledge of statistics and celebrate the ...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/quiz-bee-13.jpg"
  },
  {
    "id": "past-event-data-skills",
    "cardId": "event-data-skills",
    "isPastEvent": true,
    "dates": [
      "2026-09-17",
      "2026-09-18"
    ],
    "displayDate": "Sep 17–18, 2026",
    "pillText": "Professional Development",
    "pillClass": "cal-pill-past",
    "shortTag": "Health Data Skills",
    "title": "Strengthening Data Skills for Better Health Research",
    "desc": "RDC staff from MCNP and ISAP participated in the Training on Data Analytics and Data Presentation for Health Research held on September 17–18, 2026, at Philippi...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/health-research-analytics-1.jpg"
  },
  {
    "id": "past-event-pharmacy-research",
    "cardId": "event-pharmacy-research",
    "isPastEvent": true,
    "dates": [
      "2026-09-17",
      "2026-09-18"
    ],
    "displayDate": "Sep 17–18, 2026",
    "pillText": "BS Pharmacy",
    "pillClass": "cal-pill-past",
    "shortTag": "Pharmacy Research",
    "title": "Pharmacy Research with Purpose: Every Study, a Goal and an Impact",
    "desc": "BS Pharmacy students presented and defended their research proposals on September 17–18, 2026, at the Research Office. Beyond demonstrating their knowledge and ...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/pharmacy-defense-1.jpg"
  },
  {
    "id": "past-event-problems-to-purpose",
    "cardId": "event-problems-to-purpose",
    "isPastEvent": true,
    "dates": [
      "2026-09-16"
    ],
    "displayDate": "Sep 16, 2026",
    "pillText": "General Education Department",
    "pillClass": "cal-pill-past",
    "shortTag": "Problems to Purpose",
    "title": "From Problems to Purpose: Strengthening Research Capacity",
    "desc": "The General Education Department, in collaboration with the MCNP–ISAP Research and Development Center, conducted a Research Colloquium and Capacity-Building Pro...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/colloquium-1.jpg"
  },
  {
    "id": "past-event-leading-through-inquiry",
    "cardId": "event-leading-through-inquiry",
    "isPastEvent": true,
    "dates": [
      "2026-09-16"
    ],
    "displayDate": "Sep 16, 2026",
    "pillText": "Academic Heads",
    "pillClass": "cal-pill-past",
    "shortTag": "Inquiry & Evidence",
    "title": "Leading Through Inquiry, Improving Through Evidence",
    "desc": "The MCNP–ISAP Research and Development Center conducted the Academic Heads Research Proposal Defense on September 16, 2026, featuring research proposals from th...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/proposal-defense-sep16-1.jpg"
  },
  {
    "id": "past-event-numbers-to-narratives",
    "cardId": "event-numbers-to-narratives",
    "isPastEvent": true,
    "dates": [
      "2026-09-15"
    ],
    "displayDate": "Sep 15, 2026",
    "pillText": "Data Appreciation",
    "pillClass": "cal-pill-past",
    "shortTag": "Data Narratives",
    "title": "From Numbers to Narratives: Making Data Meaningful",
    "desc": "The MCNP–ISAP Research and Development Center conducted the Stat. Month Data Appreciation Seminar via Zoom on September 15, 2026, with first-year students and f...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/stat-seminar-1.png"
  },
  {
    "id": "past-event-research-leadership",
    "cardId": "event-research-leadership",
    "isPastEvent": true,
    "dates": [
      "2026-09-09"
    ],
    "displayDate": "Sep 9, 2026",
    "pillText": "Academic Heads",
    "pillClass": "cal-pill-past",
    "shortTag": "Research Leadership",
    "title": "Research Leadership in Action",
    "desc": "The MCNP–ISAP Research and Development Center conducted the Academic Heads Research Proposal Defense on September 9, 2026. Academic leaders presented and defend...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/proposal-defense-sep9-1.jpg"
  },
  {
    "id": "past-event-innovation-to-opportunity",
    "cardId": "event-innovation-to-opportunity",
    "isPastEvent": true,
    "dates": [
      "2026-09-09",
      "2026-09-10",
      "2026-09-11"
    ],
    "displayDate": "Sep 9–11, 2026",
    "pillText": "Cagayan Valley STI Week",
    "pillClass": "cal-pill-past",
    "shortTag": "Innovation Funding",
    "title": "From Innovation to Opportunity: Advancing Ideas for Possible Funding",
    "desc": "Faculty delegates from MCNP and ISAP participated in the 2026 Cagayan Valley Regional Science, Technology, and Innovation Week, held on September 9–11, 2026, in...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/sti-week-1.jpg"
  },
  {
    "id": "past-event-research-sees-everyone",
    "cardId": "event-research-sees-everyone",
    "isPastEvent": true,
    "dates": [
      "2026-09-09",
      "2026-09-10"
    ],
    "displayDate": "Sep 9–10, 2026",
    "pillText": "Regional Seminar-Training",
    "pillClass": "cal-pill-past",
    "shortTag": "Gender-Responsive",
    "title": "Research That Sees Everyone: Advancing Knowledge through a Gender-Responsive Lens",
    "desc": "MCNP–ISAP personnel participated in the Regional Seminar-Training on Gender Research, held on September 9–10, 2026, at CSU Andrews Campus, Tuguegarao City. The ...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/gender-research-1.jpg"
  },
  {
    "id": "past-event-samples-to-statistics",
    "cardId": "event-samples-to-statistics",
    "isPastEvent": true,
    "dates": [
      "2026-08-28"
    ],
    "displayDate": "Aug 28, 2026",
    "pillText": "Episode 2",
    "pillClass": "cal-pill-past",
    "shortTag": "Samples to Stats",
    "title": "From Samples to Statistics: Turning Data into Meaningful Discoveries",
    "desc": "The ISAP High School Research Summit–Episode 2, held online on August 28, 2026, featured Dr. Ryan C. Fontanilla on Sampling Techniques and Research Designs and ...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/research-summit-1.jpg"
  },
  {
    "id": "past-event-sdg-spot-launch",
    "cardId": "event-sdg-spot-launch",
    "isPastEvent": true,
    "dates": [
      "2026-08-28"
    ],
    "displayDate": "Aug 28, 2026",
    "pillText": "Research for the Goals",
    "pillClass": "cal-pill-past",
    "shortTag": "SDG Spot Launch",
    "title": "Pick a Goal. Raise Your Flag. Make Your Impact.",
    "desc": "The SDG SPOT @ RDC: Research for the Goals officially came to life through its soft opening on August 28, 2026, in front of the Research and Development Center....",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/sdg-spot-1.jpg"
  },
  {
    "id": "past-event-equipping-students",
    "cardId": "event-equipping-students",
    "isPastEvent": true,
    "dates": [
      "2026-08-24"
    ],
    "displayDate": "Aug 24, 2026",
    "pillText": "Community Extension Services",
    "pillClass": "cal-pill-past",
    "shortTag": "Student Community",
    "title": "Equipping Students for Meaningful Community Engagement",
    "desc": "The MCNP–ISAP Community Extension Services Office conducted the seminar and field orientation titled &ldquo;Listening to the Community: Qualitative Data Gatheri...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/community-ext-1.jpg"
  },
  {
    "id": "past-event-general-assembly",
    "cardId": "event-general-assembly",
    "isPastEvent": true,
    "dates": [
      "2026-08-24"
    ],
    "displayDate": "Aug 24, 2026",
    "pillText": "MCNP–ISAP RDC",
    "pillClass": "cal-pill-past",
    "shortTag": "General Assembly",
    "title": "Strengthening Research Through Shared Direction",
    "desc": "The MCNP–ISAP Research and Development Center convened its General Assembly 2026 on August 24, bringing together RDC personnel and research focal persons to rev...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/assembly-1.jpg"
  },
  {
    "id": "past-event-health-research-collaboration",
    "cardId": "event-health-research-collaboration",
    "isPastEvent": true,
    "dates": [
      "2026-08-19",
      "2026-08-20"
    ],
    "displayDate": "Aug 19–20, 2026",
    "pillText": "RRF Technical Review",
    "pillClass": "cal-pill-past",
    "shortTag": "Health Collab",
    "title": "Advancing Health Research Through Collaboration",
    "desc": "MCNP and ISAP proudly co-hosted the Regional Research Fund (RRF) Technical Review Board Evaluation on August 19–20, 2026, in partnership with DOST–Cagayan Valle...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/health-research-1.jpg"
  },
  {
    "id": "past-event-icir-2026",
    "cardId": "event-icir-2026",
    "isPastEvent": true,
    "dates": [
      "2026-08-07"
    ],
    "displayDate": "Aug 07, 2026",
    "pillText": "ISAP-K Conference",
    "pillClass": "cal-pill-past",
    "shortTag": "ICIR 2026",
    "title": "Research for Sustainable Impact",
    "desc": "The 1st ISAP-K Conference on Interdisciplinary Research (ICIR 2026), themed \"Unifying Perspectives: Empowering Student Investigators Across Disciplines to Advan...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/icir-1.jpg"
  },
  {
    "id": "past-event-cbcp-ust-collab",
    "cardId": "event-cbcp-ust-collab",
    "isPastEvent": true,
    "dates": [
      "2024-11-17"
    ],
    "displayDate": "Nov 17, 2024",
    "pillText": "MCNP-ISAP RDC",
    "pillClass": "cal-pill-past",
    "shortTag": "CBCP-UST Collab",
    "title": "RDC Joins CBCP-UST Collaborative Project on Catholic Christianity",
    "desc": "The MCNP-ISAP Research and Development Center, led by Research Director Ryan C. Fontanilla, participated in the CBCP and University of Santo Tomas project at th...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/1.jpg"
  },
  {
    "id": "past-event-fontanilla-tejada-collab",
    "cardId": "event-fontanilla-tejada-collab",
    "isPastEvent": true,
    "dates": [
      "2024-10-08"
    ],
    "displayDate": "Oct 08, 2024",
    "pillText": "Research Collaboration",
    "pillClass": "cal-pill-past",
    "shortTag": "Research Collab",
    "title": "Research Director Ryan C. Fontanilla and IT Dean Engr. Myke Albert Tejada Participate in Collaborative Study",
    "desc": "Research Director Ryan C. Fontanilla and IT Dean Engr. Myke Albert Tejada represented MCNP and ISAP at the Archdiocese of Tuguegarao meeting for the CBCP-UST in...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/fontanilla-tejada-1.jpg"
  },
  {
    "id": "past-event-rdafest-champion-2024",
    "cardId": "event-rdafest-champion-2024",
    "isPastEvent": true,
    "dates": [
      "2024-10-03",
      "2024-10-04"
    ],
    "displayDate": "Oct 03–04, 2024",
    "pillText": "RDaFest 2024",
    "pillClass": "cal-pill-past",
    "shortTag": "RDAFest Champion",
    "title": "Region 2 Emerges as Overall Champion",
    "desc": "Representing Cagayan Valley, delegates from USLT, MCNP, SFC, QSU Cabarroguis, and SMU secured the Overall Champion title at the 2024 Regional Data Festival for ...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/rdafest-champion-1.jpg"
  },
  {
    "id": "past-event-stats-color-fun-run",
    "cardId": "event-stats-color-fun-run",
    "isPastEvent": true,
    "dates": [
      "2024-10-04"
    ],
    "displayDate": "Oct 04, 2024",
    "pillText": "Color Fun Run",
    "pillClass": "cal-pill-past",
    "shortTag": "Stats Fun Run",
    "title": "School Statisticians Join the 35th National Statistics Month Color Fun Run",
    "desc": "Ms. Cristine Kae Aragon and Ms. Guadalupe Agabin represented their institution in the Philippine Statistics Authority event in Tuguegarao City, promoting awaren...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/stats-colorrun-1.jpg"
  },
  {
    "id": "past-event-lapus-rdafest-2024",
    "cardId": "event-lapus-rdafest-2024",
    "isPastEvent": true,
    "dates": [
      "2024-10-03",
      "2024-10-04"
    ],
    "displayDate": "Oct 03–04, 2024",
    "pillText": "RDaFest 2024",
    "pillClass": "cal-pill-past",
    "shortTag": "RDAFest Delegate",
    "title": "Wendy Mae G. Lapus Represents ISAP at Regional Data Festival",
    "desc": "Ms. Lapus presented \"A Relationship Study between Job Demands, Resources, and Personnel Motivation in HEIs: The Case of the International School of Asia and the...",
    "participants": "MCNP & ISAP Faculty, Students & Researchers",
    "venue": " MCNP & ISAP Campus",
    "lead": "RDC & Partner Academic Departments",
    "category": "past",
    "img": "upload/lapus-rdafest-1.jpg"
  },
  {
    "id": 121,
    "dates": [
      "2026-11-11",
      "2026-11-12"
    ],
    "displayDate": "November 11–12, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3F Proposal",
    "title": "BSN 3F Proposal Defense",
    "desc": "Proposal Defense for BSN 3F, completed as posted on the November schedule board.",
    "participants": "BSN 3F",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": 122,
    "dates": [
      "2026-11-12"
    ],
    "displayDate": "November 12, 2026",
    "pillText": "ISAP Multidisciplinary",
    "pillClass": "cal-pill-isap",
    "shortTag": "BSCRIM Final",
    "title": "BSCRIM Final Defense",
    "desc": "Final Defense for BSCRIM, completed as posted on the November schedule board.",
    "participants": "BSCRIM",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "isap",
    "isPastEvent": true
  },
  {
    "id": 123,
    "dates": [
      "2026-11-13"
    ],
    "displayDate": "November 13, 2026",
    "pillText": "Institutional Unified",
    "pillClass": "cal-pill-unified",
    "shortTag": "HS Faculty Proposal",
    "title": "HS Faculty Proposal Defense",
    "desc": "Proposal Defense for HS Faculty, completed as posted on the November schedule board.",
    "participants": "HS Faculty",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp isap",
    "isPastEvent": true
  },
  {
    "status": "archived",
    "id": 116,
    "dates": [
      "2026-11-04"
    ],
    "displayDate": "November 4, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3R Proposal",
    "title": "BSN 3R Proposal Defense",
    "desc": "Proposal Defense for BSN 3R, as posted on the November schedule board. Time and venue to be confirmed.",
    "participants": "BSN 3R",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp",
    "isPastEvent": true
  },
  {
    "id": 124,
    "dates": [
      "2026-11-16"
    ],
    "displayDate": "November 16, 2026",
    "pillText": "MCNP Health Sciences",
    "pillClass": "cal-pill-mcnp",
    "shortTag": "BSN 3I Proposal",
    "title": "BSN 3I Proposal Defense",
    "desc": "Proposal Defense for BSN 3I, completed on November 16, 2026.",
    "participants": "BSN 3I",
    "venue": "To be confirmed",
    "lead": "To be confirmed",
    "category": "mcnp",
    "isPastEvent": true
  }
];

function calendarEventStatusBadge(event) {
  if (event.isPastEvent) {
    return event.status === 'archived'
      ? '<span class="cal-pill cal-pill-past cal-pill-archived">Archived Schedule</span>'
      : '<span class="cal-pill cal-pill-past">Completed Event</span>';
  }
  return event.status === 'confirmed'
    ? '<span class="cal-pill cal-pill-mcnp cal-pill-confirmed">Confirmed</span>'
    : '<span class="cal-pill cal-pill-unified cal-pill-tentative">Tentative</span>';
}

function initCalendarSchedule() {
  const summary = document.getElementById('nextConfirmedEvent');
  const detailsButton = document.getElementById('nextConfirmedEventDetails');
  const scheduledRows = document.getElementById('calendarScheduledRows');
  if (!summary || !detailsButton || !scheduledRows) return;

  const scheduled = window.trainingCalendarEvents.filter(event => !event.isPastEvent);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila', dateStyle: 'short' }).format(new Date());
  const next = scheduled
    .filter(event => event.status === 'confirmed')
    .flatMap(event => event.dates.map(date => ({ event, date })))
    .filter(entry => entry.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  if (next) {
    summary.textContent = next.event.title + ' (' + next.event.displayDate + ')';
    detailsButton.hidden = false;
    detailsButton.addEventListener('click', () => window.jumpToCalendarDate(next.date));
  }

  scheduled.forEach(event => {
    const existingRow = document.querySelector(`.calendar-row[data-event-id="${event.id}"]`);
    if (existingRow) {
      existingRow.querySelector('.cal-title-cell').insertAdjacentHTML('afterbegin', calendarEventStatusBadge(event));
      return;
    }

    const row = scheduledRows.insertRow();
    row.className = 'calendar-row';
    row.dataset.eventId = event.id;
    row.dataset.category = event.category || '';

    const dateCell = row.insertCell();
    dateCell.className = 'cal-date-cell';
    dateCell.textContent = event.displayDate;

    const titleCell = row.insertCell();
    titleCell.className = 'cal-title-cell';
    titleCell.insertAdjacentHTML('afterbegin', calendarEventStatusBadge(event));
    const title = document.createElement('h4');
    title.textContent = event.title;
    const description = document.createElement('div');
    description.className = 'cal-title-desc';
    description.textContent = event.desc;
    titleCell.append(title, description);

    const participantsCell = row.insertCell();
    participantsCell.className = 'cal-participants-cell';
    participantsCell.textContent = event.participants || 'To be confirmed';

    const venueCell = row.insertCell();
    venueCell.className = 'cal-venue-cell';
    venueCell.textContent = [event.venue, event.lead].filter(Boolean).join(' / ') || 'Venue and lead: To be confirmed';
  });
}

window.getAllCalendarEvents = function() {
  const roadmapEvents = window.trainingCalendarEvents || [];
  const pastEvents = window.pastCalendarEvents || [];
  return [...roadmapEvents, ...pastEvents];
};

window.interactiveCalState = {
  year: 2026,
  month: 11,
  selectedDate: '2026-12-01'
};

const CAL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

window.renderInteractiveCalendar = function(year, month) {
  const grid = document.getElementById('calDaysGrid');
  const monthLabel = document.getElementById('calCurrentMonthLabel');
  const jumpSelect = document.getElementById('calMonthJumpSelect');
  if (!grid || !monthLabel) return;

  window.interactiveCalState.year = year;
  window.interactiveCalState.month = month;

  monthLabel.textContent = `${CAL_MONTH_NAMES[month]} ${year}`;

  // Sync jump dropdown if matched
  const ymKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  if (jumpSelect) {
    const matchingOption = Array.from(jumpSelect.options).find(opt => opt.value === ymKey);
    if (matchingOption) {
      jumpSelect.value = ymKey;
    }
  }

  grid.innerHTML = '';

  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 = Sun, 6 = Sat
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  // Preceding month padding days
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const cell = document.createElement('div');
    cell.className = 'cal-day-cell other-month';
    cell.innerHTML = `<span class="day-number">${prevMonthDays - i}</span>`;
    grid.appendChild(cell);
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dayStr = String(day).padStart(2, '0');
    const monthStr = String(month + 1).padStart(2, '0');
    const dateStr = `${year}-${monthStr}-${dayStr}`;

    const cell = document.createElement('div');
    cell.className = 'cal-day-cell';
    cell.setAttribute('data-date', dateStr);

    const matchingEvents = window.getAllCalendarEvents().filter(e => e.dates.includes(dateStr));
    const hasEvent = matchingEvents.length > 0;
    const hasPast = matchingEvents.some(e => e.isPastEvent);
    const hasRoadmap = matchingEvents.some(e => !e.isPastEvent);

    if (hasEvent) {
      cell.classList.add('has-event');
      if (hasPast && !hasRoadmap) {
        cell.classList.add('has-past-event');
      }
      cell.title = matchingEvents.map(e => e.title).join(' | ');
    }

    if (dateStr === window.interactiveCalState.selectedDate) {
      cell.classList.add('selected');
    }

    let cellHTML = `<span class="day-number">${day}</span>`;
    if (grid.hasAttribute('data-schedule-status') && matchingEvents.some(event => !event.isPastEvent && event.status !== 'confirmed')) {
      cellHTML += '<span class="calendar-tentative-marker">Tentative</span>';
    }
    if (hasEvent) {
      if (matchingEvents.length === 1) {
        cellHTML += `<span class="day-event-tag" title="${matchingEvents[0].title}">${matchingEvents[0].shortTag}</span>`;
      } else {
        cellHTML += `<span class="day-event-tag" title="${matchingEvents.map(e => e.title).join(' | ')}">${matchingEvents[0].shortTag} +${matchingEvents.length - 1}</span>`;
      }
    }
    cell.innerHTML = cellHTML;

    cell.addEventListener('click', function() {
      window.selectCalendarDate(dateStr, matchingEvents);
    });

    grid.appendChild(cell);
  }

  // Trailing month padding days to complete grid row (multiple of 7)
  const totalCells = firstDayOfWeek + daysInMonth;
  const trailingCells = (7 - (totalCells % 7)) % 7;
  for (let i = 1; i <= trailingCells; i++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day-cell other-month';
    cell.innerHTML = `<span class="day-number">${i}</span>`;
    grid.appendChild(cell);
  }
};

window.selectCalendarDate = function(dateStr, directMatchingEvents) {
  const dateChanged = window.interactiveCalState.selectedDate !== dateStr;
  window.interactiveCalState.selectedDate = dateStr;

  // Highlight selected cell in grid
  const allCells = document.querySelectorAll('.cal-day-cell:not(.other-month)');
  allCells.forEach(cell => {
    if (cell.getAttribute('data-date') === dateStr) {
      cell.classList.add('selected');
    } else {
      cell.classList.remove('selected');
    }
  });

  const matchingEvents = directMatchingEvents || window.getAllCalendarEvents().filter(e => e.dates.includes(dateStr));
  const dateHeader = document.getElementById('inspectorSelectedDateLabel');
  const badgeWrap = document.getElementById('inspectorBadgeWrap');
  const contentWrap = document.getElementById('inspectorContent');

  if (!contentWrap) return;
  contentWrap.toggleAttribute('data-date-changed', dateChanged);

  const parts = dateStr.split('-');
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const dObj = new Date(y, m, d);
  const formattedDateTitle = dObj.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  if (dateHeader) {
    dateHeader.textContent = formattedDateTitle;
  }

  if (matchingEvents.length === 1) {
    const event = matchingEvents[0];
    if (badgeWrap) {
      badgeWrap.innerHTML = `${calendarEventStatusBadge(event)} <span class="cal-pill ${event.pillClass || 'cal-pill-past'}">${event.pillText}</span>`;
    }

    let actionsHTML = '';
    if (event.isPastEvent && event.cardId) {
      actionsHTML = `
        <div class="inspector-actions">
          <button type="button" class="btn btn-sm btn-primary" onclick="window.openEventModalById('${event.cardId}')" style="font-size: 0.82rem; padding: 0.45rem 1rem;">
             Read Full Story &amp; Photos
          </button>
          <button type="button" class="btn btn-sm btn-outline" onclick="window.scrollToArticleCard('${event.cardId}')" style="font-size: 0.82rem; padding: 0.45rem 1rem;">
             View in Highlights Grid
          </button>
        </div>
      `;
    } else {
      actionsHTML = `
        <div class="inspector-actions">
          ${document.querySelector(`.calendar-row[data-event-id="${event.id}"]`) ? `<button type="button" class="btn btn-sm btn-primary" onclick="window.scrollToTableEvent(${event.id})" style="font-size: 0.82rem; padding: 0.45rem 1rem;">
             Highlight in Schedule Table
          </button>` : ''}
          <a href="contact.html?inquiry=training" class="btn btn-sm btn-outline" style="font-size: 0.82rem; padding: 0.45rem 1rem;">
             Inquire About Event
          </a>
        </div>
      `;
    }

    contentWrap.innerHTML = `
      ${event.img ? `<img src="${event.img}" class="inspector-event-thumb" alt="${event.title}" loading="lazy">` : ''}
      <h4 class="inspector-event-title">${event.title}</h4>
      <div class="inspector-meta-item">
        <strong> Schedule:</strong>
        <span style="font-weight: 700; color: #1e5ea8;">${event.displayDate}</span>
      </div>
      <div class="inspector-event-desc">
        ${event.desc}
      </div>
      ${actionsHTML}
    `;
  } else if (matchingEvents.length > 1) {
    if (badgeWrap) {
      badgeWrap.innerHTML = `<span class="cal-pill cal-pill-unified">${matchingEvents.length} Events on this Date</span>`;
    }

    let itemsHTML = '';
    matchingEvents.forEach((ev) => {
      itemsHTML += `
        <div class="inspector-multi-event-item">
          <div style="display: flex; gap: 0.4rem; align-items: center; margin-bottom: 0.4rem; flex-wrap: wrap;">
            ${calendarEventStatusBadge(ev)}
            <span class="cal-pill ${ev.pillClass || 'cal-pill-past'}">${ev.pillText}</span>
          </div>
          ${ev.img ? `<img src="${ev.img}" class="inspector-event-thumb" alt="${ev.title}" style="height: 100px;" loading="lazy">` : ''}
          <h4 class="inspector-event-title" style="font-size: 1.05rem;">${ev.title}</h4>
          <p style="font-size: 0.84rem; color: #475569; margin: 0.35rem 0 0.6rem; line-height: 1.45;">${ev.desc}</p>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            ${ev.cardId ? `
              <button type="button" class="btn btn-sm btn-primary" onclick="window.openEventModalById('${ev.cardId}')" style="font-size: 0.78rem; padding: 0.35rem 0.85rem;">
                 Read Story &amp; Photos
              </button>
              <button type="button" class="btn btn-sm btn-outline" onclick="window.scrollToArticleCard('${ev.cardId}')" style="font-size: 0.78rem; padding: 0.35rem 0.85rem;">
                 View in Grid
              </button>
            ` : document.querySelector(`.calendar-row[data-event-id="${ev.id}"]`) ? `
              <button type="button" class="btn btn-sm btn-primary" onclick="window.scrollToTableEvent(${ev.id})" style="font-size: 0.78rem; padding: 0.35rem 0.85rem;">
                 Highlight in Table
              </button>
            ` : ''}
          </div>
        </div>
      `;
    });

    contentWrap.innerHTML = itemsHTML;
  } else {
    // Empty state
    if (badgeWrap) {
      badgeWrap.innerHTML = `<span style="font-size: 0.76rem; color: #64748b; font-weight: 600;">No Event Scheduled</span>`;
    }

    contentWrap.innerHTML = `
      <div class="inspector-empty">

        <div class="inspector-empty-title">No Workshop or Event on This Date</div>
        <div class="inspector-empty-desc">
          There are no research trainings or events recorded for <strong>${formattedDateTitle}</strong>. You can browse other scheduled dates on the calendar or jump to the next session.
        </div>
        <div style="display: flex; gap: 0.6rem; flex-wrap: wrap; justify-content: center; margin-top: 0.5rem;">
          <button type="button" class="btn btn-sm btn-primary" onclick="window.jumpToNextEvent('${dateStr}')" style="font-size: 0.82rem; padding: 0.45rem 0.95rem;">
            Jump to Next Event
          </button>
          <a href="contact.html?inquiry=training" class="btn btn-sm btn-outline" style="font-size: 0.82rem; padding: 0.45rem 0.95rem;">
            Request Training
          </a>
        </div>
      </div>
    `;
  }
};

// Global fallback methods for cross-linking calendar to event modal & highlights grid
if (typeof window.openEventModalById !== 'function') {
  window.openEventModalById = function(cardId) {
    const card = document.getElementById(cardId);
    if (card && typeof window.openModal === 'function') {
      const events = window.newsEventsList || [];
      const idx = events.findIndex(e => e.id === cardId);
      if (idx !== -1) {
        window.openModal(idx);
        return true;
      }
    }
    window.location.href = 'news-events.html?event=' + encodeURIComponent(cardId) + '#' + encodeURIComponent(cardId);
    return true;
  };
}

if (typeof window.scrollToArticleCard !== 'function') {
  window.scrollToArticleCard = function(cardId) {
    const card = document.getElementById(cardId);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.style.transition = 'box-shadow 0.3s ease, outline 0.3s ease';
      card.style.outline = '3px solid #0d5c3a';
      card.style.boxShadow = '0 0 25px rgba(13, 92, 58, 0.4)';
      setTimeout(() => {
        card.style.outline = '';
        card.style.boxShadow = '';
      }, 2500);
      return;
    }
    window.location.href = 'news-events.html#' + encodeURIComponent(cardId);
  };
}

window.jumpToCalendarDate = function(dateStr) {
  const parts = dateStr.split('-');
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;

  window.renderInteractiveCalendar(y, m);
  window.selectCalendarDate(dateStr);

  const container = document.getElementById('interactiveCalendarSection');
  if (container) {
    container.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};

window.scrollToTableEvent = function(eventId) {
  // Ensure table filters don't hide the target row
  const allFilterBtn = document.querySelector('.cal-filter-btn[data-filter="all"]');
  if (allFilterBtn && !allFilterBtn.classList.contains('active')) {
    window.filterCalendar('all', allFilterBtn);
  }
  const searchInput = document.getElementById('calendarSearchInput');
  if (searchInput && searchInput.value) {
    searchInput.value = '';
    window.filterCalendar('all', allFilterBtn);
  }

  const rows = document.querySelectorAll('.calendar-table tbody tr.calendar-row');
  let targetRow = Array.from(rows).find(r => r.getAttribute('data-event-id') === String(eventId));
  if (!targetRow && rows[eventId - 1]) {
    targetRow = rows[eventId - 1];
  }
  if (targetRow) {
    targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
    targetRow.style.transition = 'background-color 0.4s ease, box-shadow 0.4s ease';
    const originalBg = targetRow.style.backgroundColor;
    targetRow.style.backgroundColor = '#e0f2fe';
    targetRow.style.boxShadow = '0 0 15px rgba(30, 94, 168, 0.35)';
    setTimeout(() => {
      targetRow.style.backgroundColor = originalBg;
      targetRow.style.boxShadow = '';
    }, 2000);
  }
};

// Chronological event jumping
window.jumpToNextEvent = function(currentDateStr) {
  const allEvents = window.getAllCalendarEvents()
    .slice()
    .sort((a, b) => (a.dates[0] || '').localeCompare(b.dates[0] || ''));

  // Find next event whose start date is strictly after currentDateStr
  let nextEvent = allEvents.find(e => e.dates[0] > currentDateStr);
  if (!nextEvent) {
    // Loop back to earliest event
    nextEvent = allEvents[0];
  }
  if (nextEvent && nextEvent.dates && nextEvent.dates[0]) {
    window.jumpToCalendarDate(nextEvent.dates[0]);
  }
};

// Select the first chronological event in a given month, or the 1st of the month if none
window.selectFirstEventOrDayInMonth = function(year, month) {
  const ymKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  const allEvents = window.getAllCalendarEvents();
  const monthEvents = allEvents
    .filter(e => e.dates && e.dates.some(d => d.startsWith(ymKey)))
    .sort((a, b) => (a.dates[0] || '').localeCompare(b.dates[0] || ''));

  if (monthEvents.length > 0) {
    window.selectCalendarDate(monthEvents[0].dates[0], [monthEvents[0]]);
  } else {
    window.selectCalendarDate(`${ymKey}-01`, []);
  }
};

// Initialize interactive calendar when DOM loads
function initInteractiveCalendar() {
  const calGrid = document.getElementById('calDaysGrid');
  if (calGrid) {
    initCalendarSchedule();
    const { year, month, selectedDate } = window.interactiveCalState;
    window.renderInteractiveCalendar(year, month);
    window.selectCalendarDate(selectedDate);

    // Prev / Next button listeners
    const prevBtn = document.getElementById('calPrevMonthBtn');
    const nextBtn = document.getElementById('calNextMonthBtn');
    const jumpSelect = document.getElementById('calMonthJumpSelect');

    if (prevBtn) {
      prevBtn.addEventListener('click', function() {
        let y = window.interactiveCalState.year;
        let m = window.interactiveCalState.month - 1;
        if (m < 0) {
          m = 11;
          y--;
        }
        window.renderInteractiveCalendar(y, m);
        window.selectFirstEventOrDayInMonth(y, m);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function() {
        let y = window.interactiveCalState.year;
        let m = window.interactiveCalState.month + 1;
        if (m > 11) {
          m = 0;
          y++;
        }
        window.renderInteractiveCalendar(y, m);
        window.selectFirstEventOrDayInMonth(y, m);
      });
    }

    if (jumpSelect) {
      jumpSelect.addEventListener('change', function() {
        const val = jumpSelect.value;
        if (val) {
          const parts = val.split('-');
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          window.renderInteractiveCalendar(y, m);
          window.selectFirstEventOrDayInMonth(y, m);
        }
      });
    }

    // Connect table rows so clicking any row jumps to calendar
    const tableRows = document.querySelectorAll('.calendar-table tbody tr.calendar-row');
    tableRows.forEach((row, idx) => {
      row.style.cursor = 'pointer';
      row.title = 'Click to view on interactive date calendar';
      const eventId = row.getAttribute('data-event-id');
      const allEvents = window.getAllCalendarEvents ? window.getAllCalendarEvents() : (window.trainingCalendarEvents || []);
      const eventData = eventId ? allEvents.find(e => String(e.id) === String(eventId)) : window.trainingCalendarEvents[idx];
      if (eventData && eventData.dates && eventData.dates[0]) {
        row.addEventListener('click', function(e) {
          if (e.target.tagName !== 'A' && e.target.tagName !== 'BUTTON') {
            window.jumpToCalendarDate(eventData.dates[0]);
          }
        });
      }
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initInteractiveCalendar);
} else {
  initInteractiveCalendar();
}

// --- FAQ Filtering, Search & Expand / Collapse ---
window.toggleAllFaqs = function(expand) {
  const faqCards = document.querySelectorAll('.faq-card');
  faqCards.forEach(card => {
    if (expand) {
      card.setAttribute('open', '');
    } else {
      card.removeAttribute('open');
    }
  });
};

window.filterFaqCategory = function(category, chipElement) {
  const chips = document.querySelectorAll('.faq-chip');
  chips.forEach(c => c.classList.remove('active'));
  if (chipElement) chipElement.classList.add('active');

  const searchInput = document.getElementById('faqSearchInput');
  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const faqCards = document.querySelectorAll('.faq-card');

  faqCards.forEach(card => {
    const cardCat = card.getAttribute('data-category') || '';
    const text = card.textContent.toLowerCase();

    const matchesCat = (category === 'all' || cardCat.includes(category));
    const matchesQuery = !query || text.includes(query);

    if (matchesCat && matchesQuery) {
      card.style.display = '';
    } else {
      card.style.display = 'none';
    }
  });

  const visibleFaqs = document.querySelectorAll('.faq-card:not([style*="display: none"])');
  let emptyMsg = document.getElementById('faqEmptyMsg');
  if (visibleFaqs.length === 0) {
    if (!emptyMsg) {
      const container = document.querySelector('.faq-container');
      if (container) {
        emptyMsg = document.createElement('div');
        emptyMsg.id = 'faqEmptyMsg';
        emptyMsg.style.cssText = 'text-align: center; padding: 2.5rem 1rem; color: #64748b; background: #fff; border-radius: 10px; border: 1px dashed var(--border-color);';
        emptyMsg.innerHTML = '<p style="font-weight: 600; margin-bottom: 0.5rem;">No matching frequently asked questions found.</p><p style="font-size: 0.88rem;">Have a specific question? Please reach out via our contact inquiry form or email us at <a href="mailto:researchoffice@mcnp.edu.ph" style="color:var(--mcnp-green);text-decoration:underline;">researchoffice@mcnp.edu.ph</a>.</p>';
        container.appendChild(emptyMsg);
      }
    }
  } else if (emptyMsg) {
    emptyMsg.remove();
  }
};

window.searchFaqs = function(query) {
  const activeChip = document.querySelector('.faq-chip.active');
  const category = activeChip ? activeChip.getAttribute('data-category') : 'all';
  window.filterFaqCategory(category, activeChip);
};

// Auto initialize on load if relevant
document.addEventListener('DOMContentLoaded', () => {
  const calSearch = document.getElementById('calendarSearchInput');
  if (calSearch) {
    calSearch.addEventListener('input', (e) => {
      window.searchCalendar(e.target.value);
    });
  }

  const faqSearch = document.getElementById('faqSearchInput');
  if (faqSearch) {
    faqSearch.addEventListener('input', (e) => {
      window.searchFaqs(e.target.value);
    });
  }
});

// Helper for opening utilization pillar modal from navbar dropdown or cross-page links
window.openUtilizationPillar = function(pillarKey) {
  if (typeof window.openUtilizationModal === 'function') {
    window.openUtilizationModal(pillarKey, 'pathway');
  } else {
    window.location.href = 'utilization.html#pillar-' + pillarKey;
  }
};
