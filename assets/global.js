/* ============================================================
   MellowMuttCo — Global JavaScript
   ============================================================ */

(function() {
  'use strict';

  /* ---- Utility: Format Money ---- */
  function formatMoney(cents) {
    var format = window.MellowMutt ? window.MellowMutt.moneyFormat : '${{amount}}';
    var value = (cents / 100).toFixed(2);
    return format
      .replace('{{amount}}', value)
      .replace('{{amount_no_decimals}}', Math.round(cents / 100))
      .replace('{{amount_with_comma_separator}}', value.replace('.', ','))
      .replace('{{amount_no_decimals_with_comma_separator}}', Math.round(cents / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','));
  }

  /* ---- Scroll Animations (IntersectionObserver) ---- */
  function initScrollAnimations() {
    var elements = document.querySelectorAll('.animate-in, .animate-stagger, .animate-fade, .animate-scale');
    if (!elements.length) return;

    if (!('IntersectionObserver' in window)) {
      elements.forEach(function(el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -80px 0px' });

    elements.forEach(function(el) {
      observer.observe(el);
    });
  }

  /* ---- Sticky Header Shadow ---- */
  function initStickyHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var scrollThreshold = 10;
    var ticking = false;

    window.addEventListener('scroll', function() {
      if (!ticking) {
        window.requestAnimationFrame(function() {
          if (window.scrollY > scrollThreshold) {
            header.classList.add('has-shadow');
          } else {
            header.classList.remove('has-shadow');
          }
          ticking = false;
        });
        ticking = true;
      }
    });
  }

  /* ---- Back to Top ---- */
  function initBackToTop() {
    var btn = document.getElementById('backToTop');
    if (!btn) return;

    var ticking = false;
    window.addEventListener('scroll', function() {
      if (!ticking) {
        window.requestAnimationFrame(function() {
          if (window.scrollY > 500) {
            btn.classList.add('visible');
          } else {
            btn.classList.remove('visible');
          }
          ticking = false;
        });
        ticking = true;
      }
    });

    btn.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---- Mobile Menu ---- */
  function initMobileMenu() {
    var toggle = document.querySelector('.site-header__menu-toggle');
    var nav = document.querySelector('.mobile-nav');
    var overlay = document.querySelector('.mobile-nav__overlay');
    var close = document.querySelector('.mobile-nav__close');

    if (!toggle || !nav) return;

    function openMenu() {
      nav.classList.add('is-open');
      if (overlay) overlay.classList.add('is-open');
      document.body.classList.add('no-scroll');
    }

    function closeMenu() {
      nav.classList.remove('is-open');
      if (overlay) overlay.classList.remove('is-open');
      document.body.classList.remove('no-scroll');
    }

    toggle.addEventListener('click', openMenu);
    if (close) close.addEventListener('click', closeMenu);
    if (overlay) overlay.addEventListener('click', closeMenu);

    // Mobile submenus
    var subToggles = nav.querySelectorAll('.mobile-nav__submenu-toggle');
    subToggles.forEach(function(subToggle) {
      subToggle.addEventListener('click', function(e) {
        e.preventDefault();
        var parent = this.closest('.mobile-nav__item');
        if (parent) parent.classList.toggle('is-open');
      });
    });
  }

  /* ---- FAQ Accordion ---- */
  function initAccordions() {
    var faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(function(item) {
      var btn = item.querySelector('.faq-item__question');
      if (!btn) return;

      btn.addEventListener('click', function() {
        var isOpen = item.classList.contains('is-open');

        // Close all others
        faqItems.forEach(function(other) {
          other.classList.remove('is-open');
          var answer = other.querySelector('.faq-item__answer');
          if (answer) answer.style.maxHeight = null;
        });

        // Toggle current
        if (!isOpen) {
          item.classList.add('is-open');
          var answer = item.querySelector('.faq-item__answer');
          if (answer) {
            answer.style.maxHeight = answer.scrollHeight + 'px';
          }
        }
      });
    });
  }

  /* ---- Cart Drawer ---- */
  function initCartDrawer() {
    var drawer = document.querySelector('.cart-drawer');
    var overlay = document.querySelector('.cart-drawer__overlay');
    var closeBtns = document.querySelectorAll('.cart-drawer__close');
    var openBtns = document.querySelectorAll('[data-cart-toggle]');

    if (!drawer) return;

    window.MellowMuttCart = {
      open: function() {
        drawer.classList.add('is-open');
        if (overlay) overlay.classList.add('is-open');
        document.body.classList.add('no-scroll');
        this.refresh();
      },
      close: function() {
        drawer.classList.remove('is-open');
        if (overlay) overlay.classList.remove('is-open');
        document.body.classList.remove('no-scroll');
      },
      refresh: function() {
        fetch('/cart.js')
          .then(function(r) { return r.json(); })
          .then(function(cart) {
            renderCartDrawer(cart);
          })
          .catch(function(err) { console.error('Cart fetch error:', err); });
      },
      add: function(variantId, quantity) {
        quantity = quantity || 1;
        return fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: variantId, quantity: quantity })
        })
        .then(function(r) { return r.json(); })
        .then(function() {
          window.MellowMuttCart.open();
          updateCartCount();
        });
      },
      change: function(key, quantity) {
        return fetch('/cart/change.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: key, quantity: quantity })
        })
        .then(function(r) { return r.json(); })
        .then(function(cart) {
          renderCartDrawer(cart);
          updateCartCount();
        });
      }
    };

    openBtns.forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        window.MellowMuttCart.open();
      });
    });

    closeBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        window.MellowMuttCart.close();
      });
    });

    if (overlay) {
      overlay.addEventListener('click', function() {
        window.MellowMuttCart.close();
      });
    }
  }

  function renderCartDrawer(cart) {
    var itemsContainer = document.querySelector('.cart-drawer__items');
    var emptyEl = document.querySelector('.cart-drawer__empty');
    var footerEl = document.querySelector('.cart-drawer__footer');
    var shippingBar = document.querySelector('.cart-drawer__shipping-bar');
    var subtotalEl = document.querySelector('.cart-drawer__subtotal-value');

    if (!itemsContainer) return;

    if (cart.item_count === 0) {
      itemsContainer.style.display = 'none';
      if (footerEl) footerEl.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'flex';
    } else {
      if (emptyEl) emptyEl.style.display = 'none';
      itemsContainer.style.display = 'block';
      if (footerEl) footerEl.style.display = 'block';

      var html = '';
      cart.items.forEach(function(item) {
        var imgSrc = item.image ? item.image.replace(/(\.[^.]+)$/, '_120x120$1') : '';
        html += '<div class="cart-line-item">';
        if (imgSrc) {
          html += '<img class="cart-line-item__image" src="' + imgSrc + '" alt="' + item.title + '" loading="lazy">';
        }
        html += '<div class="cart-line-item__details">';
        html += '<div class="cart-line-item__title">' + item.product_title + '</div>';
        if (item.variant_title) {
          html += '<div class="cart-line-item__variant">' + item.variant_title + '</div>';
        }
        html += '<div class="cart-line-item__price">' + formatMoney(item.final_line_price) + '</div>';
        html += '<div class="cart-line-item__actions">';
        html += '<div class="cart-line-item__qty">';
        html += '<button class="cart-line-item__qty-btn" data-key="' + item.key + '" data-qty="' + (item.quantity - 1) + '" aria-label="Decrease">−</button>';
        html += '<span class="cart-line-item__qty-value">' + item.quantity + '</span>';
        html += '<button class="cart-line-item__qty-btn" data-key="' + item.key + '" data-qty="' + (item.quantity + 1) + '" aria-label="Increase">+</button>';
        html += '</div>';
        html += '<button class="cart-line-item__remove" data-key="' + item.key + '" data-qty="0">Remove</button>';
        html += '</div></div></div>';
      });

      itemsContainer.innerHTML = html;

      // Bind quantity buttons
      itemsContainer.querySelectorAll('[data-key][data-qty]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          var key = this.getAttribute('data-key');
          var qty = parseInt(this.getAttribute('data-qty'));
          window.MellowMuttCart.change(key, qty);
        });
      });
    }

    // Update subtotal
    if (subtotalEl) {
      subtotalEl.textContent = formatMoney(cart.total_price);
    }

    // Update shipping bar
    if (shippingBar) {
      var threshold = (window.MellowMutt ? window.MellowMutt.freeShippingThreshold : 50) * 100;
      var shippingText = shippingBar.querySelector('.cart-drawer__shipping-text');
      var shippingFill = shippingBar.querySelector('.cart-drawer__shipping-fill');
      var progress = Math.min(cart.total_price / threshold, 1);

      if (shippingFill) {
        shippingFill.style.width = (progress * 100) + '%';
      }

      if (shippingText) {
        if (cart.total_price >= threshold) {
          shippingText.innerHTML = '🎉 Free shipping earned!';
        } else {
          var remaining = formatMoney(threshold - cart.total_price);
          shippingText.innerHTML = 'You\'re <strong>' + remaining + '</strong> away from FREE shipping!';
        }
      }
    }

    updateCartCount();
  }

  function updateCartCount() {
    fetch('/cart.js')
      .then(function(r) { return r.json(); })
      .then(function(cart) {
        var badges = document.querySelectorAll('.site-header__cart-count');
        badges.forEach(function(badge) {
          if (cart.item_count > 0) {
            badge.textContent = cart.item_count;
            badge.style.display = 'flex';
          } else {
            badge.style.display = 'none';
          }
        });
      });
  }

  /* ---- Product Form Add to Cart ---- */
  function initProductForms() {
    document.querySelectorAll('form[data-product-form]').forEach(function(form) {
      form.addEventListener('submit', function(e) {
        e.preventDefault();
        var variantId = form.querySelector('[name="id"]');
        var qty = form.querySelector('[name="quantity"]');
        if (!variantId) return;

        var id = parseInt(variantId.value);
        var quantity = qty ? parseInt(qty.value) : 1;

        var btn = form.querySelector('.btn--add-to-cart');
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Adding...';
        }

        window.MellowMuttCart.add(id, quantity).then(function() {
          if (btn) {
            btn.disabled = false;
            btn.textContent = window.MellowMutt ? window.MellowMutt.strings.addToCart : 'Add to Cart';
          }
        }).catch(function() {
          if (btn) {
            btn.disabled = false;
            btn.textContent = window.MellowMutt ? window.MellowMutt.strings.addToCart : 'Add to Cart';
          }
        });
      });
    });
  }

  /* ---- Product Image Zoom ---- */
  function initProductImageZoom() {
    var mainImage = document.querySelector('.product-main-image');
    if (!mainImage) return;

    mainImage.addEventListener('mousemove', function(e) {
      var rect = this.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width) * 100;
      var y = ((e.clientY - rect.top) / rect.height) * 100;
      this.style.transformOrigin = x + '% ' + y + '%';
      this.style.transform = 'scale(1.5)';
    });

    mainImage.addEventListener('mouseleave', function() {
      this.style.transform = 'scale(1)';
    });
  }

  /* ---- Product Thumbnails ---- */
  function initProductThumbnails() {
    var thumbs = document.querySelectorAll('.product-thumbnail');
    var mainImg = document.querySelector('.product-main-image');
    if (!thumbs.length || !mainImg) return;

    thumbs.forEach(function(thumb) {
      thumb.addEventListener('click', function() {
        thumbs.forEach(function(t) { t.classList.remove('is-active'); });
        this.classList.add('is-active');
        mainImg.src = this.getAttribute('data-full-src');
      });
    });
  }

  /* ---- Variant Selector ---- */
  function initVariantSelector() {
    var selectors = document.querySelectorAll('[data-variant-select]');
    selectors.forEach(function(select) {
      select.addEventListener('change', function() {
        var form = this.closest('form[data-product-form]');
        if (!form) return;
        var variantInput = form.querySelector('[name="id"]');
        if (variantInput) {
          variantInput.value = this.value;
        }
      });
    });
  }

  /* ---- Sticky Add to Cart (Mobile Product Page) ---- */
  function initStickyAddToCart() {
    var stickyBar = document.querySelector('.product-sticky-bar');
    var addToCartSection = document.querySelector('.product-form');
    if (!stickyBar || !addToCartSection) return;

    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          stickyBar.classList.remove('is-visible');
        } else {
          stickyBar.classList.add('is-visible');
        }
      });
    }, { threshold: 0 });

    observer.observe(addToCartSection);
  }

  /* ---- Announcement Bar Dismiss ---- */
  function initAnnouncementBar() {
    var bar = document.querySelector('.announcement-bar');
    var dismiss = document.querySelector('.announcement-bar__dismiss');
    if (!bar) return;

    if (sessionStorage.getItem('announcement-dismissed') === 'true') {
      bar.style.display = 'none';
      // Adjust header position
      var header = document.querySelector('.site-header');
      if (header) header.style.top = '0';
    }

    if (dismiss) {
      dismiss.addEventListener('click', function() {
        bar.style.display = 'none';
        sessionStorage.setItem('announcement-dismissed', 'true');
        var header = document.querySelector('.site-header');
        if (header) header.style.top = '0';
      });
    }
  }

  /* ---- Shop Dropdown (Desktop hover, Mobile click) ---- */
  function initShopDropdown() {
    var items = document.querySelectorAll('.site-nav__item--has-dropdown');
    items.forEach(function(item) {
      // Touch devices
      var link = item.querySelector('.site-nav__link');
      if (link && 'ontouchstart' in window) {
        link.addEventListener('click', function(e) {
          if (!item.classList.contains('is-open')) {
            e.preventDefault();
            items.forEach(function(i) { i.classList.remove('is-open'); });
            item.classList.add('is-open');
          }
        });
      }
    });

    // Close on outside click
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.site-nav__item--has-dropdown')) {
        items.forEach(function(i) { i.classList.remove('is-open'); });
      }
    });
  }

  /* ---- Product Quantity Picker ---- */
  function initQuantityPickers() {
    document.querySelectorAll('.quantity-picker').forEach(function(picker) {
      var minus = picker.querySelector('.quantity-picker__minus');
      var plus = picker.querySelector('.quantity-picker__plus');
      var input = picker.querySelector('.quantity-picker__input');
      if (!minus || !plus || !input) return;

      minus.addEventListener('click', function() {
        var val = parseInt(input.value) || 1;
        if (val > 1) input.value = val - 1;
      });

      plus.addEventListener('click', function() {
        var val = parseInt(input.value) || 1;
        input.value = val + 1;
      });
    });
  }

  /* ---- Product Tabs / Accordion ---- */
  function initProductTabs() {
    document.querySelectorAll('.product-accordion__header').forEach(function(header) {
      header.addEventListener('click', function() {
        var item = this.closest('.product-accordion__item');
        if (!item) return;
        var isOpen = item.classList.contains('is-open');

        // Close siblings
        var parent = item.parentElement;
        if (parent) {
          parent.querySelectorAll('.product-accordion__item').forEach(function(i) {
            i.classList.remove('is-open');
            var body = i.querySelector('.product-accordion__body');
            if (body) body.style.maxHeight = null;
          });
        }

        if (!isOpen) {
          item.classList.add('is-open');
          var body = item.querySelector('.product-accordion__body');
          if (body) body.style.maxHeight = body.scrollHeight + 'px';
        }
      });
    });
  }

  /* ---- Initialize Everything ---- */
  document.addEventListener('DOMContentLoaded', function() {
    initScrollAnimations();
    initStickyHeader();
    initBackToTop();
    initMobileMenu();
    initAccordions();
    initCartDrawer();
    initProductForms();
    initProductImageZoom();
    initProductThumbnails();
    initVariantSelector();
    initStickyAddToCart();
    initAnnouncementBar();
    initShopDropdown();
    initQuantityPickers();
    initProductTabs();
    updateCartCount();
  });

})();
