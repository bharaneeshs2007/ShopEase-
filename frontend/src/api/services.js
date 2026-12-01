import apiClient from './client';

export const authAPI = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
  getMe: () => apiClient.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => apiClient.put('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => apiClient.put('/auth/password', payload).then((r) => r.data),
  addAddress: (payload) => apiClient.post('/auth/addresses', payload).then((r) => r.data),
  updateAddress: (id, payload) =>
    apiClient.put(`/auth/addresses/${id}`, payload).then((r) => r.data),
  deleteAddress: (id) => apiClient.delete(`/auth/addresses/${id}`).then((r) => r.data),
};

export const categoriesAPI = {
  getAll: (params = {}) => apiClient.get('/categories', { params }).then((r) => r.data),
  getOne: (idOrSlug) => apiClient.get(`/categories/${idOrSlug}`).then((r) => r.data),
  create: (formData) => apiClient.post('/categories', formData).then((r) => r.data),
  update: (id, formData) => apiClient.put(`/categories/${id}`, formData).then((r) => r.data),
  remove: (id) => apiClient.delete(`/categories/${id}`).then((r) => r.data),
};

export const productsAPI = {
  getAll: (params = {}) => apiClient.get('/products', { params }).then((r) => r.data),
  getOne: (idOrSlug) => apiClient.get(`/products/${idOrSlug}`).then((r) => r.data),
  addReview: (id, payload) => apiClient.post(`/products/${id}/reviews`, payload).then((r) => r.data),
  create: (formData) => apiClient.post('/products', formData).then((r) => r.data),
  update: (id, formData) => apiClient.put(`/products/${id}`, formData).then((r) => r.data),
  remove: (id) => apiClient.delete(`/products/${id}`).then((r) => r.data),
};

export const cartAPI = {
  get: () => apiClient.get('/cart').then((r) => r.data),
  add: (productId, quantity = 1) =>
    apiClient.post('/cart', { productId, quantity }).then((r) => r.data),
  updateItem: (productId, quantity) =>
    apiClient.put(`/cart/${productId}`, { quantity }).then((r) => r.data),
  removeItem: (productId) => apiClient.delete(`/cart/${productId}`).then((r) => r.data),
  clear: () => apiClient.delete('/cart').then((r) => r.data),
};

export const wishlistAPI = {
  get: () => apiClient.get('/wishlist').then((r) => r.data),
  toggle: (productId) => apiClient.post('/wishlist/toggle', { productId }).then((r) => r.data),
  remove: (productId) => apiClient.delete(`/wishlist/${productId}`).then((r) => r.data),
  moveToCart: (productId) =>
    apiClient.post(`/wishlist/${productId}/move-to-cart`).then((r) => r.data),
};

export const ordersAPI = {
  create: (payload) => apiClient.post('/orders', payload).then((r) => r.data),
  getMine: (params = {}) => apiClient.get('/orders/my', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/orders/${id}`).then((r) => r.data),
  cancel: (id, reason) => apiClient.put(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
};

export const adminAPI = {
  getStats: () => apiClient.get('/admin/stats').then((r) => r.data),
  getProducts: (params = {}) => apiClient.get('/admin/products', { params }).then((r) => r.data),
  uploadImages: (formData) => apiClient.post('/admin/upload', formData).then((r) => r.data),
  getOrders: (params = {}) => apiClient.get('/admin/orders', { params }).then((r) => r.data),
  updateOrderStatus: (id, payload) =>
    apiClient.put(`/admin/orders/${id}/status`, payload).then((r) => r.data),
  getUsers: (params = {}) => apiClient.get('/admin/users', { params }).then((r) => r.data),
  updateUser: (id, payload) => apiClient.put(`/admin/users/${id}`, payload).then((r) => r.data),
  deleteUser: (id) => apiClient.delete(`/admin/users/${id}`).then((r) => r.data),
};
