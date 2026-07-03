import api from '../api/axios';

export const reportService = {
  getStudentReport: (studentId, params) => api.get(`/reports/student/${studentId}`, { params }).then(r => r.data),
  generatePdf: (studentId, params) => api.get(`/reports/student/${studentId}/pdf`, { params, responseType: 'blob' }).then(r => r.data),
  getClassReport: (classId, params) => api.get(`/reports/class/${classId}`, { params }).then(r => r.data),
};