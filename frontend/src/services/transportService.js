import api from '../api/axios';

export const transportService = {
  getAll: (params) => api.get('/transports', { params }).then(r => r.data),
  getById: (id) => api.get(`/transports/${id}`).then(r => r.data),
  getByStudent: (studentId) => api.get(`/transports/student/${studentId}`).then(r => r.data),
  create: (data) => api.post('/transports', data).then(r => r.data),
  update: (id, data) => api.put(`/transports/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/transports/${id}`).then(r => r.data),
  assignStudent: (data) => api.post('/transports/assign', data).then(r => r.data),
  removeStudent: (id) => api.delete(`/transports/remove/${id}`).then(r => r.data),
  exportPdf: (id) => api.get(`/transports/${id}/pdf`, { responseType: 'blob' }).then(r => r.data),
};