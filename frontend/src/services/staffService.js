import api from '../api/axios';

export const staffService = {
  getAll: (params) => api.get('/staff', { params }).then(r => r.data),
  getById: (id) => api.get(`/staff/${id}`).then(r => r.data),
  create: (data) => api.post('/staff', data).then(r => r.data),
  update: (id, data) => api.put(`/staff/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/staff/${id}`).then(r => r.data),
};