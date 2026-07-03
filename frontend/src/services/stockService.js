import api from '../api/axios';

export const stockService = {
  getAll: (params) => api.get('/stocks', { params }).then(r => r.data),
  getById: (id) => api.get(`/stocks/${id}`).then(r => r.data),
  create: (data) => api.post('/stocks', data).then(r => r.data),
  update: (id, data) => api.put(`/stocks/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/stocks/${id}`).then(r => r.data),
  addMovement: (data) => api.post('/stocks/movement', data).then(r => r.data),
  getMovements: (params) => api.get('/stocks/movements', { params }).then(r => r.data),
};