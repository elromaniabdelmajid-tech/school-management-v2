import api from '../api/axios';

export const gradeService = {
  getAll: (params) => api.get('/grades', { params }).then(r => r.data),
  getByStudent: (studentId) => api.get(`/grades/student/${studentId}`).then(r => r.data),
  getByClass: (params) => api.get('/grades/class', { params }).then(r => r.data),
  create: (data) => api.post('/grades', data).then(r => r.data),
  createBulk: (grades) => api.post('/grades/bulk', { grades }).then(r => r.data),
  update: (id, data) => api.put(`/grades/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/grades/${id}`).then(r => r.data),
};