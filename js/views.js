/* ZAVO View Renderers — All dynamic strings escaped via ZavoStore.escapeHtml */
(function () {
  const esc = (v) => window.ZavoStore.escapeHtml(v);
  const inr = (v) => window.ZavoStore.formatINR(v);
  const I = window.ZavoIcons;

  const STATUS_STEPS = [
    { key: 'received', label: 'Order received', sub: 'Sent to restaurant kitchen' },
    { key: 'preparing', label: 'Kitchen is preparing', sub: 'Freshly cooking your items' },
    { key: 'out', label: 'Out for delivery', sub: 'Rider on the way (simulated)' },
    { key: 'delivered', label: 'Delivered', sub: 'Enjoy your meal!' }
  ];

  const greetingForHour = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const backHeader = ({ backHref, backAction, tag, title, subtitle, rightHtml = '' }) => `
    <header class="screen-header">
      <div class="header-top-row">
        ${
          backAction
            ? `<button type="button" class="icon-btn soft" data-action="${esc(backAction)}" aria-label="Go back">${I.back(20)}</button>`
            : `<a href="${esc(backHref || '#/home')}" class="icon-btn soft" aria-label="Go back">${I.back(20)}</a>`
        }
        <div style="display:flex;align-items:center;gap:8px;">
          ${tag ? `<span class="journey-tag">${esc(tag)}</span>` : ''}
          ${rightHtml}
        </div>
      </div>
      ${title ? `<h1 class="page-title">${esc(title)}</h1>` : ''}
      ${subtitle ? `<p class="page-subtitle">${esc(subtitle)}</p>` : ''}
    </header>
  `;

  const renderDishCard = (dish, { showRestaurant = false } = {}) => {
    const rest = showRestaurant ? window.ZavoData.getRestaurantById(dish.restaurantId) : null;
    return `
      <div class="dish-card">
        <a href="#/food/${esc(dish.id)}" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;">
          <img class="dish-thumb" src="${esc(dish.image)}" alt="${esc(dish.name)}" loading="lazy" />
          <div class="dish-info">
            <div class="dish-title-row">
              <span class="diet-dot ${dish.veg ? '' : 'nonveg'}" title="${dish.veg ? 'Vegetarian' : 'Non-vegetarian'}"></span>
              <span class="dish-name">${esc(dish.name)}</span>
            </div>
            <span class="dish-desc">${rest ? `${esc(rest.name)} · ` : ''}${esc(dish.description)}</span>
            <span class="dish-price">${inr(dish.price)}</span>
          </div>
        </a>
        <button type="button" class="dish-add-btn" data-action="quick-add" data-id="${esc(dish.id)}" aria-label="Add ${esc(dish.name)} to cart">
          ${I.plus(18)}
        </button>
      </div>
    `;
  };

  const renderRestaurantFullCard = (rest, favIds) => {
    const isFav = favIds.includes(rest.id);
    return `
      <article class="rest-card-full">
        <div class="rest-card-media">
          <a href="#/restaurant/${esc(rest.id)}">
            <img src="${esc(rest.image)}" alt="${esc(rest.name)}" loading="lazy" />
          </a>
          <button type="button" class="icon-btn rest-fav-float ${isFav ? 'is-active' : ''}" data-action="toggle-fav-rest" data-id="${esc(rest.id)}" aria-label="${isFav ? 'Remove from favorites' : 'Save restaurant'}">
            ${I.heart(18, isFav)}
          </button>
        </div>
        <a href="#/restaurant/${esc(rest.id)}" class="rest-card-body">
          <div class="row-between">
            <strong style="font-size:16px;color:var(--text-white);">${esc(rest.name)}</strong>
            <span class="badge-lime">★ ${rest.rating.toFixed(1)} demo</span>
          </div>
          <span class="row-sub">${esc(rest.cuisineLabel)} · ${esc(rest.area.split(',')[0])}</span>
          <div class="meta-chips" style="margin-top:2px;">
            <span class="badge-dark">${rest.etaMin}–${rest.etaMax} min</span>
            <span class="badge-dark">${inr(rest.deliveryFee)} delivery</span>
            ${rest.pureVeg ? '<span class="badge-olive">Pure Veg</span>' : ''}
          </div>
        </a>
      </article>
    `;
  };

  const views = {
    splash() {
      return `
        <section class="splash-screen">
          <div class="splash-topbar">
            <span class="splash-wordmark-sm">ZAVO</span>
            <span class="splash-tag">ZAVO / APP</span>
          </div>
          <div class="splash-center">
            <div class="brand-symbol-box">
              <img src="assets/icons/z-symbol.svg" alt="ZAVO mark" width="40" height="40" />
            </div>
            <h1 class="splash-wordmark-xl">ZAVO</h1>
            <p class="splash-tagline">Good Food. Great Mood.</p>
            <p class="splash-sub">LOCAL FAVOURITES, DELIVERED</p>
          </div>
          <div class="splash-actions">
            <button type="button" class="btn btn-primary" data-action="splash-start">
              Get started ${I.arrowRight(18)}
            </button>
            <a href="#/home" class="btn btn-ghost">Skip directly to Home</a>
          </div>
        </section>
      `;
    },

    onboarding(ctx) {
      const slides = [
        {
          img: 'assets/images/biryani.jpg',
          badge: '01 / DISCOVER',
          title: 'Craving something bold?',
          body: 'Explore curated local kitchens across Pizza, Burgers, Biryani, South Indian, Desserts and more.'
        },
        {
          img: 'assets/images/paneer-pizza.jpg',
          badge: '02 / TRANSPARENT PRICING',
          title: 'Every fee shown up front.',
          body: 'Apply demo coupons like ZAVO50, customize spice & add-ons, and see live totals before placing an order.'
        },
        {
          img: 'assets/images/smash-burger.jpg',
          badge: '03 / TRACKING FLOW',
          title: 'Step-by-step order tracking.',
          body: 'Follow your demo order from kitchen confirmation to doorstep using the interactive milestone tracker.'
        }
      ];
      const idx = Math.min(Math.max(ctx.onboardingIndex || 0, 0), slides.length - 1);
      const slide = slides[idx];
      const isLast = idx === slides.length - 1;
      return `
        <section class="screen">
          <div class="header-top-row">
            <span class="splash-wordmark-sm" style="font-size:20px;">ZAVO</span>
            <button type="button" class="btn-ghost" data-action="finish-onboarding">Skip</button>
          </div>
          <div class="onboarding-card">
            <div class="onboarding-hero">
              <img src="${esc(slide.img)}" alt="${esc(slide.title)}" />
              <span class="badge-lime onboarding-hero-badge">${esc(slide.badge)}</span>
            </div>
            <div class="stack-sm">
              <h1 class="page-title">${esc(slide.title)}</h1>
              <p class="page-subtitle" style="font-size:14.5px;">${esc(slide.body)}</p>
            </div>
            <div class="stack">
              <div class="onboarding-dots" aria-label="Slide ${idx + 1} of ${slides.length}">
                ${slides.map((_, i) => `<span class="onboarding-dot ${i === idx ? 'active' : ''}"></span>`).join('')}
              </div>
              <button type="button" class="btn btn-primary" data-action="${isLast ? 'finish-onboarding' : 'next-onboarding'}">
                ${isLast ? 'Enter ZAVO' : 'Next'} ${I.arrowRight(18)}
              </button>
              <a href="#/login" class="btn btn-secondary">Sign in (Demo Mode)</a>
            </div>
          </div>
        </section>
      `;
    },

    login() {
      const live = Boolean(window.ZavoApi?.isLive());
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/home', tag: 'ACCESS / 01', title: 'Welcome back', subtitle: live ? 'Sign in to your SQLite-backed ZAVO account.' : 'Sign in to sync your local demo profile.' })}
          <div class="demo-banner">${I.shield(16)}<span>${
            live
              ? '<strong>LIVE API AUTH:</strong> Passwords are verified with <code>scrypt</code> + <code>timingSafeEqual</code>, and sessions use <code>HttpOnly</code> cookies stored hashed in SQLite.'
              : '<strong>DEMO MODE:</strong> Static hosting detected. Credentials stay locally in this browser via <code>localStorage</code>.'
          }</span></div>
          <form id="loginForm" class="stack" novalidate>
            <div class="field">
              <label for="loginEmail">Email or phone number</label>
              <input id="loginEmail" name="email" class="input" type="text" placeholder="ananya@example.com" autocomplete="username" required />
              <span class="field-error" data-err="email"></span>
            </div>
            <div class="field">
              <label for="loginPassword">Password</label>
              <input id="loginPassword" name="password" class="input" type="password" placeholder="Minimum 6 characters" autocomplete="current-password" required />
              <span class="field-error" data-err="password"></span>
            </div>
            <div class="row-between">
              <span class="text-sm text-muted">Demo OTP available too</span>
              <a href="#/forgot" class="text-sm inline-link">Forgot password?</a>
            </div>
            <button type="submit" class="btn btn-primary">Sign in (Demo) ${I.arrowRight(18)}</button>
          </form>
          <a href="#/otp" class="btn btn-secondary">Continue with Demo OTP</a>
          <button type="button" class="btn btn-ghost" data-action="guest-login">Continue as Guest</button>
          <p class="text-sm text-center text-muted mt-4">New to ZAVO? <a href="#/signup" class="inline-link">Create account</a></p>
        </section>
      `;
    },

    signup() {
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/login', tag: 'ACCESS / 02', title: 'Create account', subtitle: 'Set up your local ZAVO profile.' })}
          <div class="demo-banner">${I.info(16)}<span><strong>DEMO MODE:</strong> Account is saved locally in your browser only.</span></div>
          <form id="signupForm" class="stack" novalidate>
            <div class="field">
              <label for="suName">Full name</label>
              <input id="suName" name="name" class="input" type="text" placeholder="Your name" required />
              <span class="field-error" data-err="name"></span>
            </div>
            <div class="field">
              <label for="suEmail">Email address</label>
              <input id="suEmail" name="email" class="input" type="email" placeholder="you@example.com" required />
              <span class="field-error" data-err="email"></span>
            </div>
            <div class="field">
              <label for="suPhone">Phone number</label>
              <input id="suPhone" name="phone" class="input" type="tel" placeholder="10-digit mobile number" maxlength="10" required />
              <span class="field-error" data-err="phone"></span>
            </div>
            <div class="field">
              <label for="suPassword">Password</label>
              <input id="suPassword" name="password" class="input" type="password" placeholder="At least 6 characters" required />
              <span class="field-error" data-err="password"></span>
            </div>
            <button type="submit" class="btn btn-primary">Create demo account ${I.arrowRight(18)}</button>
          </form>
          <p class="text-sm text-center text-muted">Already have one? <a href="#/login" class="inline-link">Sign in</a></p>
        </section>
      `;
    },

    otp() {
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/login', tag: 'ACCESS / OTP', title: 'Verify OTP', subtitle: 'Enter the 4-digit demo code to continue.' })}
          <div class="demo-banner">${I.info(16)}<span><strong>SIMULATED OTP:</strong> No real SMS is sent. Use demo code <strong>1234</strong> to verify locally.</span></div>
          <form id="otpForm" class="stack" novalidate>
            <div class="otp-row" aria-label="4-digit verification code">
              <input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 1" data-otp="0" />
              <input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 2" data-otp="1" />
              <input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 3" data-otp="2" />
              <input class="otp-box" type="text" inputmode="numeric" maxlength="1" aria-label="Digit 4" data-otp="3" />
            </div>
            <span class="field-error" id="otpError"></span>
            <button type="submit" class="btn btn-primary">Verify & Continue ${I.arrowRight(18)}</button>
            <button type="button" class="btn btn-ghost" data-action="autofill-otp">Autofill demo code (1234)</button>
          </form>
        </section>
      `;
    },

    forgot() {
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/login', tag: 'ACCESS / RESET', title: 'Forgot password?', subtitle: 'Validate your email for a local demo reset note.' })}
          <div class="demo-banner">${I.info(16)}<span><strong>DEMO MODE:</strong> No reset email will be dispatched because there is no mail server connected.</span></div>
          <form id="forgotForm" class="stack" novalidate>
            <div class="field">
              <label for="fgEmail">Registered email</label>
              <input id="fgEmail" name="email" class="input" type="email" placeholder="you@example.com" required />
              <span class="field-error" data-err="email"></span>
            </div>
            <button type="submit" class="btn btn-primary">Submit demo request</button>
          </form>
        </section>
      `;
    },

    home() {
      const state = window.ZavoStore.getState();
      const activeAddr = window.ZavoStore.getActiveAddress();
      const unread = window.ZavoStore.getUnreadCount();
      const firstName = (state.user.name || 'Friend').split(' ')[0];
      const locationText = activeAddr ? `${activeAddr.area}, ${activeAddr.city}` : 'Select address';

      const trending = window.ZavoData.restaurants.filter((r) => r.trending);
      const recommended = window.ZavoData.dishes.filter((d) => d.recommended).slice(0, 2);
      const popular = window.ZavoData.dishes.find((d) => d.id === 'butter-chicken-bowl') || window.ZavoData.dishes[1];
      const bestRated = [...window.ZavoData.restaurants].sort((a, b) => b.rating - a.rating)[0];
      const lastOrder = state.orders[0];

      return `
        <section class="screen has-bottom-nav">
          <div class="home-topbar">
            <a href="#/addresses" class="location-trigger" aria-label="Change delivery address">
              <span class="location-pin">${I.pin(20)}</span>
              <span class="location-copy">
                <span class="location-kicker">DELIVER TO</span>
                <span class="location-value">${esc(locationText)} ${I.chevronDown(14)}</span>
              </span>
            </a>
            <a href="#/notifications" class="icon-btn" aria-label="Notifications">
              ${I.bell(20)}
              ${unread > 0 ? `<span class="notif-dot">${unread}</span>` : ''}
            </a>
            <a href="#/profile" class="avatar-btn" aria-label="User profile">
              ${state.user.avatar ? `<img src="${esc(state.user.avatar)}" alt="${esc(firstName)}" />` : esc(firstName.charAt(0).toUpperCase())}
            </a>
          </div>

          <h1 class="home-greeting">${greetingForHour()}, ${esc(firstName)}.</h1>

          <a href="#/search" class="search-bar-trigger">
            <span style="color:var(--accent);display:inline-flex;">${I.search(18)}</span>
            <span>Search dishes or restaurants</span>
          </a>

          <a href="#/restaurants" class="campaign-card">
            <div class="campaign-copy">
              <span class="campaign-kicker">THE ZAVO EDIT</span>
              <h2 class="campaign-title">Big flavour.<br />Better mood.</h2>
              <span class="campaign-cta">Explore the local edit ↗</span>
            </div>
            <div class="campaign-media">
              <img src="assets/images/biryani.jpg" alt="Fresh saffron biryani" />
            </div>
          </a>

          <div class="section-heading">
            <h2>What sounds good?</h2>
            <a href="#/categories" class="section-link">All categories ${I.arrowRight(14)}</a>
          </div>
          <div class="category-grid-4">
            ${window.ZavoData.categories
              .map(
                (cat) => `
                  <button type="button" class="category-tile" data-action="pick-category" data-id="${esc(cat.id)}">
                    <div class="category-img-wrap">
                      <img src="${esc(cat.image)}" alt="${esc(cat.label)}" loading="lazy" />
                    </div>
                    <span class="category-label">${esc(cat.label)}</span>
                  </button>
                `
              )
              .join('')}
          </div>

          <div class="section-heading">
            <h2>Trending near you</h2>
            <a href="#/restaurants" class="section-link">See all ${I.arrowRight(14)}</a>
          </div>
          <div class="h-scroll">
            ${trending
              .map(
                (r) => `
                  <a href="#/restaurant/${esc(r.id)}" class="rest-mini-card">
                    <img src="${esc(r.image)}" alt="${esc(r.name)}" loading="lazy" />
                    <div class="rest-mini-body">
                      <span class="rest-mini-name">${esc(r.name)}</span>
                      <span class="rest-mini-cuisine">${esc(r.cuisineLabel)}</span>
                      <span class="rest-mini-meta">★ ${r.rating.toFixed(1)} demo · ${r.etaMin}–${r.etaMax} min</span>
                    </div>
                  </a>
                `
              )
              .join('')}
          </div>

          <div class="section-heading">
            <h2>Recommended for you</h2>
          </div>
          <div class="stack">
            ${recommended.map((d) => renderDishCard(d)).join('')}
          </div>

          <div class="section-heading">
            <h2>Popular near you</h2>
          </div>
          ${renderDishCard(popular)}

          <div class="section-heading">
            <h2>Best-rated restaurants</h2>
          </div>
          <a href="#/restaurant/${esc(bestRated.id)}" class="row-card">
            <div class="row-copy">
              <span class="row-title">${esc(bestRated.name)}</span>
              <span class="row-sub">★ ${bestRated.rating.toFixed(1)} demo · ${bestRated.etaMin}–${bestRated.etaMax} min</span>
            </div>
            ${I.chevronRight(18)}
          </a>

          ${
            lastOrder
              ? `
            <div class="section-heading">
              <h2>Recently ordered</h2>
            </div>
            <a href="#/orders" class="row-card">
              <div class="row-copy">
                <span class="row-title">${esc(lastOrder.items[0]?.name || lastOrder.restaurantName)}</span>
                <span class="row-sub">${lastOrder.isDemoSeed ? 'Seeded demo order' : 'Your order'} · #${esc(lastOrder.id)} · ${inr(lastOrder.total)}</span>
              </div>
              ${I.chevronRight(18)}
            </a>`
              : ''
          }

          <div class="section-heading">
            <h2>Special offers</h2>
          </div>
          <a href="#/coupons" class="row-card highlight">
            <div class="row-tile olive">${I.ticket(20)}</div>
            <div class="row-copy">
              <span class="row-title">₹50 off on orders of ₹249+</span>
              <span class="row-sub">Use demo code <strong style="color:var(--accent);">ZAVO50</strong> in cart</span>
            </div>
            ${I.chevronRight(18)}
          </a>

          <div class="demo-banner">
            ${I.info(16)}
            <span>${
              window.ZavoApi?.isLive()
                ? 'Live catalog loaded from <strong>SQLite REST API</strong>. Ratings and sample menus are seeded demo listings.'
                : 'Listings, ratings, offers, and delivery estimates on this screen use sample local data.'
            }</span>
          </div>
        </section>
      `;
    },

    search(ctx) {
      const state = window.ZavoStore.getState();
      const query = String(ctx.searchQuery || '').trim();
      const q = query.toLowerCase();

      const matchingRests = q
        ? window.ZavoData.restaurants.filter(
            (r) =>
              r.name.toLowerCase().includes(q) ||
              r.cuisineLabel.toLowerCase().includes(q) ||
              r.categories.some((c) => c.includes(q))
          )
        : [];
      const matchingDishes = q
        ? window.ZavoData.dishes.filter(
            (d) =>
              d.name.toLowerCase().includes(q) ||
              d.description.toLowerCase().includes(q) ||
              d.category.includes(q)
          )
        : [];

      const hasResults = matchingRests.length > 0 || matchingDishes.length > 0;

      return `
        <section class="screen has-bottom-nav">
          ${backHeader({ backHref: '#/home', tag: 'DISCOVERY / SEARCH', title: 'Search', subtitle: 'Find dishes, cuisines, or kitchens.' })}
          <div class="search-input-wrap">
            <span class="search-leading">${I.search(18)}</span>
            <input id="searchInput" class="input" type="search" value="${esc(query)}" placeholder="Try Biryani, Pizza, Dosa..." autocomplete="off" />
            ${
              query
                ? `<button type="button" class="search-clear" data-action="clear-search" aria-label="Clear search">${I.close(16)}</button>`
                : ''
            }
          </div>

          ${
            !query
              ? `
                <div class="stack-sm">
                  <div class="row-between">
                    <span class="journey-tag">Recent searches</span>
                    ${
                      state.recentSearches.length
                        ? `<button type="button" class="text-sm inline-link" data-action="clear-recent">Clear</button>`
                        : ''
                    }
                  </div>
                  <div class="chip-row" style="flex-wrap:wrap;">
                    ${
                      state.recentSearches.length
                        ? state.recentSearches
                            .map((term) => `<button type="button" class="chip" data-action="use-search" data-value="${esc(term)}">${esc(term)}</button>`)
                            .join('')
                        : `<span class="text-sm text-muted">No recent searches yet.</span>`
                    }
                  </div>
                </div>
                <div class="section-heading"><h2>Popular dishes</h2></div>
                <div class="stack">
                  ${window.ZavoData.dishes.filter((d) => d.popular).slice(0, 4).map((d) => renderDishCard(d, { showRestaurant: true })).join('')}
                </div>
              `
              : !hasResults
              ? `
                <div class="empty-state">
                  <div class="empty-icon">${I.search(28)}</div>
                  <h2>No results for "${esc(query)}"</h2>
                  <p>Try searching for Pizza, Burger, Biryani, Paneer, Dosa, or Noodles.</p>
                  <button type="button" class="btn btn-secondary btn-sm" data-action="clear-search">Clear search</button>
                </div>
              `
              : `
                ${
                  matchingRests.length
                    ? `<div class="section-heading"><h2>Restaurants (${matchingRests.length})</h2></div>
                       <div class="stack">${matchingRests.map((r) => renderRestaurantFullCard(r, state.favorites.restaurants)).join('')}</div>`
                    : ''
                }
                ${
                  matchingDishes.length
                    ? `<div class="section-heading"><h2>Dishes (${matchingDishes.length})</h2></div>
                       <div class="stack">${matchingDishes.map((d) => renderDishCard(d, { showRestaurant: true })).join('')}</div>`
                    : ''
                }
              `
          }
        </section>
      `;
    },

    categories() {
      return `
        <section class="screen has-bottom-nav">
          ${backHeader({ backHref: '#/home', tag: 'DISCOVERY / CATEGORIES', title: 'All categories', subtitle: 'Pick a craving to filter demo kitchens.' })}
          <div class="category-grid-2">
            ${window.ZavoData.categories
              .map((cat) => {
                const count = window.ZavoData.restaurants.filter((r) => r.categories.includes(cat.id)).length;
                return `
                  <button type="button" class="category-card-lg" data-action="pick-category" data-id="${esc(cat.id)}">
                    <img src="${esc(cat.image)}" alt="${esc(cat.label)}" loading="lazy" />
                    <div class="body">
                      <strong style="font-size:14px;">${esc(cat.label)}</strong>
                      <span class="badge-olive">${count}</span>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </section>
      `;
    },

    restaurants(ctx) {
      const state = window.ZavoStore.getState();
      const f = state.filters;

      let list = [...window.ZavoData.restaurants];
      if (f.category && f.category !== 'all') {
        list = list.filter((r) => r.categories.includes(f.category));
      }
      if (f.vegOnly) list = list.filter((r) => r.pureVeg);
      if (f.fastOnly) list = list.filter((r) => r.etaMax <= 30);
      if (f.topRated) list = list.filter((r) => r.rating >= 4.6);

      if (f.sort === 'rating') list.sort((a, b) => b.rating - a.rating);
      if (f.sort === 'time') list.sort((a, b) => a.etaMin - b.etaMin);
      if (f.sort === 'fee') list.sort((a, b) => a.deliveryFee - b.deliveryFee);

      const skeletonHtml = `
        <div class="stack">
          <div class="skeleton" style="height:220px;"></div>
          <div class="skeleton" style="height:220px;"></div>
        </div>
      `;

      return `
        <section class="screen has-bottom-nav">
          ${backHeader({
            backHref: '#/home',
            tag: 'DISCOVERY / EXPLORE',
            title: 'Restaurants',
            subtitle: `${list.length} demo kitchens available`,
            rightHtml: `<button type="button" class="icon-btn soft" data-action="preview-skeleton" title="Preview loading skeleton" aria-label="Preview loading skeleton">${I.sliders(18)}</button>`
          })}

          <div class="chip-row">
            <button type="button" class="chip ${f.category === 'all' ? 'active' : ''}" data-action="set-cat" data-id="all">All</button>
            ${window.ZavoData.categories
              .map(
                (c) =>
                  `<button type="button" class="chip ${f.category === c.id ? 'active' : ''}" data-action="set-cat" data-id="${esc(c.id)}">${esc(c.label)}</button>`
              )
              .join('')}
          </div>

          <div class="chip-row">
            <button type="button" class="chip ${f.vegOnly ? 'active' : ''}" data-action="toggle-filter" data-key="vegOnly">Pure Veg</button>
            <button type="button" class="chip ${f.fastOnly ? 'active' : ''}" data-action="toggle-filter" data-key="fastOnly">Under 30 min</button>
            <button type="button" class="chip ${f.topRated ? 'active' : ''}" data-action="toggle-filter" data-key="topRated">Rating 4.6+</button>
          </div>

          <div class="row-between">
            <label for="sortSelect" class="text-sm text-muted">Sort by</label>
            <select id="sortSelect" class="select" style="width:auto;padding:8px 12px;font-size:12.5px;">
              <option value="recommended" ${f.sort === 'recommended' ? 'selected' : ''}>Recommended</option>
              <option value="rating" ${f.sort === 'rating' ? 'selected' : ''}>Highest rated</option>
              <option value="time" ${f.sort === 'time' ? 'selected' : ''}>Fastest delivery</option>
              <option value="fee" ${f.sort === 'fee' ? 'selected' : ''}>Lowest fee</option>
            </select>
          </div>

          ${
            ctx.showSkeleton
              ? skeletonHtml
              : list.length === 0
              ? `
                <div class="empty-state">
                  <div class="empty-icon">${I.sliders(26)}</div>
                  <h2>No matching kitchens</h2>
                  <p>Try clearing one of your active filters to see more demo listings.</p>
                  <button type="button" class="btn btn-primary btn-sm" data-action="reset-filters">Reset filters</button>
                </div>
              `
              : `<div class="stack">${list.map((r) => renderRestaurantFullCard(r, state.favorites.restaurants)).join('')}</div>`
          }
        </section>
      `;
    },

    restaurantDetails(ctx) {
      const rest = window.ZavoData.getRestaurantById(ctx.id);
      if (!rest) {
        return `<section class="screen">${backHeader({ backHref: '#/restaurants', title: 'Not found' })}<p class="text-muted">Restaurant not found.</p></section>`;
      }
      const state = window.ZavoStore.getState();
      const isFav = state.favorites.restaurants.includes(rest.id);
      const menu = window.ZavoData.getDishesByRestaurant(rest.id);

      return `
        <section class="screen has-bottom-nav">
          <div class="header-top-row">
            <a href="#/restaurants" class="icon-btn" aria-label="Back to restaurants">${I.back(20)}</a>
            <button type="button" class="icon-btn ${isFav ? 'is-active' : ''}" data-action="toggle-fav-rest" data-id="${esc(rest.id)}" aria-label="${isFav ? 'Remove from favorites' : 'Save restaurant'}">
              ${I.heart(20, isFav)}
            </button>
          </div>

          <div class="rest-hero">
            <img src="${esc(rest.image)}" alt="${esc(rest.name)}" />
          </div>

          <div class="stack-sm">
            <span class="journey-tag" style="color:var(--accent);">${esc(rest.area)}</span>
            <h1 class="page-title">${esc(rest.name)}</h1>
            <p class="page-subtitle">${esc(rest.description)}</p>
          </div>

          <div class="meta-chips">
            <span class="badge-lime">★ ${rest.rating.toFixed(1)} demo</span>
            <span class="badge-dark">${rest.etaMin}–${rest.etaMax} min</span>
            <span class="badge-dark">${inr(rest.deliveryFee)} delivery</span>
            ${rest.pureVeg ? '<span class="badge-olive">Pure Veg</span>' : ''}
          </div>

          <div class="section-heading">
            <h2>${esc(rest.sectionTitle || 'Menu')}</h2>
          </div>

          <div class="stack">
            ${menu.map((d) => renderDishCard(d)).join('')}
          </div>

          <a href="#/cart" class="row-card">
            <div class="row-copy">
              <span class="row-title">See your cart</span>
              <span class="row-sub">Review items, coupons and delivery fees</span>
            </div>
            ${I.bag(18)}
          </a>
        </section>
      `;
    },

    foodDetails(ctx) {
      const dish = window.ZavoData.getDishById(ctx.id);
      if (!dish) {
        return `<section class="screen">${backHeader({ backHref: '#/home', title: 'Dish not found' })}</section>`;
      }
      const rest = window.ZavoData.getRestaurantById(dish.restaurantId);
      const state = window.ZavoStore.getState();
      const isFav = state.favorites.dishes.includes(dish.id);
      const draft = ctx.foodDraft || { spice: 'Medium', addons: [], qty: 1 };
      const addonsTotal = draft.addons.reduce((sum, id) => {
        const a = (dish.addons || []).find((x) => x.id === id);
        return sum + (a ? a.price : 0);
      }, 0);
      const lineTotal = (dish.price + addonsTotal) * draft.qty;

      return `
        <section class="screen has-sticky-footer">
          <div class="header-top-row">
            <a href="#/restaurant/${esc(dish.restaurantId)}" class="icon-btn" aria-label="Back to restaurant">${I.back(20)}</a>
            <button type="button" class="icon-btn ${isFav ? 'is-active' : ''}" data-action="toggle-fav-dish" data-id="${esc(dish.id)}" aria-label="${isFav ? 'Remove dish from favorites' : 'Save dish'}">
              ${I.heart(20, isFav)}
            </button>
          </div>

          <div class="food-hero">
            <img src="${esc(dish.image)}" alt="${esc(dish.name)}" />
          </div>

          <div class="stack-sm">
            <div class="meta-chips" style="align-items:center;">
              <span class="diet-dot ${dish.veg ? '' : 'nonveg'}"></span>
              <span class="journey-tag" style="color:var(--accent);">${dish.veg ? 'VEGETARIAN' : 'NON-VEG'} · ${esc(dish.serves)}</span>
            </div>
            <h1 class="page-title" style="font-size:28px;">${esc(dish.name)}</h1>
            <p class="page-subtitle">${esc(dish.description)}</p>
            ${rest ? `<a href="#/restaurant/${esc(rest.id)}" class="text-sm inline-link">From ${esc(rest.name)} →</a>` : ''}
          </div>

          <div class="stack-sm">
            <span class="journey-tag">Spice preference</span>
            <div class="chip-row">
              ${window.ZavoData.spiceLevels
                .map(
                  (lvl) =>
                    `<button type="button" class="chip ${draft.spice === lvl ? 'active' : ''}" data-action="draft-spice" data-value="${esc(lvl)}">${esc(lvl)}</button>`
                )
                .join('')}
            </div>
          </div>

          ${
            dish.addons?.length
              ? `
                <div class="stack-sm">
                  <span class="journey-tag">Optional add-ons</span>
                  ${dish.addons
                    .map((addon) => {
                      const checked = draft.addons.includes(addon.id);
                      return `
                        <label class="option-row ${checked ? 'selected' : ''}">
                          <span style="display:flex;align-items:center;gap:10px;">
                            <input type="checkbox" data-action="draft-addon" data-id="${esc(addon.id)}" ${checked ? 'checked' : ''} />
                            <span style="font-size:13.5px;font-weight:600;">${esc(addon.label)}</span>
                          </span>
                          <span style="font-size:13px;font-weight:700;color:var(--accent);">+${inr(addon.price)}</span>
                        </label>
                      `;
                    })
                    .join('')}
                </div>
              `
              : ''
          }

          <div class="sticky-footer">
            <div class="row-between">
              <div class="qty-stepper">
                <button type="button" class="qty-btn" data-action="draft-qty" data-delta="-1" aria-label="Decrease quantity">${I.minus(15)}</button>
                <span class="qty-val">${draft.qty}</span>
                <button type="button" class="qty-btn plus" data-action="draft-qty" data-delta="1" aria-label="Increase quantity">${I.plus(15)}</button>
              </div>
              <button type="button" class="btn btn-primary" style="flex:1;margin-left:12px;" data-action="add-draft-to-cart" data-id="${esc(dish.id)}">
                Add · ${inr(lineTotal)}
              </button>
            </div>
          </div>
        </section>
      `;
    },

    favorites() {
      const state = window.ZavoStore.getState();
      const favRests = state.favorites.restaurants
        .map((id) => window.ZavoData.getRestaurantById(id))
        .filter(Boolean);
      const favDishes = state.favorites.dishes
        .map((id) => window.ZavoData.getDishById(id))
        .filter(Boolean);

      const empty = favRests.length === 0 && favDishes.length === 0;

      return `
        <section class="screen has-bottom-nav">
          ${backHeader({ backHref: '#/home', tag: 'SHORTLIST', title: 'Saved', subtitle: 'Your favourite kitchens and dishes.' })}
          ${
            empty
              ? `
                <div class="empty-state">
                  <div class="empty-icon">${I.heart(28)}</div>
                  <h2>Nothing saved yet</h2>
                  <p>Tap the heart icon on any restaurant or dish to keep it handy for next time.</p>
                  <a href="#/restaurants" class="btn btn-primary btn-sm">Explore kitchens</a>
                </div>
              `
              : `
                ${
                  favRests.length
                    ? `<div class="section-heading"><h2>Kitchens (${favRests.length})</h2></div>
                       <div class="stack">${favRests.map((r) => renderRestaurantFullCard(r, state.favorites.restaurants)).join('')}</div>`
                    : ''
                }
                ${
                  favDishes.length
                    ? `<div class="section-heading"><h2>Dishes (${favDishes.length})</h2></div>
                       <div class="stack">${favDishes.map((d) => renderDishCard(d, { showRestaurant: true })).join('')}</div>`
                    : ''
                }
              `
          }
        </section>
      `;
    },

    cart() {
      const state = window.ZavoStore.getState();
      const totals = window.ZavoStore.getTotals();

      if (state.cart.length === 0 || !totals.itemCount) {
        return `
          <section class="screen has-bottom-nav">
            ${backHeader({ backHref: '#/home', tag: 'BAG / EMPTY', title: 'Your cart' })}
            <div class="empty-state">
              <div class="empty-icon">${I.bag(28)}</div>
              <h2>Your cart is empty</h2>
              <p>Add a delicious bowl, pizza, or burger to get started.</p>
              <a href="#/restaurants" class="btn btn-primary btn-sm">Browse restaurants</a>
            </div>
          </section>
        `;
      }

      return `
        <section class="screen has-sticky-footer">
          ${backHeader({ backHref: '#/home', tag: `BAG / 0${Math.min(totals.itemCount, 9)}`, title: 'Your cart' })}

          ${
            totals.restaurant
              ? `
                <div class="card-box highlight">
                  <div class="row-between">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <span class="row-tile olive">${I.bag(20)}</span>
                      <div class="row-copy">
                        <span class="row-title">${esc(totals.restaurant.name)}</span>
                        <span class="row-sub">${esc(totals.restaurant.area.split(',')[0])}</span>
                      </div>
                    </div>
                    <span class="badge-olive">${totals.restaurant.etaMin}–${totals.restaurant.etaMax} min</span>
                  </div>
                </div>
              `
              : ''
          }

          <div class="stack">
            ${state.cart
              .map((item) => {
                const dish = window.ZavoData.getDishById(item.dishId);
                if (!dish) return '';
                const addonObjs = (item.addons || [])
                  .map((id) => (dish.addons || []).find((a) => a.id === id))
                  .filter(Boolean);
                const unitPrice = dish.price + addonObjs.reduce((s, a) => s + a.price, 0);
                return `
                  <div class="card-box">
                    <div style="display:flex;align-items:center;gap:12px;">
                      <img class="dish-thumb" src="${esc(dish.image)}" alt="${esc(dish.name)}" />
                      <div class="dish-info">
                        <span class="dish-name">${esc(dish.name)}</span>
                        <span class="dish-desc">${dish.veg ? 'Vegetarian' : 'Non-veg'} · Spice: ${esc(item.spice || 'Medium')}${addonObjs.length ? ` · +${esc(addonObjs.map((a) => a.label).join(', '))}` : ''}</span>
                        <strong style="font-size:14px;">${inr(unitPrice * item.qty)}</strong>
                      </div>
                    </div>
                    <div class="row-between">
                      <a href="#/food/${esc(dish.id)}" class="text-sm inline-link">View dish ${I.chevronRight(14)}</a>
                      <div class="qty-stepper">
                        <button type="button" class="qty-btn" data-action="cart-qty" data-key="${esc(item.cartKey)}" data-delta="-1" aria-label="Decrease quantity">${I.minus(14)}</button>
                        <span class="qty-val">${item.qty}</span>
                        <button type="button" class="qty-btn plus" data-action="cart-qty" data-key="${esc(item.cartKey)}" data-delta="1" aria-label="Increase quantity">${I.plus(14)}</button>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>

          <div class="row-card">
            <a href="#/coupons" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;">
              <div class="row-tile">${I.ticket(20)}</div>
              <div class="row-copy">
                <span class="row-title">${totals.activeCouponObj ? `${esc(totals.activeCouponObj.code)} applied` : 'Apply a coupon'}</span>
                <span class="row-sub">${
                  totals.activeCouponObj
                    ? `You save ${inr(totals.discount + totals.deliveryDiscount)} (demo offer)`
                    : 'Save ₹50 with ZAVO50'
                }</span>
              </div>
              ${totals.activeCouponObj ? '' : I.chevronRight(18)}
            </a>
            ${
              totals.activeCouponObj
                ? `<button type="button" class="text-sm inline-link" data-action="remove-coupon">Remove</button>`
                : ''
            }
          </div>

          <div class="card-box">
            <div class="price-row"><span>Item subtotal</span><strong>${inr(totals.subtotal)}</strong></div>
            ${totals.discount > 0 ? `<div class="price-row discount"><span>Coupon (${esc(totals.activeCouponObj.code)})</span><strong>−${inr(totals.discount)}</strong></div>` : ''}
            <div class="price-row"><span>Delivery fee</span><strong>${totals.deliveryFee === 0 ? 'FREE' : inr(totals.deliveryFee)}</strong></div>
            <div class="price-row"><span>Taxes (5% GST est.)</span><strong>${inr(totals.taxes)}</strong></div>
            <div class="divider"></div>
            <div class="price-row total"><span>Total</span><strong>${inr(totals.total)}</strong></div>
          </div>

          <div class="sticky-footer">
            <span class="sticky-footer-note">Demo cart: all charges shown upfront.</span>
            <a href="#/checkout" class="btn btn-primary space-between">
              <span>Continue to checkout · ${inr(totals.total)}</span>
              ${I.arrowRight(18)}
            </a>
          </div>
        </section>
      `;
    },

    coupons() {
      const state = window.ZavoStore.getState();
      const totals = window.ZavoStore.getTotals();

      return `
        <section class="screen has-sticky-footer">
          ${backHeader({ backHref: '#/cart', tag: 'BAG / OFFERS', title: 'Coupons', subtitle: 'Find a demo deal that works for your order.' })}

          <form id="couponForm" class="card-box">
            <label for="couponCodeInput" style="font-size:12px;font-weight:600;color:var(--text-muted);">Coupon code</label>
            <div style="display:flex;gap:10px;align-items:center;">
              <input id="couponCodeInput" class="input" type="text" placeholder="Enter ZAVO50" value="${esc(state.appliedCoupon || '')}" style="text-transform:uppercase;font-weight:700;" />
              <button type="submit" class="btn btn-primary btn-sm">Apply</button>
            </div>
            <span class="field-error" id="couponError"></span>
          </form>

          <div class="section-heading"><h2>Available offers</h2></div>
          <div class="stack">
            ${window.ZavoData.coupons
              .map((c) => {
                const eligible = totals.subtotal >= c.minSubtotal;
                const applied = state.appliedCoupon === c.code;
                return `
                  <button type="button" class="card-box ${eligible ? 'highlight' : ''}" data-action="apply-coupon" data-code="${esc(c.code)}" style="text-align:left;">
                    <div style="display:flex;align-items:center;gap:12px;">
                      <span class="row-tile olive">${I.ticket(22)}</span>
                      <div class="row-copy">
                        <strong style="font-size:16px;">${esc(c.title)}</strong>
                        <span class="row-sub">${esc(c.subtitle)}</span>
                      </div>
                      <span class="${eligible ? 'badge-olive' : 'badge-dark'}">${applied ? 'Applied' : eligible ? 'Eligible' : 'Locked'}</span>
                    </div>
                    <div class="divider"></div>
                    <div class="row-between" style="font-size:13px;font-weight:700;color:${eligible ? 'var(--accent)' : 'var(--text-muted)'};">
                      <span>${esc(c.code)}</span>
                      <span>${applied ? 'Active' : eligible ? 'Use this offer' : `Add ${inr(c.minSubtotal - totals.subtotal)} more`}</span>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="demo-banner">
            ${I.info(16)}
            <span>Demo offers apply to item subtotal before delivery fees and taxes.</span>
          </div>

          <div class="sticky-footer">
            <a href="#/cart" class="btn btn-primary space-between"><span>Back to cart</span>${I.arrowRight(18)}</a>
          </div>
        </section>
      `;
    },

    addresses() {
      const state = window.ZavoStore.getState();
      return `
        <section class="screen has-sticky-footer">
          ${backHeader({ backHref: '#/home', tag: 'DELIVERY / ADDRESSES', title: 'Delivery address', subtitle: 'Choose where your order goes.' })}
          <div class="stack">
            ${state.addresses
              .map((a) => {
                const active = a.id === state.activeAddressId;
                return `
                  <div class="card-box ${active ? 'highlight' : ''}" style="${active ? 'border-color:var(--accent);' : ''}">
                    <button type="button" style="display:flex;align-items:flex-start;gap:12px;text-align:left;width:100%;" data-action="select-address" data-id="${esc(a.id)}">
                      <span class="row-tile olive">${I.pin(19)}</span>
                      <div class="row-copy">
                        <div class="row-between">
                          <span class="row-title">${esc(a.label)}</span>
                          ${active ? '<span class="badge-lime">Selected</span>' : ''}
                        </div>
                        <span class="row-sub">${esc(a.recipient)}</span>
                        <span class="row-sub">${esc(a.street)}, ${esc(a.area)}, ${esc(a.city)} - ${esc(a.pincode)}</span>
                      </div>
                    </button>
                    <div class="row-between" style="padding-top:4px;">
                      <a href="#/address/${esc(a.id)}" class="text-sm inline-link">Edit</a>
                      ${
                        state.addresses.length > 1
                          ? `<button type="button" class="text-sm" style="color:var(--danger);font-weight:600;" data-action="delete-address" data-id="${esc(a.id)}">Delete</button>`
                          : ''
                      }
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
          <div class="sticky-footer">
            <a href="#/address/new" class="btn btn-primary">${I.plus(18)} Add new address</a>
          </div>
        </section>
      `;
    },

    addressForm(ctx) {
      const state = window.ZavoStore.getState();
      const existing = ctx.id && ctx.id !== 'new' ? state.addresses.find((a) => a.id === ctx.id) : null;
      return `
        <section class="screen">
          ${backHeader({
            backHref: '#/addresses',
            tag: existing ? 'EDIT ADDRESS' : 'NEW ADDRESS',
            title: existing ? 'Edit address' : 'Add address',
            subtitle: 'Stored locally in your browser.'
          })}
          <form id="addressForm" class="stack" data-edit-id="${esc(existing ? existing.id : '')}" novalidate>
            <div class="field">
              <label for="addrLabel">Label</label>
              <select id="addrLabel" name="label" class="select">
                ${['Home', 'Work', 'Other']
                  .map((lbl) => `<option value="${lbl}" ${existing?.label === lbl ? 'selected' : ''}>${lbl}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="field">
              <label for="addrRecipient">Recipient name</label>
              <input id="addrRecipient" name="recipient" class="input" type="text" value="${esc(existing?.recipient || state.user.name)}" required />
              <span class="field-error" data-err="recipient"></span>
            </div>
            <div class="field">
              <label for="addrStreet">House / Street / Flat</label>
              <input id="addrStreet" name="street" class="input" type="text" value="${esc(existing?.street || '')}" placeholder="12th Main Road, Flat 4B" required />
              <span class="field-error" data-err="street"></span>
            </div>
            <div class="field">
              <label for="addrArea">Area / Locality</label>
              <input id="addrArea" name="area" class="input" type="text" value="${esc(existing?.area || '')}" placeholder="Indiranagar" required />
              <span class="field-error" data-err="area"></span>
            </div>
            <div class="field">
              <label for="addrCity">City</label>
              <input id="addrCity" name="city" class="input" type="text" value="${esc(existing?.city || 'Bengaluru')}" required />
              <span class="field-error" data-err="city"></span>
            </div>
            <div class="field">
              <label for="addrPin">6-digit Pincode</label>
              <input id="addrPin" name="pincode" class="input" type="text" inputmode="numeric" maxlength="6" value="${esc(existing?.pincode || '')}" placeholder="560038" required />
              <span class="field-error" data-err="pincode"></span>
            </div>
            <button type="submit" class="btn btn-primary">${existing ? 'Save changes' : 'Save address'}</button>
          </form>
        </section>
      `;
    },

    checkout() {
      const state = window.ZavoStore.getState();
      const totals = window.ZavoStore.getTotals();
      const addr = window.ZavoStore.getActiveAddress();

      if (!totals.itemCount) {
        return `<section class="screen">${backHeader({ backHref: '#/cart', title: 'Checkout' })}<div class="empty-state"><div class="empty-icon">${I.bag(28)}</div><h2>Cart is empty</h2><p>Add food before proceeding to checkout.</p><a href="#/restaurants" class="btn btn-primary btn-sm">Explore food</a></div></section>`;
      }

      const payLabels = {
        upi: `UPI (Demo) · ${state.payment.upiId || 'Not set'}`,
        card: 'Card (Demo preference — no real card stored)',
        cod: 'Cash on Delivery'
      };

      return `
        <section class="screen has-sticky-footer">
          ${backHeader({ backHref: '#/cart', tag: 'BAG / CHECKOUT', title: 'Checkout', subtitle: 'Review everything before placing your demo order.' })}

          <div class="demo-banner">
            ${I.shield(16)}
            <span><strong>DEMO CHECKOUT:</strong> No real money is charged and no external payment gateway is called.</span>
          </div>

          <a href="#/addresses" class="row-card">
            <div class="row-tile olive">${I.pin(20)}</div>
            <div class="row-copy">
              <span class="row-title">${addr ? `${esc(addr.label)} · ${esc(addr.area)}` : 'Select delivery address'}</span>
              <span class="row-sub">${addr ? `${esc(addr.street)}, ${esc(addr.city)} ${esc(addr.pincode)}` : 'Required to place order'}</span>
            </div>
            ${I.chevronRight(18)}
          </a>

          <a href="#/payments" class="row-card">
            <div class="row-tile">${I.wallet(20)}</div>
            <div class="row-copy">
              <span class="row-title">Payment method</span>
              <span class="row-sub">${esc(payLabels[state.payment.method] || payLabels.cod)}</span>
            </div>
            ${I.chevronRight(18)}
          </a>

          <a href="#/coupons" class="row-card">
            <div class="row-tile">${I.ticket(20)}</div>
            <div class="row-copy">
              <span class="row-title">${totals.activeCouponObj ? `Coupon ${esc(totals.activeCouponObj.code)}` : 'Add coupon'}</span>
              <span class="row-sub">${totals.activeCouponObj ? `Saving ${inr(totals.discount + totals.deliveryDiscount)}` : 'Try ZAVO50, FREEDEL, or WELCOME20'}</span>
            </div>
            ${I.chevronRight(18)}
          </a>

          <div class="field">
            <label for="orderNotes">Delivery instructions (optional)</label>
            <input id="orderNotes" class="input" type="text" placeholder="e.g., Leave at door, avoid ringing bell" maxlength="140" />
          </div>

          <div class="card-box">
            <div class="row-between">
              <strong style="font-size:14px;">Order summary (${totals.itemCount})</strong>
              <span class="badge-olive">${esc(totals.restaurant?.name || '')}</span>
            </div>
            <div class="divider"></div>
            <div class="price-row"><span>Item subtotal</span><strong>${inr(totals.subtotal)}</strong></div>
            ${totals.discount > 0 ? `<div class="price-row discount"><span>Discount</span><strong>−${inr(totals.discount)}</strong></div>` : ''}
            <div class="price-row"><span>Delivery fee</span><strong>${totals.deliveryFee === 0 ? 'FREE' : inr(totals.deliveryFee)}</strong></div>
            <div class="price-row"><span>Taxes (5% GST est.)</span><strong>${inr(totals.taxes)}</strong></div>
            <div class="divider"></div>
            <div class="price-row total"><span>To pay</span><strong>${inr(totals.total)}</strong></div>
          </div>

          <div class="sticky-footer">
            <button type="button" class="btn btn-primary space-between" data-action="place-order" ${!addr ? 'disabled' : ''}>
              <span>Place demo order · ${inr(totals.total)}</span>
              ${I.arrowRight(18)}
            </button>
          </div>
        </section>
      `;
    },

    payments() {
      const state = window.ZavoStore.getState();
      const m = state.payment.method;
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/checkout', tag: 'PAYMENT PREFERENCES', title: 'Payment method', subtitle: 'Choose a preferred demo payment option.' })}
          <div class="demo-banner">${I.shield(16)}<span><strong>Security note:</strong> Never enter real card numbers or CVVs here. This frontend demo stores preference labels only.</span></div>

          <div class="stack">
            <label class="option-row ${m === 'upi' ? 'selected' : ''}">
              <span style="display:flex;align-items:center;gap:10px;">
                <input type="radio" name="payMethod" value="upi" data-action="select-payment" ${m === 'upi' ? 'checked' : ''} />
                <span><strong>UPI (Demo)</strong><br /><span class="text-sm text-muted">Fastest simulated checkout</span></span>
              </span>
              <span class="badge-olive">Preferred</span>
            </label>
            <label class="option-row ${m === 'card' ? 'selected' : ''}">
              <span style="display:flex;align-items:center;gap:10px;">
                <input type="radio" name="payMethod" value="card" data-action="select-payment" ${m === 'card' ? 'checked' : ''} />
                <span><strong>Card (Demo label only)</strong><br /><span class="text-sm text-muted">No card data collected</span></span>
              </span>
            </label>
            <label class="option-row ${m === 'cod' ? 'selected' : ''}">
              <span style="display:flex;align-items:center;gap:10px;">
                <input type="radio" name="payMethod" value="cod" data-action="select-payment" ${m === 'cod' ? 'checked' : ''} />
                <span><strong>Cash on Delivery</strong><br /><span class="text-sm text-muted">Pay when food arrives</span></span>
              </span>
            </label>
          </div>

          <form id="upiForm" class="card-box ${m === 'upi' ? '' : 'hidden'}">
            <div class="field">
              <label for="upiInput">Demo UPI ID</label>
              <input id="upiInput" class="input" type="text" value="${esc(state.payment.upiId)}" placeholder="name@upi" />
              <span class="field-error" id="upiError"></span>
            </div>
            <button type="submit" class="btn btn-primary">Save UPI ID</button>
          </form>

          <a href="#/checkout" class="btn btn-secondary">Back to checkout</a>
        </section>
      `;
    },

    orderSuccess(ctx) {
      const order = window.ZavoStore.getState().orders.find((o) => o.id === ctx.id);
      if (!order) {
        return `<section class="screen">${backHeader({ backHref: '#/orders', title: 'Order not found' })}</section>`;
      }
      return `
        <section class="screen" style="justify-content:center;">
          <div class="empty-state">
            <div class="empty-icon" style="background:var(--accent);color:var(--accent-ink);border-color:var(--accent);">
              ${I.check(34)}
            </div>
            <span class="badge-olive">DEMO ORDER CONFIRMED</span>
            <h1 class="page-title" style="font-size:28px;">Order placed!</h1>
            <p>Your demo order <strong>#${esc(order.id)}</strong> from ${esc(order.restaurantName)} (${inr(order.total)}) has been saved locally.</p>
            <div class="stack" style="width:100%;max-width:300px;margin-top:8px;">
              <a href="#/tracking/${esc(order.id)}" class="btn btn-primary">Track order ${I.arrowRight(18)}</a>
              <a href="#/home" class="btn btn-secondary">Back to Home</a>
            </div>
          </div>
        </section>
      `;
    },

    tracking(ctx) {
      const order = window.ZavoStore.getState().orders.find((o) => o.id === ctx.id);
      if (!order) {
        return `<section class="screen">${backHeader({ backHref: '#/orders', title: 'Order not found' })}</section>`;
      }
      const canAdvance = !order.cancelled && order.statusIndex < STATUS_STEPS.length - 1;
      const canCancel = !order.cancelled && order.statusIndex <= 1;

      return `
        <section class="screen has-sticky-footer">
          ${backHeader({ backHref: '#/orders', tag: `ORDERS / #${order.id}`, title: 'Track order' })}

          <div class="card-box highlight">
            <div class="row-between">
              <div style="display:flex;align-items:center;gap:12px;">
                <span class="row-tile olive">${I.clock(22)}</span>
                <div class="row-copy">
                  <span class="journey-tag">${order.cancelled ? 'STATUS' : 'ESTIMATED ARRIVAL'}</span>
                  <strong style="font-size:21px;">${order.cancelled ? 'Cancelled' : esc(order.etaLabel)}</strong>
                </div>
              </div>
              <span class="badge-olive">Demo</span>
            </div>
          </div>

          <div class="demo-map-box">
            <img src="assets/images/demo-map.svg" alt="Illustrative demo delivery route map" />
            <span class="badge-cream map-badge-tl">DEMO MAP</span>
            <span class="map-badge-br">${esc((order.addressLabel || 'Bengaluru').split(',')[0])}</span>
          </div>

          <div class="card-box">
            <div class="milestone-list">
              ${STATUS_STEPS.map((step, i) => {
                const stateCls = order.cancelled
                  ? i === 0
                    ? 'done'
                    : ''
                  : i < order.statusIndex
                  ? 'done'
                  : i === order.statusIndex
                  ? 'current'
                  : '';
                return `
                  <div class="milestone ${stateCls}">
                    <span class="milestone-icon">
                      ${i < order.statusIndex ? I.check(18) : i === 2 ? I.truck(18) : I.clock(18)}
                    </span>
                    <div class="row-copy">
                      <span class="row-title">${esc(step.label)}</span>
                      <span class="row-sub">${esc(step.sub)}</span>
                    </div>
                    ${i === order.statusIndex && !order.cancelled ? '<span class="badge-olive">Active</span>' : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="stack-sm">
            ${
              window.ZavoApi?.isLive()
                ? `<button type="button" class="btn btn-secondary" data-action="refresh-order" data-id="${esc(order.id)}">Refresh live status</button>
                   <span class="text-sm text-muted text-center">Kitchen updates order milestones in real time via the RBAC-protected <a href="#/kitchen" class="inline-link">Kitchen Dashboard</a>.</span>`
                : canAdvance
                ? `<button type="button" class="btn btn-primary" data-action="advance-order" data-id="${esc(order.id)}">Advance Demo Status (Simulated)</button>`
                : ''
            }
            ${
              canCancel
                ? `<button type="button" class="btn btn-danger" data-action="cancel-order" data-id="${esc(order.id)}">Cancel order</button>`
                : ''
            }
          </div>

          <div class="sticky-footer">
            <a href="#/order/${esc(order.id)}" class="btn btn-secondary">View receipt & items</a>
          </div>
        </section>
      `;
    },

    orders() {
      const state = window.ZavoStore.getState();
      return `
        <section class="screen has-bottom-nav">
          ${backHeader({ backHref: '#/home', tag: 'ORDERS / HISTORY', title: 'Your orders', subtitle: `${state.orders.length} order(s) stored locally.` })}
          ${
            state.orders.length === 0
              ? `
                <div class="empty-state">
                  <div class="empty-icon">${I.receipt(28)}</div>
                  <h2>No orders yet</h2>
                  <p>Place your first demo order and track every step here.</p>
                  <a href="#/restaurants" class="btn btn-primary btn-sm">Order now</a>
                </div>
              `
              : `<div class="stack">
                  ${state.orders
                    .map((o) => {
                      const statusLabel = o.cancelled
                        ? 'Cancelled'
                        : STATUS_STEPS[o.statusIndex]?.label || 'Received';
                      return `
                        <div class="card-box">
                          <div class="row-between">
                            <div>
                              <strong style="font-size:15px;">${esc(o.restaurantName)}</strong>
                              <div class="text-sm text-muted">#${esc(o.id)} · ${esc(o.placedAt)}</div>
                            </div>
                            <span class="${o.cancelled ? 'badge-dark' : 'badge-olive'}">${esc(statusLabel)}</span>
                          </div>
                          <div class="divider"></div>
                          <div class="text-sm text-muted">
                            ${esc(o.items.map((it) => `${it.qty}× ${it.name}`).join(', '))}
                          </div>
                          <div class="row-between">
                            <strong>${inr(o.total)}</strong>
                            <div style="display:flex;gap:8px;">
                              <button type="button" class="btn btn-secondary btn-sm" data-action="reorder" data-id="${esc(o.id)}">Reorder</button>
                              <a href="#/tracking/${esc(o.id)}" class="btn btn-primary btn-sm">Track</a>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </section>
      `;
    },

    orderDetails(ctx) {
      const order = window.ZavoStore.getState().orders.find((o) => o.id === ctx.id);
      if (!order) {
        return `<section class="screen">${backHeader({ backHref: '#/orders', title: 'Order not found' })}</section>`;
      }
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/orders', tag: `#${order.id}`, title: 'Order details', subtitle: order.placedAt })}
          <div class="card-box highlight">
            <strong style="font-size:16px;">${esc(order.restaurantName)}</strong>
            <span class="row-sub">Delivered to: ${esc(order.addressLabel)}</span>
            <span class="row-sub">Payment: ${esc(order.paymentMethod)}</span>
          </div>
          <div class="card-box">
            <strong>Items</strong>
            ${order.items
              .map(
                (it) => `
                  <div class="price-row">
                    <span>${it.qty}× ${esc(it.name)} (${esc(it.spice || 'Medium')})</span>
                    <strong>${inr(it.unitPrice * it.qty)}</strong>
                  </div>
                `
              )
              .join('')}
            <div class="divider"></div>
            <div class="price-row"><span>Subtotal</span><strong>${inr(order.subtotal)}</strong></div>
            ${order.discount > 0 ? `<div class="price-row discount"><span>Coupon ${esc(order.couponCode || '')}</span><strong>−${inr(order.discount)}</strong></div>` : ''}
            <div class="price-row"><span>Delivery fee</span><strong>${order.deliveryFee === 0 ? 'FREE' : inr(order.deliveryFee)}</strong></div>
            <div class="price-row"><span>Taxes</span><strong>${inr(order.taxes)}</strong></div>
            <div class="divider"></div>
            <div class="price-row total"><span>Total</span><strong>${inr(order.total)}</strong></div>
          </div>
          <div class="stack-sm">
            <a href="#/tracking/${esc(order.id)}" class="btn btn-primary">Track order</a>
            <button type="button" class="btn btn-secondary" data-action="reorder" data-id="${esc(order.id)}">Reorder these items</button>
          </div>
        </section>
      `;
    },

    profile() {
      const state = window.ZavoStore.getState();
      const favCount = state.favorites.restaurants.length + state.favorites.dishes.length;
      const firstName = (state.user.name || 'Friend').split(' ')[0];

      return `
        <section class="screen has-bottom-nav">
          ${backHeader({ backHref: '#/home', tag: 'ACCOUNT', title: 'Profile' })}

          <div class="card-box highlight" style="flex-direction:row;align-items:center;gap:14px;">
            <span class="avatar-btn" style="width:58px;height:58px;font-size:22px;">
              ${state.user.avatar ? `<img src="${esc(state.user.avatar)}" alt="${esc(firstName)}" />` : esc(firstName.charAt(0).toUpperCase())}
            </span>
            <div class="row-copy">
              <strong style="font-size:18px;">${esc(state.user.name)}</strong>
              <span class="row-sub">${esc(state.user.email)}</span>
              <div style="margin-top:4px;">
                <span class="badge-olive">${state.user.loggedIn ? 'Demo Signed In' : 'Guest Mode'}</span>
              </div>
            </div>
            <a href="#/edit-profile" class="icon-btn" aria-label="Edit profile">${I.edit(18)}</a>
          </div>

          <div class="stats-grid">
            <a href="#/orders" class="stat-card"><strong>${state.orders.length}</strong><span>Orders</span></a>
            <a href="#/favorites" class="stat-card"><strong>${favCount}</strong><span>Saved</span></a>
            <a href="#/addresses" class="stat-card"><strong>${state.addresses.length}</strong><span>Addresses</span></a>
          </div>

          <div class="stack-sm">
            <a href="#/addresses" class="row-card"><span class="row-tile">${I.pin(19)}</span><span class="row-copy"><span class="row-title">Saved addresses</span><span class="row-sub">Manage Home, Work & delivery spots</span></span>${I.chevronRight(18)}</a>
            <a href="#/payments" class="row-card"><span class="row-tile">${I.wallet(19)}</span><span class="row-copy"><span class="row-title">Payment settings</span><span class="row-sub">UPI & COD preferences</span></span>${I.chevronRight(18)}</a>
            <a href="#/notifications" class="row-card"><span class="row-tile">${I.bell(19)}</span><span class="row-copy"><span class="row-title">Notifications</span><span class="row-sub">${window.ZavoStore.getUnreadCount()} unread alerts</span></span>${I.chevronRight(18)}</a>
            <a href="#/kitchen" class="row-card"><span class="row-tile olive">${I.truck(19)}</span><span class="row-copy"><span class="row-title">Kitchen Admin Dashboard</span><span class="row-sub">${state.user.role === 'kitchen' ? 'Manage live orders (authorized)' : 'RBAC protected — kitchen role required'}</span></span>${I.chevronRight(18)}</a>
            <a href="#/help" class="row-card"><span class="row-tile">${I.help(19)}</span><span class="row-copy"><span class="row-title">Help & support</span><span class="row-sub">FAQs and support inquiry form</span></span>${I.chevronRight(18)}</a>
            <a href="#/settings" class="row-card"><span class="row-tile">${I.settings(19)}</span><span class="row-copy"><span class="row-title">Settings</span><span class="row-sub">Alerts, defaults & reset demo data</span></span>${I.chevronRight(18)}</a>
            ${
              state.user.loggedIn
                ? `<button type="button" class="row-card" data-action="logout"><span class="row-tile">${I.logout(19)}</span><span class="row-copy"><span class="row-title">Sign out</span><span class="row-sub">${window.ZavoApi?.isLive() ? 'Revokes session token in SQLite' : 'Ends local guest/demo session'}</span></span>${I.chevronRight(18)}</button>`
                : `<a href="#/login" class="row-card"><span class="row-tile">${I.logout(19)}</span><span class="row-copy"><span class="row-title">Sign in</span><span class="row-sub">${window.ZavoApi?.isLive() ? 'Connect to SQLite account' : 'Local browser session'}</span></span>${I.chevronRight(18)}</a>`
            }
          </div>
        </section>
      `;
    },

    editProfile() {
      const u = window.ZavoStore.getState().user;
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/profile', tag: 'ACCOUNT / EDIT', title: 'Edit profile' })}
          <form id="profileForm" class="stack" novalidate>
            <div class="field">
              <label for="prName">Full name</label>
              <input id="prName" name="name" class="input" type="text" value="${esc(u.name)}" required />
              <span class="field-error" data-err="name"></span>
            </div>
            <div class="field">
              <label for="prEmail">Email address</label>
              <input id="prEmail" name="email" class="input" type="email" value="${esc(u.email)}" required />
              <span class="field-error" data-err="email"></span>
            </div>
            <div class="field">
              <label for="prPhone">Phone number</label>
              <input id="prPhone" name="phone" class="input" type="tel" maxlength="10" value="${esc(u.phone)}" required />
              <span class="field-error" data-err="phone"></span>
            </div>
            <button type="submit" class="btn btn-primary">Save profile</button>
          </form>
        </section>
      `;
    },

    notifications() {
      const state = window.ZavoStore.getState();
      return `
        <section class="screen">
          ${backHeader({
            backHref: '#/home',
            tag: 'ALERTS',
            title: 'Notifications',
            rightHtml: state.notifications.length
              ? `<button type="button" class="text-sm inline-link" data-action="mark-all-read">Mark read</button>`
              : ''
          })}
          ${
            state.notifications.length === 0
              ? `<div class="empty-state"><div class="empty-icon">${I.bell(26)}</div><h2>All caught up</h2><p>Order updates and offer notes will appear here.</p></div>`
              : `<div class="stack-sm">
                  ${state.notifications
                    .map(
                      (n) => `
                        <div class="card-box ${n.read ? '' : 'highlight'}">
                          <div class="row-between">
                            <strong style="font-size:13.5px;">${esc(n.title)}</strong>
                            <span class="text-sm text-muted">${esc(n.time)}</span>
                          </div>
                          <span class="row-sub">${esc(n.body)}</span>
                        </div>
                      `
                    )
                    .join('')}
                  <button type="button" class="btn btn-secondary mt-4" data-action="clear-notifications">Clear all</button>
                </div>`
          }
        </section>
      `;
    },

    help() {
      const state = window.ZavoStore.getState();
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/profile', tag: 'SUPPORT', title: 'Help & support', subtitle: 'Answers and local demo inquiry form.' })}
          <div class="stack-sm">
            ${window.ZavoData.faqs
              .map(
                (f) => `
                  <details class="faq-item">
                    <summary>${esc(f.q)} ${I.chevronDown(16)}</summary>
                    <p>${esc(f.a)}</p>
                  </details>
                `
              )
              .join('')}
          </div>

          <div class="section-heading"><h2>Send a message</h2></div>
          <form id="supportForm" class="card-box" novalidate>
            <div class="field">
              <label for="supTopic">Topic</label>
              <select id="supTopic" name="topic" class="select">
                <option value="Order issue">Order issue</option>
                <option value="Coupon question">Coupon question</option>
                <option value="Account & data">Account & data</option>
                <option value="General feedback">General feedback</option>
              </select>
            </div>
            <div class="field">
              <label for="supMsg">Message</label>
              <textarea id="supMsg" name="message" class="textarea" placeholder="Describe your question..." required></textarea>
              <span class="field-error" data-err="message"></span>
            </div>
            <button type="submit" class="btn btn-primary">Save support note (Demo)</button>
            <span class="text-sm text-muted">Note: No email server is attached; inquiries are saved locally in demo history (${state.supportTickets.length} saved).</span>
          </form>
        </section>
      `;
    },

    settings() {
      const s = window.ZavoStore.getState().settings;
      return `
        <section class="screen">
          ${backHeader({ backHref: '#/profile', tag: 'PREFERENCES', title: 'Settings' })}
          <div class="stack-sm">
            <div class="toggle-row">
              <div class="row-copy"><span class="row-title">Order status alerts</span><span class="row-sub">Create local notifications on order updates</span></div>
              <button type="button" class="switch" role="switch" aria-checked="${s.orderAlerts}" data-action="toggle-setting" data-key="orderAlerts" aria-label="Order status alerts"></button>
            </div>
            <div class="toggle-row">
              <div class="row-copy"><span class="row-title">Offer notifications</span><span class="row-sub">Highlight demo coupon codes</span></div>
              <button type="button" class="switch" role="switch" aria-checked="${s.offerAlerts}" data-action="toggle-setting" data-key="offerAlerts" aria-label="Offer notifications"></button>
            </div>
            <div class="toggle-row">
              <div class="row-copy"><span class="row-title">Pure Veg filter default</span><span class="row-sub">Show veg-only kitchens by default</span></div>
              <button type="button" class="switch" role="switch" aria-checked="${s.vegOnlyDefault}" data-action="toggle-setting" data-key="vegOnlyDefault" aria-label="Pure Veg filter default"></button>
            </div>
          </div>

          <div class="card-box">
            <strong>About this build</strong>
            <span class="row-sub">ZAVO food ordering web app built with HTML, CSS, JS, Node.js, and built-in SQLite.</span>
            <span class="row-sub">Mode: <strong>${window.ZavoApi?.isLive() ? 'LIVE API (SQLite persistent)' : 'STATIC DEMO (localStorage fallback)'}</strong></span>
          </div>

          <button type="button" class="btn btn-danger" data-action="confirm-reset">Reset local demo data</button>
        </section>
      `;
    },

    kitchen(ctx) {
      const live = Boolean(window.ZavoApi?.isLive());
      const user = window.ZavoStore.getState().user;
      if (!live) {
        return `
          <section class="screen">
            ${backHeader({ backHref: '#/profile', tag: 'KITCHEN ADMIN', title: 'Kitchen dashboard' })}
            <div class="empty-state">
              <div class="empty-icon">${I.shield(28)}</div>
              <h2>Live backend required</h2>
              <p>Run <code>npm start</code> with Node.js to enable the RBAC-protected Kitchen Dashboard backed by SQLite.</p>
              <a href="#/orders" class="btn btn-secondary btn-sm">View local orders</a>
            </div>
          </section>
        `;
      }
      if (!user.loggedIn || user.role !== 'kitchen') {
        return `
          <section class="screen">
            ${backHeader({ backHref: '#/profile', tag: 'RBAC / 403', title: 'Kitchen dashboard' })}
            <div class="empty-state">
              <div class="empty-icon">${I.shield(28)}</div>
              <h2>Kitchen role required</h2>
              <p>This panel is protected by server-side Role-Based Access Control (<code>role === 'kitchen'</code>). Sign in with the kitchen admin account created on server boot.</p>
              <a href="#/login" class="btn btn-primary btn-sm">Sign in as Kitchen Admin</a>
            </div>
          </section>
        `;
      }
      const data = ctx.kitchenData || { stats: { totalOrders: 0, activeOrders: 0, deliveredOrders: 0, revenue: 0 }, orders: [] };
      const st = data.stats;
      return `
        <section class="screen">
          ${backHeader({
            backHref: '#/profile',
            tag: 'RBAC / LIVE SQLITE',
            title: 'Kitchen dashboard',
            subtitle: 'Live order queue across all customers.',
            rightHtml: `<button type="button" class="icon-btn soft" data-action="refresh-kitchen" aria-label="Refresh orders">${I.clock(18)}</button>`
          })}
          <div class="stats-grid">
            <div class="stat-card"><strong>${st.activeOrders}</strong><span>Active</span></div>
            <div class="stat-card"><strong>${st.deliveredOrders}</strong><span>Delivered</span></div>
            <div class="stat-card"><strong>${inr(st.revenue)}</strong><span>Revenue</span></div>
          </div>
          ${
            data.orders.length === 0
              ? `<div class="empty-state"><div class="empty-icon">${I.receipt(26)}</div><h2>No customer orders yet</h2><p>Place an order as a customer and watch it appear here in real time from SQLite.</p></div>`
              : `<div class="stack">
                  ${data.orders
                    .map((o) => {
                      const canAdv = !o.cancelled && o.statusIndex < 3;
                      return `
                        <div class="card-box ${canAdv ? 'highlight' : ''}">
                          <div class="row-between">
                            <div>
                              <strong>#${esc(o.id)} · ${esc(o.restaurantName)}</strong>
                              <div class="text-sm text-muted">${esc(o.placedAt)} · ${inr(o.total)}</div>
                            </div>
                            <span class="${o.cancelled ? 'badge-dark' : 'badge-olive'}">${esc(o.statusLabel)}</span>
                          </div>
                          <div class="text-sm text-muted">${esc(o.items.map((it) => `${it.qty}× ${it.name}`).join(', '))}</div>
                          <div class="text-sm text-muted">To: ${esc(o.addressLabel)}</div>
                          ${
                            canAdv
                              ? `<button type="button" class="btn btn-primary btn-sm" data-action="kitchen-advance" data-id="${esc(o.id)}">Advance → ${esc(STATUS_STEPS[o.statusIndex + 1].label)}</button>`
                              : ''
                          }
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </section>
      `;
    }
  };

  window.ZavoViews = views;
})();
