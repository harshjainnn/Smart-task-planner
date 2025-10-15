import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API endpoints
export const authAPI = {
  login: (username: string, password: string) =>
    api.post('/auth/login', { username, password }),
  register: (userData: any) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  updateProfile: (userData: any) => api.put('/auth/me', userData),
  changePassword: (passwordData: any) => api.put('/auth/password', passwordData),
};

export const projectsAPI = {
  getAll: (params?: any) => api.get('/projects', { params }),
  getById: (id: number) => api.get(`/projects/${id}`),
  create: (data: any) => api.post('/projects', data),
  update: (id: number, data: any) => api.put(`/projects/${id}`, data),
  delete: (id: number) => api.delete(`/projects/${id}`),
  analyzeGoal: (data: any) => api.post('/projects/analyze-goal', data),
  getTasks: (id: number) => api.get(`/projects/${id}/tasks`),
  getAnalytics: (id: number) => api.get(`/projects/${id}/analytics`),
};

export const tasksAPI = {
  create: (data: any) => api.post(`/projects/${data.project_id}/tasks`, data),
  getById: (id: number) => api.get(`/tasks/${id}`),
  update: (id: number, data: any) => api.put(`/tasks/${id}`, data),
  delete: (id: number) => api.delete(`/tasks/${id}`),
  getDependencies: (id: number) => api.get(`/tasks/${id}/dependencies`),
  addDependency: (id: number, dependsOnTaskId: number) =>
    api.post(`/tasks/${id}/dependencies`, { depends_on_task_id: dependsOnTaskId }),
  updateStatus: (id: number, status: string) =>
    api.put(`/tasks/${id}/status`, { status }),
  updateProgress: (id: number, completionPercentage: number) =>
    api.put(`/tasks/${id}/progress`, { completion_percentage: completionPercentage }),
};

export const analyticsAPI = {
  getStats: () => api.get('/stats'),
  getHealth: () => api.get('/health'),
};


