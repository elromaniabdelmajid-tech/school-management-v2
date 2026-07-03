import api from '../api/axios';

export const studentService = {
  getAll: async (params = {}) => {
    const response = await api.get('/students', { params });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/students/${id}`);
    return response.data;
  },
  
  create: async (data) => {
    const response = await api.post('/students', data);
    return response.data;
  },
  
  update: async (id, data) => {
    const response = await api.put(`/students/${id}`, data);
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/students/${id}`);
    return response.data;
  },
  
  uploadPhoto: async (id, formData) => {
    const response = await api.post(`/students/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
  
  generateQrCode: async (id) => {
    const response = await api.post(`/students/${id}/qrcode`);
    return response.data;
  },
  
  generateCard: async (id) => {
    const response = await api.get(`/students/${id}/card`, {
      responseType: 'blob',
    });
    return response.data;
  },
  
  exportExcel: async () => {
    const response = await api.get('/students/export/excel', {
      responseType: 'blob',
    });
    return response.data;
  },
};