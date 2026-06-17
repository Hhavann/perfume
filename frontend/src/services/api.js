const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const storedCsrf = localStorage.getItem('alfaras-csrf-token') || '';
  const headers = {
    'X-CSRF-Token': storedCsrf,
    ...(options.headers || {})
  };

  if (headers['Content-Type'] === 'multipart') {
    delete headers['Content-Type'];
  } else if (!headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${path}`, {
    headers,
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
  sendOtp: (email, purpose) => request('/otp.php?action=send_otp', { method: 'POST', body: JSON.stringify({ email, purpose }) }),
  verifyOtp: (email, otp, purpose) => request('/otp.php?action=verify_otp', { method: 'POST', body: JSON.stringify({ email, otp, purpose }) }),
  loginWithOtp: (email, otp) => request('/otp.php?action=login_with_otp', { method: 'POST', body: JSON.stringify({ email, otp }) }),
  resetPassword: (email, otp, newPassword) => request('/otp.php?action=reset_password', { method: 'POST', body: JSON.stringify({ email, otp, newPassword }) }),
  createOfflineSale: (payload) => request('/orders.php?action=create_offline', { method: 'POST', body: JSON.stringify(payload) }),
  updateProfile: (payload) => request('/profile.php', { method: 'POST', body: JSON.stringify(payload) }),
  saveQuizAnswers: (userId, answers) =>
    request('/profile.php?action=save_quiz', {
      method: 'POST',
      body: JSON.stringify({ id: userId, answers }),
    }),
  createOrder: (payload) => request('/orders.php', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: (userId) => request(`/orders.php?userId=${encodeURIComponent(userId)}`),
  getAdminOrders: (search = '', status = '', channel = '') => 
    request(`/orders.php?admin=1&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&channel=${encodeURIComponent(channel)}`),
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

  // Analytics
  getSalesReport: (start, end, channel) => 
    request(`/admin.php?action=sales_report&start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&channel=${encodeURIComponent(channel)}`),
  getSupportAnalytics: () => request('/admin.php?action=support_analytics'),
  deleteVerificationLog: (id) => request('/admin.php?action=delete_verification_log', { method: 'POST', body: JSON.stringify({ id }) }),
  clearAllVerificationLogs: () => request('/admin.php?action=clear_all_verification_logs', { method: 'POST' }),
  verifyOrderMessage: (message) => request('/admin.php?action=verify_order', { method: 'POST', body: JSON.stringify({ message }) }),

  // Settings
  getSettings: () => request('/settings.php'),
  saveSettings: (payload) => request('/settings.php', { method: 'POST', body: JSON.stringify(payload) }),

  // Email Queue
  getEmailQueue: (status = '', page = 1) => request(`/email_queue.php?status=${encodeURIComponent(status)}&page=${encodeURIComponent(page)}`),
  retryEmail: (id) => request(`/email_queue.php?action=retry`, { method: 'POST', body: JSON.stringify({ id }) }),
  retryAllEmails: () => request(`/email_queue.php?action=retry_all`, { method: 'POST' }),

  // Chatbot
  queryChatbot: (messages) => request('/chatbot.php', { method: 'POST', body: JSON.stringify({ messages }) }),

  // Reviews
  createReview: (payload) => request('/reviews.php?action=create', { method: 'POST', body: JSON.stringify(payload) }),
  checkReviewEligibility: (productId, userId) => request(`/reviews.php?action=check_eligibility&productId=${productId}&userId=${userId}`),
  getProductReviews: (productId) => request(`/reviews.php?productId=${productId}`),

  // Image Upload
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return request('/admin.php?action=upload', {
      method: 'POST',
      body: formData,
      headers: { 'Content-Type': 'multipart' }
    });
  },
};
