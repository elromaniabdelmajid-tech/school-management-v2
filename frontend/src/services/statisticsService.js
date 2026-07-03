import api from '../api/axios';

export const statisticsService = {
  getDashboard: async () => {
    const { data } = await api.get('/statistics/dashboard');
    return data;
  },

  getFinancial: async (params) => {
    const { data } = await api.get('/statistics/financial', { params });
    return data;
  },

  getAcademic: async () => {
    const { data } = await api.get('/statistics/academic');
    return data;
  },
};