// ISHCream — Shared UI, Cart State, Search, Quick View & Micro-Interactions
(function () {
  const CART_KEY = 'ishcream_cart_v1';
  const FREE_SHIPPING_THRESHOLD = 75;

  // --- Cart State Management ---
  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartUI();
    window.dispatchEvent(new CustomEvent('ishcream:cartUpdated', { detail: cart }));
  }

  function addToCart(productId, sizeLabel, qty = 1, openDrawer = true) {
    const product = window.ISH_DATA.products.find((p) => p.id === productId);
    if (!product) return;

    const chosenSize =
      product.sizes.find((s) => s.label === sizeLabel) || product.sizes[Math.min(1, product.sizes.length - 1)] || product.sizes[0];

    const cart = loadCart();
    const key = `${product.id}__${chosenSize.label}`;
    const existing = cart.find((item) => item.key === key);

    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        key,
        id: product.id,
        name: product.name,
        size: chosenSize.label,
        price: chosenSize.price,
        image: product.image,
        qty,
      });
    }

    saveCart(cart);
    showToast(`Added ${product.name} (${chosenSize.label}) to your ritual bag`);
    if (openDrawer) {
      openCartDrawer();
    }
  }

  function updateItemQty(key, delta) {
    let cart = loadCart();
    const item = cart.find((i) => i.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter((i) => i.key !== key);
    }
    saveCart(cart);
  }

  function removeItem(key) {
    const cart = loadCart().filter((i) => i.key !== key);
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  function getCartStats() {
    const cart = loadCart();
    const count = cart.reduce((acc, item) => acc + item.qty, 0);
    const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
    return { cart, count, subtotal };
  }

  // Expose globally
  window.ISHCart = {
    loadCart,
    addToCart,
    updateItemQty,
    removeItem,
    clearCart,
    getCartStats,
    openCartDrawer,
    closeCartDrawer,
    openQuickView,
    showToast,
  };

  // --- Active Page Helper ---
  function getCurrentPage() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    return path.toLowerCase();
  }

  // --- Render Shared Header & Announcement Bar ---
  function renderHeader() {
    const headerHost = document.getElementById('site-header');
    if (!headerHost) return;

    const current = getCurrentPage();
    const navLinks = [
      { href: 'index.html', label: 'Home' },
      { href: 'shop.html', label: 'Shop' },
      { href: 'product.html', label: 'Signature Jar' },
      { href: 'ingredients.html', label: 'Ingredients' },
      { href: 'about.html', label: 'Our Story' },
      { href: 'contact.html', label: 'Skin Quiz & Contact' },
    ];

    headerHost.innerHTML = `
      <!-- Announcement Bar -->
      <div id="announcement-bar" class="bg-espresso text-alabaster text-xs tracking-wider py-2.5 px-4 text-center relative z-50">
        <div class="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <span class="inline-block w-1.5 h-1.5 rounded-full bg-gold-light"></span>
          <span>COMPLIMENTARY SHIPPING OVER $75 &bull; USE CODE <strong class="text-gold-light font-semibold">ISHGLOW15</strong> FOR 15% OFF</span>
          <button id="close-announcement" aria-label="Dismiss announcement" class="absolute right-4 text-alabaster/60 hover:text-alabaster transition">
            &times;
          </button>
        </div>
      </div>

      <!-- Main Sticky Navbar -->
      <header id="main-navbar" class="sticky top-0 z-40 transition-all duration-300 border-b border-espresso/10 bg-alabaster/90 backdrop-blur-md">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <!-- Mobile Menu Button -->
          <button id="mobile-menu-btn" class="lg:hidden p-2 -ml-2 text-espresso hover:text-gold transition" aria-label="Open menu">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>

          <!-- Brand Logo -->
          <a href="index.html" class="flex items-center gap-2.5 group">
            <span class="w-9 h-9 rounded-full bg-espresso text-alabaster flex items-center justify-center font-serif text-lg tracking-wider group-hover:bg-gold transition-colors">
              I
            </span>
            <div class="leading-none">
              <span class="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-espresso">ISH<span class="text-gold">Cream</span></span>
              <span class="block text-[9px] uppercase tracking-[0.28em] text-stonewarm">Botanical Atelier</span>
            </div>
          </a>

          <!-- Desktop Navigation -->
          <nav class="hidden lg:flex items-center gap-7">
            ${navLinks
              .map((link) => {
                const isActive = current === link.href || (current === '' && link.href === 'index.html');
                return `
                  <a href="${link.href}" class="relative text-sm font-medium tracking-wide transition-colors py-1 ${
                  isActive ? 'text-gold-dark font-semibold' : 'text-espresso/80 hover:text-espresso'
                }">
                    ${link.label}
                    ${isActive ? '<span class="absolute bottom-0 left-0 right-0 h-0.5 bg-gold rounded-full"></span>' : ''}
                  </a>
                `;
              })
              .join('')}
          </nav>

          <!-- Right Actions -->
          <div class="flex items-center gap-2 sm:gap-3">
            <button id="search-trigger" class="p-2.5 rounded-full hover:bg-sand text-espresso transition" aria-label="Search products">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1010.5 18a7.5 7.5 0 006.15-3.35z" />
              </svg>
            </button>

            <a href="checkout.html" class="hidden sm:inline-flex text-xs font-medium uppercase tracking-widest px-3.5 py-2 rounded-full border border-espresso/15 hover:border-gold hover:text-gold-dark transition">
              Checkout
            </a>

            <button id="cart-trigger" class="relative flex items-center gap-2 px-3.5 py-2 rounded-full bg-espresso text-alabaster hover:bg-gold transition-colors" aria-label="Open shopping bag">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
              </svg>
              <span class="text-xs font-semibold tracking-wider hidden sm:inline">Bag</span>
              <span id="cart-badge" class="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold rounded-full bg-gold-light text-espresso">0</span>
            </button>
          </div>
        </div>
      </header>

      <!-- Mobile Drawer Menu -->
      <div id="mobile-drawer" class="fixed inset-0 z-50 hidden">
        <div id="mobile-backdrop" class="absolute inset-0 bg-espresso/50 backdrop-blur-sm"></div>
        <div class="relative w-80 max-w-[85vw] h-full bg-alabaster p-6 flex flex-col justify-between shadow-2xl">
          <div>
            <div class="flex items-center justify-between pb-6 border-b border-espresso/10">
              <span class="font-serif text-2xl font-semibold">ISH<span class="text-gold">Cream</span></span>
              <button id="close-mobile-menu" class="p-2 text-espresso hover:text-gold text-2xl leading-none">&times;</button>
            </div>
            <div class="mt-6 flex flex-col gap-2">
              ${navLinks
                .map((link) => {
                  const isActive = current === link.href;
                  return `<a href="${link.href}" class="px-4 py-3 rounded-xl text-base font-medium transition ${
                    isActive ? 'bg-sand text-gold-dark font-semibold' : 'text-espresso hover:bg-sand/60'
                  }">${link.label}</a>`;
                })
                .join('')}
            </div>
          </div>
          <div class="pt-6 border-t border-espresso/10 space-y-3">
            <a href="shop.html" class="block w-full text-center py-3 rounded-full bg-espresso text-alabaster text-sm font-medium">Shop Full Collection</a>
            <p class="text-xs text-stonewarm text-center">Dermatologist Tested &bull; Cruelty Free</p>
          </div>
        </div>
      </div>
    `;

    // Announcement close
    const closeAnn = document.getElementById('close-announcement');
    if (closeAnn) {
      closeAnn.addEventListener('click', () => {
        document.getElementById('announcement-bar')?.remove();
      });
    }

    // Mobile drawer listeners
    const mobileDrawer = document.getElementById('mobile-drawer');
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => mobileDrawer?.classList.remove('hidden'));
    document.getElementById('close-mobile-menu')?.addEventListener('click', () => mobileDrawer?.classList.add('hidden'));
    document.getElementById('mobile-backdrop')?.addEventListener('click', () => mobileDrawer?.classList.add('hidden'));

    // Cart & Search triggers
    document.getElementById('cart-trigger')?.addEventListener('click', openCartDrawer);
    document.getElementById('search-trigger')?.addEventListener('click', openSearchModal);
  }

  // --- Render Shared Footer ---
  function renderFooter() {
    const footerHost = document.getElementById('site-footer');
    if (!footerHost) return;

    footerHost.innerHTML = `
      <footer class="bg-espresso text-alabaster pt-20 pb-10 mt-20">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-16 border-b border-alabaster/15">
            <!-- Brand & Newsletter -->
            <div class="lg:col-span-5 space-y-6">
              <div>
                <span class="font-serif text-3xl sm:text-4xl font-semibold tracking-tight">ISH<span class="text-gold-light">Cream</span></span>
                <p class="text-alabaster/70 text-sm mt-3 max-w-md leading-relaxed">
                  Crafted at the intersection of heritage botanicals and bio-identical barrier science. Whipped in small batches for luminous, resilient skin.
                </p>
              </div>

              <form id="footer-newsletter-form" class="max-w-md">
                <label class="block text-xs uppercase tracking-[0.2em] text-gold-light mb-2">Join the Inner Glow List (15% Off First Jar)</label>
                <div class="flex gap-2">
                  <input type="email" required placeholder="Enter your email address" class="flex-1 bg-alabaster/10 border border-alabaster/20 rounded-full px-5 py-3 text-sm text-alabaster placeholder:text-alabaster/45 focus:outline-none focus:border-gold-light" />
                  <button type="submit" class="px-6 py-3 rounded-full bg-gold-light text-espresso text-sm font-semibold hover:bg-alabaster transition-colors shrink-0">
                    Subscribe
                  </button>
                </div>
              </form>
            </div>

            <!-- Links -->
            <div class="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
              <div>
                <h4 class="text-xs uppercase tracking-[0.2em] text-gold-light mb-4">Collection</h4>
                <ul class="space-y-2.5 text-alabaster/75">
                  <li><a href="shop.html" class="hover:text-alabaster transition">All Formulations</a></li>
                  <li><a href="product.html?id=ishcream-signature" class="hover:text-alabaster transition">Signature Radiance Cream</a></li>
                  <li><a href="product.html?id=ishcream-night-elixir" class="hover:text-alabaster transition">Velvet Night Recovery</a></li>
                  <li><a href="product.html?id=ishcream-day-veil" class="hover:text-alabaster transition">Dewy Daily Hydrator</a></li>
                  <li><a href="product.html?id=ishcream-complete-trio" class="hover:text-alabaster transition">Complete Ritual Trio</a></li>
                </ul>
              </div>
              <div>
                <h4 class="text-xs uppercase tracking-[0.2em] text-gold-light mb-4">Atelier</h4>
                <ul class="space-y-2.5 text-alabaster/75">
                  <li><a href="ingredients.html" class="hover:text-alabaster transition">Science & Ingredients</a></li>
                  <li><a href="about.html" class="hover:text-alabaster transition">Our Story</a></li>
                  <li><a href="contact.html#skin-quiz" class="hover:text-alabaster transition">Skin Ritual Quiz</a></li>
                  <li><a href="contact.html" class="hover:text-alabaster transition">Contact & Boutiques</a></li>
                </ul>
              </div>
              <div>
                <h4 class="text-xs uppercase tracking-[0.2em] text-gold-light mb-4">Care & Promise</h4>
                <ul class="space-y-2.5 text-alabaster/75">
                  <li><span>100% Vegan & Cruelty-Free</span></li>
                  <li><span>Refillable Frosted Glass</span></li>
                  <li><span>30-Day Glow Guarantee</span></li>
                  <li><span>hello@ishcream.com</span></li>
                </ul>
              </div>
            </div>
          </div>

          <div class="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-alabaster/50">
            <p>&copy; ${new Date().getFullYear()} ISHCream Botanical Atelier. All rights reserved.</p>
            <div class="flex items-center gap-6">
              <span>Colombo &bull; London &bull; Tokyo</span>
              <span>Clean Beauty Certified</span>
            </div>
          </div>
        </div>
      </footer>
    `;

    document.getElementById('footer-newsletter-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      e.target.reset();
      showToast('Welcome to ISHCream! Use code ISHGLOW15 at checkout.');
    });
  }

  // --- Slide-Over Cart Drawer ---
  function renderCartDrawerShell() {
    if (document.getElementById('cart-drawer')) return;
    const div = document.createElement('div');
    div.id = 'cart-drawer';
    div.className = 'fixed inset-0 z-50 hidden';
    div.innerHTML = `
      <div id="cart-backdrop" class="absolute inset-0 bg-espresso/50 backdrop-blur-sm transition-opacity"></div>
      <aside class="absolute right-0 top-0 bottom-0 w-full max-w-md bg-alabaster shadow-2xl flex flex-col">
        <!-- Header -->
        <div class="px-6 py-5 border-b border-espresso/10 flex items-center justify-between">
          <div>
            <h3 class="font-serif text-2xl font-semibold">Your Ritual Bag</h3>
            <p id="cart-drawer-count-label" class="text-xs text-stonewarm">0 items selected</p>
          </div>
          <button id="close-cart-drawer" class="w-9 h-9 rounded-full hover:bg-sand flex items-center justify-center text-2xl text-espresso">&times;</button>
        </div>

        <!-- Free shipping meter -->
        <div class="px-6 py-3.5 bg-sand/70 border-b border-espresso/10">
          <p id="shipping-meter-text" class="text-xs font-medium text-espresso mb-2"></p>
          <div class="w-full h-1.5 bg-oat rounded-full overflow-hidden">
            <div id="shipping-meter-bar" class="h-full bg-gold transition-all duration-500" style="width: 0%"></div>
          </div>
        </div>

        <!-- Items -->
        <div id="cart-items-container" class="flex-1 overflow-y-auto px-6 py-4 space-y-4"></div>

        <!-- Footer -->
        <div id="cart-drawer-footer" class="p-6 border-t border-espresso/10 bg-sand/40 space-y-4">
          <div class="flex items-center justify-between text-base font-semibold">
            <span>Estimated Subtotal</span>
            <span id="cart-subtotal-amount" class="font-serif text-2xl">$0.00</span>
          </div>
          <p class="text-xs text-stonewarm">Taxes & promo codes calculated at checkout.</p>
          <div class="grid grid-cols-1 gap-2.5">
            <a href="checkout.html" id="cart-checkout-btn" class="w-full py-3.5 rounded-full bg-espresso text-alabaster text-center text-sm font-semibold hover:bg-gold transition-colors">
              Proceed to Checkout
            </a>
            <a href="shop.html" class="w-full py-2.5 rounded-full border border-espresso/20 text-center text-xs font-medium hover:bg-sand transition">
              Continue Exploring
            </a>
          </div>
        </div>
      </aside>
    `;
    document.body.appendChild(div);

    document.getElementById('cart-backdrop')?.addEventListener('click', closeCartDrawer);
    document.getElementById('close-cart-drawer')?.addEventListener('click', closeCartDrawer);
  }

  function openCartDrawer() {
    renderCartDrawerShell();
    updateCartUI();
    document.getElementById('cart-drawer')?.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    document.getElementById('cart-drawer')?.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function updateCartUI() {
    const { cart, count, subtotal } = getCartStats();

    // Update header badge
    const badge = document.getElementById('cart-badge');
    if (badge) badge.textContent = count;

    const countLabel = document.getElementById('cart-drawer-count-label');
    if (countLabel) countLabel.textContent = `${count} ${count === 1 ? 'item' : 'items'} in your bag`;

    const subtotalEl = document.getElementById('cart-subtotal-amount');
    if (subtotalEl) subtotalEl.textContent = `$${subtotal.toFixed(2)}`;

    // Shipping meter
    const meterText = document.getElementById('shipping-meter-text');
    const meterBar = document.getElementById('shipping-meter-bar');
    if (meterText && meterBar) {
      const pct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));
      meterBar.style.width = `${pct}%`;
      if (subtotal >= FREE_SHIPPING_THRESHOLD) {
        meterText.innerHTML = 'You have unlocked <strong class="text-olive">Complimentary Express Shipping</strong>!';
      } else {
        const diff = (FREE_SHIPPING_THRESHOLD - subtotal).toFixed(2);
        meterText.innerHTML = `Add <strong>$${diff}</strong> more for complimentary express shipping.`;
      }
    }

    const container = document.getElementById('cart-items-container');
    if (!container) return;

    if (cart.length === 0) {
      container.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center text-center py-14 space-y-4">
          <div class="w-16 h-16 rounded-full bg-sand flex items-center justify-center text-gold">
            <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
            </svg>
          </div>
          <div>
            <p class="font-serif text-xl font-medium">Your ritual bag is empty</p>
            <p class="text-xs text-stonewarm mt-1">Start with our bestselling ISHCream Signature Jar.</p>
          </div>
          <button onclick="window.ISHCart.addToCart('ishcream-signature', '50 ml', 1, true)" class="px-5 py-2.5 rounded-full bg-espresso text-alabaster text-xs font-semibold hover:bg-gold transition">
            + Quick Add Signature Cream ($68)
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = cart
      .map(
        (item) => `
        <div class="flex gap-4 p-3.5 rounded-2xl bg-white border border-espresso/10 shadow-sm">
          <a href="product.html?id=${item.id}" class="w-20 h-24 rounded-xl overflow-hidden bg-sand shrink-0">
            <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover" />
          </a>
          <div class="flex-1 min-w-0 flex flex-col justify-between">
            <div class="flex items-start justify-between gap-2">
              <div>
                <a href="product.html?id=${item.id}" class="text-sm font-semibold text-espresso hover:text-gold leading-snug line-clamp-1">${item.name}</a>
                <p class="text-xs text-stonewarm mt-0.5">${item.size}</p>
              </div>
              <button onclick="window.ISHCart.removeItem('${item.key}')" class="text-stonewarm hover:text-red-600 text-xs px-1" aria-label="Remove">&times;</button>
            </div>
            <div class="flex items-center justify-between mt-3">
              <div class="inline-flex items-center border border-espresso/15 rounded-full bg-alabaster">
                <button onclick="window.ISHCart.updateItemQty('${item.key}', -1)" class="w-7 h-7 flex items-center justify-center text-sm hover:text-gold">&minus;</button>
                <span class="w-7 text-center text-xs font-semibold">${item.qty}</span>
                <button onclick="window.ISHCart.updateItemQty('${item.key}', 1)" class="w-7 h-7 flex items-center justify-center text-sm hover:text-gold">+</button>
              </div>
              <span class="text-sm font-semibold text-espresso">$${(item.price * item.qty).toFixed(2)}</span>
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  // --- Search Modal ---
  function openSearchModal() {
    let modal = document.getElementById('search-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'search-modal';
      modal.className = 'fixed inset-0 z-50 hidden flex items-start justify-center pt-20 px-4';
      modal.innerHTML = `
        <div id="search-backdrop" class="absolute inset-0 bg-espresso/60 backdrop-blur-sm"></div>
        <div class="relative w-full max-w-2xl bg-alabaster rounded-3xl shadow-2xl border border-espresso/10 overflow-hidden">
          <div class="p-5 border-b border-espresso/10 flex items-center gap-3">
            <svg class="w-5 h-5 text-gold" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1010.5 18a7.5 7.5 0 006.15-3.35z" />
            </svg>
            <input id="global-search-input" type="text" placeholder="Search ISHCream products, saffron, ceramides, night cream..." class="flex-1 bg-transparent text-base text-espresso placeholder:text-stonewarm focus:outline-none" />
            <button id="close-search-modal" class="px-3 py-1 rounded-full bg-sand text-xs font-medium hover:bg-oat">ESC</button>
          </div>
          <div id="global-search-results" class="max-h-96 overflow-y-auto p-4 divide-y divide-espresso/5"></div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById('search-backdrop')?.addEventListener('click', () => modal.classList.add('hidden'));
      document.getElementById('close-search-modal')?.addEventListener('click', () => modal.classList.add('hidden'));
      document.getElementById('global-search-input')?.addEventListener('input', (e) => renderSearchResults(e.target.value));
    }
    modal.classList.remove('hidden');
    const input = document.getElementById('global-search-input');
    input.value = '';
    renderSearchResults('');
    setTimeout(() => input.focus(), 50);
  }

  function renderSearchResults(query) {
    const host = document.getElementById('global-search-results');
    if (!host) return;
    const q = query.trim().toLowerCase();
    const matches = window.ISH_DATA.products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.keyActives.some((a) => a.toLowerCase().includes(q))
    );

    if (matches.length === 0) {
      host.innerHTML = `<p class="text-center text-sm text-stonewarm py-10">No ISHCream formulations matched "${query}".</p>`;
      return;
    }

    host.innerHTML = matches
      .map(
        (p) => `
        <a href="product.html?id=${p.id}" class="flex items-center gap-4 py-3 px-2 rounded-xl hover:bg-sand/70 transition">
          <img src="${p.image}" alt="${p.name}" class="w-14 h-14 rounded-xl object-cover bg-sand shrink-0" />
          <div class="flex-1 min-w-0">
            <h4 class="font-medium text-sm text-espresso truncate">${p.name}</h4>
            <p class="text-xs text-stonewarm truncate">${p.subtitle}</p>
          </div>
          <span class="text-sm font-semibold text-gold-dark">$${p.price}</span>
        </a>
      `
      )
      .join('');
  }

  // --- Quick View Modal ---
  function openQuickView(productId) {
    const product = window.ISH_DATA.products.find((p) => p.id === productId);
    if (!product) return;

    let modal = document.getElementById('quickview-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'quickview-modal';
      modal.className = 'fixed inset-0 z-50 hidden flex items-center justify-center p-4';
      document.body.appendChild(modal);
    }

    const defaultSize = product.sizes[Math.min(1, product.sizes.length - 1)] || product.sizes[0];
    modal.innerHTML = `
      <div id="qv-backdrop" class="absolute inset-0 bg-espresso/60 backdrop-blur-sm"></div>
      <div class="relative w-full max-w-3xl bg-alabaster rounded-3xl shadow-2xl border border-espresso/10 overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <button id="qv-close" class="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-alabaster/90 text-espresso flex items-center justify-center text-xl hover:bg-espresso hover:text-alabaster transition">&times;</button>
        <div class="bg-sand aspect-square md:aspect-auto">
          <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover" />
        </div>
        <div class="p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <span class="inline-block text-[10px] uppercase tracking-[0.2em] px-2.5 py-1 rounded-full bg-sand text-gold-dark font-semibold mb-2">${product.badge}</span>
            <h3 class="font-serif text-2xl sm:text-3xl font-semibold text-espresso">${product.name}</h3>
            <p class="text-xs text-stonewarm mt-1">${product.subtitle}</p>
            <div class="flex items-center gap-2 mt-3">
              <span class="text-gold text-sm">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
              <span class="text-xs text-stonewarm">${product.rating} (${product.reviewCount} reviews)</span>
            </div>
            <p class="text-sm text-espresso/80 mt-4 leading-relaxed">${product.shortDesc}</p>

            <div class="mt-5">
              <span class="block text-xs uppercase tracking-wider text-stonewarm mb-2">Select Size</span>
              <div class="flex flex-wrap gap-2" id="qv-sizes">
                ${product.sizes
                  .map(
                    (s) => `
                  <button type="button" data-size="${s.label}" data-price="${s.price}" class="qv-size-btn px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                      s.label === defaultSize.label ? 'bg-espresso text-alabaster border-espresso' : 'border-espresso/20 text-espresso hover:border-gold'
                    }">
                    ${s.label} — $${s.price}
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div class="pt-4 border-t border-espresso/10 space-y-2.5">
            <button id="qv-add-btn" class="w-full py-3.5 rounded-full bg-espresso text-alabaster text-sm font-semibold hover:bg-gold transition-colors">
              Add to Bag — $${defaultSize.price}
            </button>
            <a href="product.html?id=${product.id}" class="block text-center text-xs font-medium text-stonewarm hover:text-espresso underline underline-offset-4">
              View Full Formula & Ingredients
            </a>
          </div>
        </div>
      </div>
    `;

    modal.classList.remove('hidden');
    let chosenSize = defaultSize.label;
    const addBtn = modal.querySelector('#qv-add-btn');

    modal.querySelectorAll('.qv-size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        chosenSize = btn.dataset.size;
        const price = btn.dataset.price;
        modal.querySelectorAll('.qv-size-btn').forEach((b) => {
          b.className = 'qv-size-btn px-3.5 py-1.5 rounded-full text-xs font-medium border transition border-espresso/20 text-espresso hover:border-gold';
        });
        btn.className = 'qv-size-btn px-3.5 py-1.5 rounded-full text-xs font-medium border transition bg-espresso text-alabaster border-espresso';
        addBtn.textContent = `Add to Bag — $${price}`;
      });
    });

    addBtn?.addEventListener('click', () => {
      modal.classList.add('hidden');
      addToCart(product.id, chosenSize, 1, true);
    });

    modal.querySelector('#qv-backdrop')?.addEventListener('click', () => modal.classList.add('hidden'));
    modal.querySelector('#qv-close')?.addEventListener('click', () => modal.classList.add('hidden'));
  }

  // --- Toast Notifications ---
  function showToast(message) {
    let host = document.getElementById('toast-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'toast-host';
      host.className = 'fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm pointer-events-none';
      document.body.appendChild(host);
    }

    const toast = document.createElement('div');
    toast.className =
      'toast-enter pointer-events-auto bg-espresso text-alabaster px-5 py-3.5 rounded-2xl shadow-2xl border border-gold/30 flex items-center gap-3 text-sm';
    toast.innerHTML = `
      <span class="w-2 h-2 rounded-full bg-gold-light shrink-0"></span>
      <span class="flex-1">${message}</span>
    `;
    host.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  // --- Scroll Reveal ---
  function initScrollReveal() {
    const els = document.querySelectorAll('[data-reveal]');
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    els.forEach((el) => observer.observe(el));
  }

  // --- Escape key closes modals ---
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.getElementById('search-modal')?.classList.add('hidden');
      document.getElementById('quickview-modal')?.classList.add('hidden');
      closeCartDrawer();
    }
  });

  // --- Initialize on DOM Ready ---
  document.addEventListener('DOMContentLoaded', () => {
    renderHeader();
    renderFooter();
    renderCartDrawerShell();
    updateCartUI();
    initScrollReveal();
  });
})();
