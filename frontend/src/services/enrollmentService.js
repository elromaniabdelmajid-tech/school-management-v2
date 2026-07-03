import api from '../api/axios';

export const enrollmentService = {
  getAll: (params) => api.get('/enrollments', { params }).then(r => r.data),
  getById: (id) => api.get(`/enrollments/${id}`).then(r => r.data),
  create: (data) => api.post('/enrollments', data).then(r => r.data),
  updateStatus: (id, status) => api.patch(`/enrollments/${id}/status`, { status }).then(r => r.data),
  delete: (id) => api.delete(`/enrollments/${id}`).then(r => r.data),
  getStats: (params) => api.get('/enrollments/stats', { params }).then(r => r.data),
};