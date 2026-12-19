/* ZAVO App Router & Controller (Dual-mode: Live Node/SQLite API + GitHub Pages Static Fallback) */
(function () {
  const appEl = document.getElementById('app');
  const navEl = document.getElementById('bottomNav');
  const toastEl = document.getElementById('toast');
  const modalRoot = document.getElementById('modalRoot');

  const I = window.ZavoIcons;
  const Store = window.ZavoStore;
  const Data = window.ZavoData;
  const Views = window.ZavoViews;
  const Api = window.ZavoApi;

  const ctx = {
    route: 'splash',
    id: null,
    onboardingIndex: 0,
    searchQuery: '',
    showSkeleton: false,
    foodDraft: null,
    lastFoodId: null,
    kitchenData: null
  };

  let toastTimer = null;

  const BOTTOM_NAV_ROUTES = new Set([
    'home',
    'search',
    'categories',
    'restaurants',
    'restaurantDetails',
    'favorites',
    'orders',
    'profile'
  ]);

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function closeModal() {
    modalRoot.classList.add('hidden');
    modalRoot.innerHTML = '';
  }

  function showConfirm({ title, body, confirmLabel = 'Confirm', danger = false, onConfirm }) {
    const esc = Store.escapeHtml;
    modalRoot.innerHTML = `
      <div class="modal-card">
        <h3>${esc(title)}</h3>
        <p>${esc(body)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="modalCancel">Cancel</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'} btn-sm" id="modalConfirm">${esc(confirmLabel)}</button>
        </div>
      </div>
    `;
    modalRoot.classList.remove('hidden');
    document.getElementById('modalCancel').onclick = closeModal;
    document.getElementById('modalConfirm').onclick = () => {
      closeModal();
      onConfirm();
    };
  }

  function updateModeBanner() {
    const badge = document.getElementById('modeBadge');
    const label = document.getElementById('modeLabel');
    const desc = document.getElementById('modeDesc');
    if (!badge || !label || !desc) return;
    if (Api.isLive()) {
      badge.textContent = 'LIVE API';
      label.textContent = 'Node.js + SQLite connected';
      desc.innerHTML =
        'Authenticated via <code>scrypt</code> + <code>HttpOnly</code> sessions. Orders, prices, coupons, favorites, addresses, and Kitchen Admin updates persist in SQLite.';
    } else {
      badge.textContent = 'STATIC DEMO';
      label.textContent = 'localStorage fallback';
      desc.innerHTML =
        'No backend server detected (GitHub Pages mode). Data stays in your browser via <code>localStorage</code>. Run <code>npm start</code> locally to enable full-stack SQLite mode.';
    }
  }

  async function syncUserDataFromApi() {
    if (!Api.isLive()) return;
    const state = Store.getState();
    try {
      const [favs, addrRes, ordersRes, notifRes] = await Promise.all([
        Api.getFavorites(),
        Api.getAddresses(),
        Api.getOrders(),
        Api.getNotifications()
      ]);
      state.favorites = favs;
      state.addresses = addrRes.addresses;
      if (addrRes.addresses.length) {
        const def = addrRes.addresses.find((a) => a.isDefault) || addrRes.addresses[0];
        state.activeAddressId = def.id;
      } else {
        state.activeAddressId = null;
      }
      state.orders = ordersRes.orders;
      state.notifications = notifRes.notifications;
      Store.save();
    } catch (_err) {
      // Guest / expired session handled elsewhere
    }
  }

  async function refreshKitchenOrders() {
    const state = Store.getState();
    if (!Api.isLive() || !state.user.loggedIn || state.user.role !== 'kitchen') return;
    try {
      ctx.kitchenData = await Api.getKitchenOrders();
      if (ctx.route === 'kitchen') render({ preserveScroll: true });
    } catch (err) {
      showToast(err.message);
    }
  }

  async function bootBackend() {
    const status = await Api.detectBackend();
    updateModeBanner();
    if (!status.available) return;

    try {
      const catalog = await Api.getCatalog();
      Data.replaceCatalog(catalog);
    } catch (_err) {
      // Keep local catalog if fetch fails
    }

    const state = Store.getState();
    try {
      const me = await Api.me();
      state.user = {
        ...state.user,
        id: me.user.id,
        name: me.user.name,
        email: me.user.email,
        phone: me.user.phone,
        role: me.user.role,
        loggedIn: true,
        isGuest: false
      };
      state.payment.method = me.preferences.paymentMethod;
      state.payment.upiId = me.preferences.upiId;
      state.settings.orderAlerts = me.preferences.orderAlerts;
      state.settings.offerAlerts = me.preferences.offerAlerts;
      state.settings.vegOnlyDefault = me.preferences.vegOnlyDefault;
      Store.save();
      await syncUserDataFromApi();
    } catch (_err) {
      // User not signed in on server yet
      if (state.user.loggedIn) {
        state.user.loggedIn = false;
        state.user.isGuest = true;
        state.user.role = 'customer';
        Store.save();
      }
    }

    render({ preserveScroll: true });
    if (ctx.route === 'kitchen') await refreshKitchenOrders();
  }

  function parseHash() {
    const raw = (window.location.hash || '').replace(/^#\/?/, '').trim();
    if (!raw) {
      return { route: Store.getState().hasSeenOnboarding ? 'home' : 'splash', id: null };
    }
    const [head, rest] = raw.split('/');
    const id = rest ? decodeURIComponent(rest) : null;

    switch (head) {
      case 'splash':
      case 'onboarding':
      case 'login':
      case 'signup':
      case 'otp':
      case 'forgot':
      case 'home':
      case 'search':
      case 'categories':
      case 'restaurants':
      case 'favorites':
      case 'cart':
      case 'coupons':
      case 'addresses':
      case 'checkout':
      case 'payments':
      case 'orders':
      case 'profile':
      case 'edit-profile':
      case 'notifications':
      case 'help':
      case 'settings':
      case 'kitchen':
        return { route: head === 'edit-profile' ? 'editProfile' : head, id };
      case 'restaurant':
        return { route: 'restaurantDetails', id };
      case 'food':
        return { route: 'foodDetails', id };
      case 'address':
        return { route: 'addressForm', id: id || 'new' };
      case 'order-success':
        return { route: 'orderSuccess', id };
      case 'tracking':
        return { route: 'tracking', id };
      case 'order':
        return { route: 'orderDetails', id };
      default:
        return { route: 'home', id: null };
    }
  }

  function navigate(hash) {
    if (window.location.hash === hash) {
      render();
    } else {
      window.location.hash = hash;
    }
  }

  function renderBottomNav() {
    const show = BOTTOM_NAV_ROUTES.has(ctx.route);
    navEl.classList.toggle('hidden', !show);
    if (!show) return;

    const totals = Store.getTotals();
    const activeTab =
      ctx.route === 'home'
        ? 'home'
        : ['search', 'categories', 'restaurants', 'restaurantDetails'].includes(ctx.route)
        ? 'explore'
        : ctx.route === 'favorites'
        ? 'saved'
        : 'cart';

    navEl.innerHTML = `
      <a href="#/home" class="nav-item ${activeTab === 'home' ? 'active' : ''}">
        ${I.home(20)}<span>Home</span>
      </a>
      <a href="#/restaurants" class="nav-item ${activeTab === 'explore' ? 'active' : ''}">
        ${I.search(20)}<span>Explore</span>
      </a>
      <a href="#/favorites" class="nav-item ${activeTab === 'saved' ? 'active' : ''}">
        ${I.heart(20, activeTab === 'saved')}<span>Saved</span>
      </a>
      <a href="#/cart" class="nav-item ${activeTab === 'cart' ? 'active' : ''}">
        ${I.bag(20)}<span>Cart</span>
        ${totals.itemCount > 0 ? `<span class="nav-cart-badge">${totals.itemCount}</span>` : ''}
      </a>
    `;
  }

  function renderFloatingCart() {
    const existing = document.getElementById('floatingCartBar');
    if (existing) existing.remove();

    if (!['home', 'restaurants', 'restaurantDetails'].includes(ctx.route)) return;
    const totals = Store.getTotals();
    if (!totals.itemCount) return;

    const bar = document.createElement('a');
    bar.id = 'floatingCartBar';
    bar.href = '#/cart';
    bar.className = 'floating-cart-bar';
    bar.innerHTML = `<span>${totals.itemCount} item${totals.itemCount > 1 ? 's' : ''} · ${Store.formatINR(totals.total)}</span><span>View cart →</span>`;
    document.getElementById('appShell').appendChild(bar);
  }

  function render({ preserveScroll = false } = {}) {
    const parsed = parseHash();
    const changedRoute = parsed.route !== ctx.route || parsed.id !== ctx.id;
    ctx.route = parsed.route;
    ctx.id = parsed.id;

    if (ctx.route === 'foodDetails' && ctx.id !== ctx.lastFoodId) {
      ctx.lastFoodId = ctx.id;
      ctx.foodDraft = { spice: 'Medium', addons: [], qty: 1 };
    }

    const scrollTop = preserveScroll ? appEl.scrollTop : 0;
    const renderer = Views[ctx.route] || Views.home;
    appEl.innerHTML = renderer(ctx);
    renderBottomNav();
    renderFloatingCart();
    bindRouteSpecificControls();

    if (changedRoute && !preserveScroll) {
      appEl.scrollTop = 0;
    } else {
      appEl.scrollTop = scrollTop;
    }

    if (changedRoute && ctx.route === 'kitchen') {
      refreshKitchenOrders();
    }
  }

  function addItemToCart(dish, { spice = 'Medium', addons = [], qty = 1 } = {}) {
    const state = Store.getState();
    const sortedAddons = [...addons].sort();
    const cartKey = `${dish.id}::${spice}::${sortedAddons.join(',')}`;

    const commit = (clearFirst) => {
      if (clearFirst) {
        state.cart = [];
        state.appliedCoupon = null;
      }
      const existing = state.cart.find((item) => item.cartKey === cartKey);
      if (existing) {
        existing.qty += qty;
      } else {
        state.cart.push({
          cartKey,
          dishId: dish.id,
          restaurantId: dish.restaurantId,
          qty,
          spice,
          addons: sortedAddons
        });
      }
      Store.save();
      showToast(`Added ${dish.name} to cart`);
      render({ preserveScroll: true });
    };

    const currentRestId = state.cart[0]?.restaurantId;
    if (currentRestId && currentRestId !== dish.restaurantId) {
      const currentRest = Data.getRestaurantById(currentRestId);
      const nextRest = Data.getRestaurantById(dish.restaurantId);
      showConfirm({
        title: 'Replace cart items?',
        body: `Your cart has items from ${currentRest?.name || 'another kitchen'}. Clear it to add from ${nextRest?.name || 'this kitchen'}?`,
        confirmLabel: 'Replace cart',
        onConfirm: () => commit(true)
      });
      return;
    }

    commit(false);
  }

  function setError(form, field, msg) {
    const el = form.querySelector(`[data-err="${field}"]`);
    if (el) el.textContent = msg || '';
  }

  function bindRouteSpecificControls() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      if (document.activeElement !== searchInput && ctx.searchQuery) {
        searchInput.focus();
        searchInput.setSelectionRange(searchInput.value.length, searchInput.value.length);
      }
      searchInput.addEventListener('input', (e) => {
        ctx.searchQuery = e.target.value;
        render({ preserveScroll: true });
        const nextInput = document.getElementById('searchInput');
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
        }
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && searchInput.value.trim()) {
          const term = searchInput.value.trim();
          const s = Store.getState();
          s.recentSearches = [term, ...s.recentSearches.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6);
          Store.save();
        }
      });
    }

    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        Store.getState().filters.sort = e.target.value;
        Store.save();
        render({ preserveScroll: true });
      });
    }

    const otpInputs = appEl.querySelectorAll('.otp-box');
    otpInputs.forEach((input, idx) => {
      input.addEventListener('input', () => {
        input.value = input.value.replace(/\D/g, '').slice(0, 1);
        if (input.value && otpInputs[idx + 1]) otpInputs[idx + 1].focus();
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value && otpInputs[idx - 1]) otpInputs[idx - 1].focus();
      });
    });

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = loginForm.email.value.trim();
        const password = loginForm.password.value;
        let ok = true;
        if (!email || (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/^\d{10}$/.test(email))) {
          setError(loginForm, 'email', 'Enter a valid email or 10-digit phone number.');
          ok = false;
        } else setError(loginForm, 'email', '');
        if (password.length < 6) {
          setError(loginForm, 'password', 'Password must be at least 6 characters.');
          ok = false;
        } else setError(loginForm, 'password', '');
        if (!ok) return;

        const state = Store.getState();
        if (Api.isLive()) {
          try {
            const res = await Api.login({ email, password });
            state.user = {
              ...state.user,
              id: res.user.id,
              name: res.user.name,
              email: res.user.email,
              phone: res.user.phone,
              role: res.user.role,
              loggedIn: true,
              isGuest: false
            };
            state.hasSeenOnboarding = true;
            Store.save();
            await syncUserDataFromApi();
            showToast(`Welcome back, ${res.user.name}!`);
            navigate(res.user.role === 'kitchen' ? '#/kitchen' : '#/home');
          } catch (err) {
            setError(loginForm, 'password', err.message);
          }
          return;
        }

        state.user.email = email.includes('@') ? email : state.user.email;
        state.user.phone = /^\d{10}$/.test(email) ? email : state.user.phone;
        state.user.passwordHash = await Store.hashDemoPassword(password);
        state.user.loggedIn = true;
        state.user.isGuest = false;
        state.hasSeenOnboarding = true;
        Store.save();
        showToast('Signed in (Demo Mode)');
        navigate('#/home');
      });
    }

    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
      signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = signupForm.name.value.trim();
        const email = signupForm.email.value.trim();
        const phone = signupForm.phone.value.trim();
        const password = signupForm.password.value;
        let ok = true;
        if (name.length < 2) { setError(signupForm, 'name', 'Enter your name.'); ok = false; } else setError(signupForm, 'name', '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError(signupForm, 'email', 'Enter a valid email.'); ok = false; } else setError(signupForm, 'email', '');
        if (!/^\d{10}$/.test(phone)) { setError(signupForm, 'phone', 'Enter a 10-digit phone number.'); ok = false; } else setError(signupForm, 'phone', '');
        if (password.length < 6) { setError(signupForm, 'password', 'Minimum 6 characters required.'); ok = false; } else setError(signupForm, 'password', '');
        if (!ok) return;

        const state = Store.getState();
        if (Api.isLive()) {
          try {
            const res = await Api.register({ name, email, phone, password });
            state.user = {
              id: res.user.id,
              name: res.user.name,
              email: res.user.email,
              phone: res.user.phone,
              role: res.user.role,
              avatar: '',
              loggedIn: true,
              isGuest: false
            };
            state.hasSeenOnboarding = true;
            Store.save();
            await syncUserDataFromApi();
            showToast('Account created in SQLite!');
            navigate('#/home');
          } catch (err) {
            setError(signupForm, 'email', err.message);
          }
          return;
        }

        state.user = {
          name,
          email,
          phone,
          avatar: '',
          loggedIn: true,
          isGuest: false,
          passwordHash: await Store.hashDemoPassword(password)
        };
        state.hasSeenOnboarding = true;
        Store.save();
        showToast('Demo account created locally');
        navigate('#/otp');
      });
    }

    const otpForm = document.getElementById('otpForm');
    if (otpForm) {
      otpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = Array.from(otpForm.querySelectorAll('.otp-box')).map((i) => i.value).join('');
        const errEl = document.getElementById('otpError');
        if (code !== '1234') {
          errEl.textContent = 'Invalid code. For DEMO MODE, enter 1234.';
          return;
        }
        errEl.textContent = '';
        const state = Store.getState();
        state.user.loggedIn = true;
        state.user.isGuest = false;
        state.hasSeenOnboarding = true;
        Store.save();
        showToast('Verified in Demo Mode');
        navigate('#/home');
      });
    }

    const forgotForm = document.getElementById('forgotForm');
    if (forgotForm) {
      forgotForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = forgotForm.email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setError(forgotForm, 'email', 'Enter a valid email address.');
          return;
        }
        setError(forgotForm, 'email', '');
        showToast('Demo mode: no real email sent');
        navigate('#/login');
      });
    }

    const couponForm = document.getElementById('couponForm');
    if (couponForm) {
      couponForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('couponCodeInput').value.trim().toUpperCase();
        applyCoupon(code, document.getElementById('couponError'));
      });
    }

    const addressForm = document.getElementById('addressForm');
    if (addressForm) {
      addressForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const editId = addressForm.dataset.editId;
        const payload = {
          label: addressForm.label.value,
          recipient: addressForm.recipient.value.trim(),
          street: addressForm.street.value.trim(),
          area: addressForm.area.value.trim(),
          city: addressForm.city.value.trim(),
          pincode: addressForm.pincode.value.trim()
        };
        let ok = true;
        if (payload.recipient.length < 2) { setError(addressForm, 'recipient', 'Recipient name required.'); ok = false; } else setError(addressForm, 'recipient', '');
        if (payload.street.length < 4) { setError(addressForm, 'street', 'Street address required.'); ok = false; } else setError(addressForm, 'street', '');
        if (payload.area.length < 2) { setError(addressForm, 'area', 'Area / locality required.'); ok = false; } else setError(addressForm, 'area', '');
        if (payload.city.length < 2) { setError(addressForm, 'city', 'City required.'); ok = false; } else setError(addressForm, 'city', '');
        if (!/^\d{6}$/.test(payload.pincode)) { setError(addressForm, 'pincode', 'Enter a valid 6-digit pincode.'); ok = false; } else setError(addressForm, 'pincode', '');
        if (!ok) return;

        const state = Store.getState();
        if (Api.isLive() && state.user.loggedIn) {
          try {
            if (editId) {
              await Api.updateAddress(editId, payload);
            } else {
              await Api.createAddress(payload);
            }
            await syncUserDataFromApi();
            showToast(editId ? 'Address updated in SQLite' : 'Address saved in SQLite');
            navigate('#/addresses');
          } catch (err) {
            showToast(err.message);
          }
          return;
        }

        if (editId) {
          const target = state.addresses.find((a) => a.id === editId);
          if (target) Object.assign(target, payload);
          showToast('Address updated');
        } else {
          const newId = `addr-${Date.now()}`;
          state.addresses.push({ id: newId, landmark: '', ...payload });
          state.activeAddressId = newId;
          showToast('Address saved');
        }
        Store.save();
        navigate('#/addresses');
      });
    }

    const upiForm = document.getElementById('upiForm');
    if (upiForm) {
      upiForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const upi = document.getElementById('upiInput').value.trim();
        const err = document.getElementById('upiError');
        if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upi)) {
          err.textContent = 'Enter a valid UPI format (e.g., name@demo).';
          return;
        }
        err.textContent = '';
        const state = Store.getState();
        state.payment.upiId = upi;
        Store.save();
        if (Api.isLive() && state.user.loggedIn) {
          try {
            await Api.updatePreferences({ upiId: upi, paymentMethod: state.payment.method });
          } catch (ex) {
            return showToast(ex.message);
          }
        }
        showToast('UPI preference saved');
      });
    }

    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
      profileForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = profileForm.name.value.trim();
        const email = profileForm.email.value.trim();
        const phone = profileForm.phone.value.trim();
        let ok = true;
        if (name.length < 2) { setError(profileForm, 'name', 'Name must be at least 2 characters.'); ok = false; } else setError(profileForm, 'name', '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError(profileForm, 'email', 'Enter a valid email.'); ok = false; } else setError(profileForm, 'email', '');
        if (!/^\d{10}$/.test(phone)) { setError(profileForm, 'phone', 'Enter a 10-digit phone number.'); ok = false; } else setError(profileForm, 'phone', '');
        if (!ok) return;

        const u = Store.getState().user;
        if (Api.isLive() && u.loggedIn) {
          try {
            const res = await Api.updateProfile({ name, email, phone });
            u.name = res.user.name;
            u.email = res.user.email;
            u.phone = res.user.phone;
          } catch (err) {
            setError(profileForm, 'email', err.message);
            return;
          }
        } else {
          u.name = name;
          u.email = email;
          u.phone = phone;
        }
        Store.save();
        showToast('Profile saved');
        navigate('#/profile');
      });
    }

    const supportForm = document.getElementById('supportForm');
    if (supportForm) {
      supportForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const topic = supportForm.topic.value;
        const msg = supportForm.message.value.trim();
        if (msg.length < 10) {
          setError(supportForm, 'message', 'Please enter at least 10 characters.');
          return;
        }
        setError(supportForm, 'message', '');
        const state = Store.getState();
        if (Api.isLive()) {
          try {
            const res = await Api.createSupportTicket({ topic, message: msg });
            state.supportTickets.push({ id: res.ticket.id, topic, message: msg, createdAt: Store.nowTimeLabel() });
            Store.save();
            showToast(`Ticket #${res.ticket.id} saved in SQLite`);
            render({ preserveScroll: true });
            return;
          } catch (err) {
            showToast(err.message);
            return;
          }
        }
        state.supportTickets.push({
          id: `TKT-${Date.now().toString().slice(-4)}`,
          topic,
          message: msg,
          createdAt: Store.nowTimeLabel()
        });
        Store.save();
        showToast('Saved locally (Demo support note)');
        render({ preserveScroll: true });
      });
    }
  }

  function applyCoupon(code, errEl) {
    const coupon = Data.getCouponByCode(code);
    const totals = Store.getTotals();
    if (!coupon) {
      if (errEl) errEl.textContent = 'Invalid coupon. Try ZAVO50, FREEDEL, or WELCOME20.';
      else showToast('Invalid coupon code');
      return;
    }
    if (totals.subtotal < coupon.minSubtotal) {
      const msg = `${coupon.code} needs a minimum order of ${Store.formatINR(coupon.minSubtotal)}.`;
      if (errEl) errEl.textContent = msg;
      else showToast(msg);
      return;
    }
    Store.getState().appliedCoupon = coupon.code;
    Store.save();
    showToast(`${coupon.code} applied`);
    navigate('#/cart');
  }

  appEl.addEventListener('click', async (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    const state = Store.getState();

    switch (action) {
      case 'splash-start':
        ctx.onboardingIndex = 0;
        navigate('#/onboarding');
        break;
      case 'next-onboarding':
        ctx.onboardingIndex += 1;
        render();
        break;
      case 'finish-onboarding':
        state.hasSeenOnboarding = true;
        Store.save();
        navigate('#/home');
        break;
      case 'guest-login':
        state.user.isGuest = true;
        state.user.loggedIn = false;
        state.hasSeenOnboarding = true;
        Store.save();
        showToast('Browsing as guest');
        navigate('#/home');
        break;
      case 'logout':
        if (Api.isLive()) {
          try { await Api.logout(); } catch (_err) {}
        }
        state.user.loggedIn = false;
        state.user.isGuest = true;
        state.user.role = 'customer';
        Store.save();
        showToast('Signed out');
        navigate('#/home');
        break;
      case 'autofill-otp':
        appEl.querySelectorAll('.otp-box').forEach((box, i) => { box.value = '1234'[i]; });
        break;
      case 'pick-category':
        state.filters.category = target.dataset.id;
        Store.save();
        navigate('#/restaurants');
        break;
      case 'set-cat':
        state.filters.category = target.dataset.id;
        Store.save();
        render({ preserveScroll: true });
        break;
      case 'toggle-filter': {
        const key = target.dataset.key;
        state.filters[key] = !state.filters[key];
        Store.save();
        render({ preserveScroll: true });
        break;
      }
      case 'reset-filters':
        state.filters = { category: 'all', vegOnly: false, fastOnly: false, topRated: false, sort: 'recommended' };
        Store.save();
        render({ preserveScroll: true });
        break;
      case 'preview-skeleton':
        ctx.showSkeleton = true;
        render({ preserveScroll: true });
        setTimeout(() => {
          ctx.showSkeleton = false;
          if (ctx.route === 'restaurants') render({ preserveScroll: true });
        }, 700);
        break;
      case 'use-search':
        ctx.searchQuery = target.dataset.value || '';
        render();
        break;
      case 'clear-search':
        ctx.searchQuery = '';
        render();
        break;
      case 'clear-recent':
        state.recentSearches = [];
        Store.save();
        render({ preserveScroll: true });
        break;
      case 'quick-add': {
        const dish = Data.getDishById(target.dataset.id);
        if (dish) addItemToCart(dish);
        break;
      }
      case 'toggle-fav-rest':
      case 'toggle-fav-dish': {
        const itemType = action === 'toggle-fav-rest' ? 'restaurant' : 'dish';
        const id = target.dataset.id;
        if (Api.isLive() && state.user.loggedIn) {
          try {
            const res = await Api.toggleFavorite(itemType, id);
            state.favorites = res.favorites;
            Store.save();
            showToast(res.saved ? 'Saved to favorites' : 'Removed from saved');
            render({ preserveScroll: true });
          } catch (err) {
            showToast(err.message);
          }
          break;
        }
        const list = itemType === 'restaurant' ? state.favorites.restaurants : state.favorites.dishes;
        const idx = list.indexOf(id);
        if (idx >= 0) {
          list.splice(idx, 1);
          showToast('Removed from saved');
        } else {
          list.push(id);
          showToast('Saved');
        }
        Store.save();
        render({ preserveScroll: true });
        break;
      }
      case 'draft-spice':
        ctx.foodDraft.spice = target.dataset.value;
        render({ preserveScroll: true });
        break;
      case 'draft-qty': {
        const delta = Number(target.dataset.delta);
        ctx.foodDraft.qty = Math.min(10, Math.max(1, ctx.foodDraft.qty + delta));
        render({ preserveScroll: true });
        break;
      }
      case 'add-draft-to-cart': {
        const dish = Data.getDishById(target.dataset.id);
        if (dish) addItemToCart(dish, ctx.foodDraft);
        break;
      }
      case 'cart-qty': {
        const key = target.dataset.key;
        const delta = Number(target.dataset.delta);
        const item = state.cart.find((c) => c.cartKey === key);
        if (item) {
          item.qty += delta;
          if (item.qty <= 0) {
            state.cart = state.cart.filter((c) => c.cartKey !== key);
            if (!state.cart.length) state.appliedCoupon = null;
          }
          Store.save();
          render({ preserveScroll: true });
        }
        break;
      }
      case 'apply-coupon':
        applyCoupon(target.dataset.code);
        break;
      case 'remove-coupon':
        e.preventDefault();
        state.appliedCoupon = null;
        Store.save();
        showToast('Coupon removed');
        render({ preserveScroll: true });
        break;
      case 'select-address':
        state.activeAddressId = target.dataset.id;
        if (Api.isLive() && state.user.loggedIn) {
          try { await Api.updateAddress(target.dataset.id, { isDefault: true }); } catch (_err) {}
        }
        Store.save();
        showToast('Delivery address updated');
        render({ preserveScroll: true });
        break;
      case 'delete-address': {
        const id = target.dataset.id;
        if (Api.isLive() && state.user.loggedIn) {
          try {
            await Api.deleteAddress(id);
            await syncUserDataFromApi();
            showToast('Address removed');
            render({ preserveScroll: true });
          } catch (err) {
            showToast(err.message);
          }
          break;
        }
        state.addresses = state.addresses.filter((a) => a.id !== id);
        if (state.activeAddressId === id) state.activeAddressId = state.addresses[0]?.id || null;
        Store.save();
        showToast('Address removed');
        render({ preserveScroll: true });
        break;
      }
      case 'place-order': {
        const totals = Store.getTotals();
        const addr = Store.getActiveAddress();
        if (!totals.itemCount) { showToast('Your cart is empty'); return; }

        if (Api.isLive()) {
          if (!state.user.loggedIn) {
            showToast('Please sign in to place a database-backed order');
            navigate('#/login');
            return;
          }
          if (!addr) {
            showToast('Add a delivery address first');
            navigate('#/address/new');
            return;
          }
          try {
            const notesEl = document.getElementById('orderNotes');
            const res = await Api.placeOrder({
              items: state.cart.map((c) => ({
                dishId: c.dishId,
                qty: c.qty,
                spice: c.spice,
                addons: c.addons
              })),
              couponCode: state.appliedCoupon,
              addressId: addr.id,
              paymentMethod: state.payment.method,
              notes: notesEl ? notesEl.value.trim() : ''
            });
            state.cart = [];
            state.appliedCoupon = null;
            await syncUserDataFromApi();
            navigate(`#/order-success/${res.order.id}`);
          } catch (err) {
            showToast(err.message);
          }
          return;
        }

        if (!addr) {
          showToast('Please select a delivery address');
          navigate('#/addresses');
          return;
        }
        const orderId = `ZAVO-${Math.floor(1100 + Math.random() * 8800)}`;
        const payMap = {
          upi: `UPI (Demo · ${state.payment.upiId || 'default'})`,
          card: 'Card (Demo label)',
          cod: 'Cash on Delivery'
        };
        const orderItems = state.cart
          .map((item) => {
            const dish = Data.getDishById(item.dishId);
            if (!dish) return null;
            const addonObjs = (item.addons || [])
              .map((id) => (dish.addons || []).find((a) => a.id === id))
              .filter(Boolean);
            return {
              dishId: dish.id,
              name: dish.name,
              qty: item.qty,
              unitPrice: dish.price + addonObjs.reduce((s, a) => s + a.price, 0),
              spice: item.spice,
              addonLabels: addonObjs.map((a) => a.label)
            };
          })
          .filter(Boolean);

        state.orders.unshift({
          id: orderId,
          isDemoSeed: false,
          restaurantId: totals.restaurant?.id || '',
          restaurantName: totals.restaurant?.name || 'ZAVO Kitchen',
          items: orderItems,
          subtotal: totals.subtotal,
          discount: totals.discount + totals.deliveryDiscount,
          couponCode: totals.activeCouponObj?.code || null,
          deliveryFee: totals.deliveryFee,
          taxes: totals.taxes,
          total: totals.total,
          addressLabel: `${addr.label} — ${addr.area}, ${addr.city}`,
          paymentMethod: payMap[state.payment.method] || payMap.cod,
          statusIndex: 0,
          cancelled: false,
          placedAt: `Today, ${Store.nowTimeLabel()}`,
          etaLabel: totals.restaurant ? `${totals.restaurant.etaMin}–${totals.restaurant.etaMax} min (demo)` : '30 min (demo)'
        });
        Store.addNotification(`Order #${orderId} placed (Demo)`, `Sent to ${totals.restaurant?.name || 'kitchen'} for ${Store.formatINR(totals.total)}.`);
        state.cart = [];
        state.appliedCoupon = null;
        Store.save();
        navigate(`#/order-success/${orderId}`);
        break;
      }
      case 'refresh-order':
        try {
          const res = await Api.getOrder(target.dataset.id);
          const idx = state.orders.findIndex((o) => o.id === res.order.id);
          if (idx >= 0) state.orders[idx] = res.order;
          else state.orders.unshift(res.order);
          Store.save();
          showToast(`Status: ${res.order.statusLabel}`);
          render({ preserveScroll: true });
        } catch (err) {
          showToast(err.message);
        }
        break;
      case 'advance-order': {
        const order = state.orders.find((o) => o.id === target.dataset.id);
        if (order && !order.cancelled && order.statusIndex < 3) {
          order.statusIndex += 1;
          const labels = ['Order received', 'Kitchen is preparing', 'Out for delivery', 'Delivered'];
          Store.addNotification(`Order #${order.id}: ${labels[order.statusIndex]}`, 'Updated via simulated tracking button.');
          Store.save();
          showToast(`Status: ${labels[order.statusIndex]}`);
          render({ preserveScroll: true });
        }
        break;
      }
      case 'cancel-order': {
        const id = target.dataset.id;
        showConfirm({
          title: `Cancel order #${id}?`,
          body: 'This will cancel the order before dispatch.',
          confirmLabel: 'Cancel order',
          danger: true,
          onConfirm: async () => {
            if (Api.isLive() && state.user.loggedIn) {
              try {
                await Api.cancelOrder(id);
                await syncUserDataFromApi();
                showToast('Order cancelled in SQLite');
                render({ preserveScroll: true });
              } catch (err) {
                showToast(err.message);
              }
              return;
            }
            const order = state.orders.find((o) => o.id === id);
            if (order) {
              order.cancelled = true;
              Store.addNotification(`Order #${order.id} cancelled`, 'Cancelled locally in demo mode.');
              Store.save();
              showToast('Order cancelled');
              render({ preserveScroll: true });
            }
          }
        });
        break;
      }
      case 'refresh-kitchen':
        await refreshKitchenOrders();
        showToast('Kitchen queue refreshed');
        break;
      case 'kitchen-advance':
        try {
          const res = await Api.advanceKitchenOrder(target.dataset.id);
          await refreshKitchenOrders();
          showToast(`#${res.order.id} → ${res.order.statusLabel}`);
        } catch (err) {
          showToast(err.message);
        }
        break;
      case 'reorder': {
        const order = state.orders.find((o) => o.id === target.dataset.id);
        if (!order) return;
        const firstDish = order.items[0] && Data.getDishById(order.items[0].dishId);
        if (!firstDish) { showToast('Items are no longer in catalog'); return; }
        state.cart = order.items
          .filter((it) => Data.getDishById(it.dishId))
          .map((it) => ({
            cartKey: `${it.dishId}::${it.spice || 'Medium'}::`,
            dishId: it.dishId,
            restaurantId: Data.getDishById(it.dishId).restaurantId,
            qty: it.qty,
            spice: it.spice || 'Medium',
            addons: []
          }));
        state.appliedCoupon = null;
        Store.save();
        showToast('Items added back to cart');
        navigate('#/cart');
        break;
      }
      case 'mark-all-read':
        if (Api.isLive() && state.user.loggedIn) {
          try { await Api.readAllNotifications(); } catch (_err) {}
        }
        state.notifications.forEach((n) => { n.read = true; });
        Store.save();
        showToast('All marked as read');
        render({ preserveScroll: true });
        break;
      case 'clear-notifications':
        if (Api.isLive() && state.user.loggedIn) {
          try { await Api.clearNotifications(); } catch (_err) {}
        }
        state.notifications = [];
        Store.save();
        render();
        break;
      case 'toggle-setting': {
        const key = target.dataset.key;
        state.settings[key] = !state.settings[key];
        if (key === 'vegOnlyDefault') {
          state.filters.vegOnly = state.settings.vegOnlyDefault;
        }
        Store.save();
        if (Api.isLive() && state.user.loggedIn) {
          try {
            await Api.updatePreferences({
              orderAlerts: state.settings.orderAlerts,
              offerAlerts: state.settings.offerAlerts,
              vegOnlyDefault: state.settings.vegOnlyDefault
            });
          } catch (_err) {}
        }
        render({ preserveScroll: true });
        break;
      }
      case 'confirm-reset':
        showConfirm({
          title: 'Reset local browser data?',
          body: 'This resets local cart, saved UI state, and guest demo data. Server SQLite records remain safe.',
          confirmLabel: 'Reset',
          danger: true,
          onConfirm: () => {
            Store.reset();
            showToast('Local state reset');
            navigate('#/splash');
          }
        });
        break;
      default:
        break;
    }
  });

  appEl.addEventListener('change', async (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    if (target.dataset.action === 'draft-addon') {
      const id = target.dataset.id;
      const list = ctx.foodDraft.addons;
      if (target.checked && !list.includes(id)) list.push(id);
      if (!target.checked) ctx.foodDraft.addons = list.filter((x) => x !== id);
      render({ preserveScroll: true });
    } else if (target.dataset.action === 'select-payment') {
      Store.getState().payment.method = target.value;
      Store.save();
      if (Api.isLive() && Store.getState().user.loggedIn) {
        try { await Api.updatePreferences({ paymentMethod: target.value }); } catch (_err) {}
      }
      render({ preserveScroll: true });
    }
  });

  modalRoot.addEventListener('click', (e) => {
    if (e.target === modalRoot) closeModal();
  });

  if ('serviceWorker' in navigator && /^https?:/.test(window.location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.addEventListener('hashchange', () => render());
  render();
  bootBackend();
})();
