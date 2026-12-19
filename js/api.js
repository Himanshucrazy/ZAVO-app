/* ZAVO HTTP API Client — auto-detects Live Node/SQLite backend vs static GitHub Pages mode */
(function () {
  let apiAvailable = false;

  async function request(path, { method = 'GET', body } = {}) {
    const opts = {
      method,
      credentials: 'same-origin',
      headers: {}
    };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(path, opts);
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : null;
    if (!res.ok) {
      const err = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function detectBackend() {
    if (window.location.protocol === 'file:') {
      apiAvailable = false;
      return { available: false };
    }
    try {
      const health = await request('/api/health');
      apiAvailable = health?.status === 'ok';
      return { available: apiAvailable, health };
    } catch (_err) {
      apiAvailable = false;
      return { available: false };
    }
  }

  window.ZavoApi = {
    isLive: () => apiAvailable,
    detectBackend,
    getCatalog: () => request('/api/catalog'),
    search: (q) => request(`/api/search?q=${encodeURIComponent(q)}`),
    register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
    login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    me: () => request('/api/auth/me'),
    updateProfile: (payload) => request('/api/profile', { method: 'PATCH', body: payload }),
    updatePreferences: (payload) => request('/api/preferences', { method: 'PATCH', body: payload }),
    quoteCart: (items, couponCode) => request('/api/cart/quote', { method: 'POST', body: { items, couponCode } }),
    getFavorites: () => request('/api/favorites'),
    toggleFavorite: (itemType, itemId) => request('/api/favorites/toggle', { method: 'POST', body: { itemType, itemId } }),
    getAddresses: () => request('/api/addresses'),
    createAddress: (payload) => request('/api/addresses', { method: 'POST', body: payload }),
    updateAddress: (id, payload) => request(`/api/addresses/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),
    deleteAddress: (id) => request(`/api/addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    getOrders: () => request('/api/orders'),
    getOrder: (id) => request(`/api/orders/${encodeURIComponent(id)}`),
    placeOrder: (payload) => request('/api/orders', { method: 'POST', body: payload }),
    cancelOrder: (id) => request(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' }),
    getNotifications: () => request('/api/notifications'),
    readAllNotifications: () => request('/api/notifications/read-all', { method: 'POST' }),
    clearNotifications: () => request('/api/notifications', { method: 'DELETE' }),
    createSupportTicket: (payload) => request('/api/support', { method: 'POST', body: payload }),
    getSupportTickets: () => request('/api/support'),
    getKitchenOrders: () => request('/api/kitchen/orders'),
    advanceKitchenOrder: (id, statusIndex) =>
      request(`/api/kitchen/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: statusIndex !== undefined ? { statusIndex } : { advance: true }
      })
  };
})();
