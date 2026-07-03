import api from '../api/axios';

export const cantineService = {
  getAll: (params) => api.get('/cantines', { params }).then(r => r.data),
  getById: (id) => api.get(`/cantines/${id}`).then(r => r.data),
  getByStudent: (studentId) => api.get(`/cantines/student/${studentId}`).then(r => r.data),
  create: (data) => api.post('/cantines', data).then(r => r.data),
  update: (id, data) => api.put(`/cantines/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/cantines/${id}`).then(r => r.data),
  assignStudent: (data) => api.post('/cantines/assign', data).then(r => r.data),
  removeStudent: (id) => api.delete(`/cantines/remove/${id}`).then(r => r.data),
  exportPdf: (id) => api.get(`/cantines/${id}/pdf`, { responseType: 'blob' }).then(r => r.data),
};