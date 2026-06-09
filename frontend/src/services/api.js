const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const storedCsrf = localStorage.getItem('alfaras-csrf-token') || '';
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 
      'Content-Type': 'application/json', 
      'X-CSRF-Token': storedCsrf,
      ...(options.headers || {}) 
    },
    ...options,
  });

  // Intercept and store the CSRF token returned in the headers
  const newCsrf = response.headers.get('X-CSRF-Token') || response.headers.get('x-csrf-token');
  if (newCsrf) {
    localStorage.setItem('alfaras-csrf-token', newCsrf);
  }

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (error) {
    const preview = text.trim().slice(0, 200);
    throw new Error(`Invalid API response from ${API_BASE}${path}. Expected JSON but received: ${preview}`);
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  login: (payload) => request('/auth.php?action=login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/auth.php?action=register', { method: 'POST', body: JSON.stringify(payload) }),
  updateProfile: (payload) => request('/profile.php', { method: 'POST', body: JSON.stringify(payload) }),
  createOrder: (payload) => request('/orders.php', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: (userId) => request(`/orders.php?userId=${encodeURIComponent(userId)}`),
  getAdminOrders: (search = '', status = '') => request(`/orders.php?admin=1&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`),
  updateOrderStatus: (orderCode, status) => request('/orders.php?action=update_status', { method: 'POST', body: JSON.stringify({ orderCode, status }) }),
  sendContact: (payload) => request('/contact.php', { method: 'POST', body: JSON.stringify(payload) }),
  getAdminDashboard: () => request('/admin.php'),
  signCloudinary: () => request('/admin.php?action=sign_cloudinary'),
  getProducts: () => request('/products.php'),
  getProduct: (id) => request(`/products.php?id=${encodeURIComponent(id)}`),
  saveProduct: (payload) => request('/products.php', { method: 'POST', body: JSON.stringify(payload) }),
  deleteProduct: (id) => request(`/products.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  restoreProduct: (id) => request('/products.php?action=restore', { method: 'POST', body: JSON.stringify({ id }) }),
  
  // Coupons API
  getCoupons: () => request('/coupons.php'),
  createCoupon: (payload) => request('/coupons.php?action=create', { method: 'POST', body: JSON.stringify(payload) }),
  deleteCoupon: (id) => request(`/coupons.php?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  validateCoupon: (payload) => request('/coupons.php?action=validate', { method: 'POST', body: JSON.stringify(payload) }),

  // Collections API
  getCollections: () => request('/collections.php'),
  getCollection: (id) => request(`/collections.php?id=${encodeURIComponent(id)}`),
  saveCollection: (payload) => request('/collections.php', { method: 'POST', body: JSON.stringify(payload) }),
};
