import axios from 'axios';

const BACKEND = process.env.REACT_APP_BACKEND_URL 
  || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' 
      ? 'https://ertiqaa-backend.onrender.com' 
      : 'http://localhost:3002');
const api = axios.create({ baseURL: `${BACKEND}/api` });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('ertiqaa_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(res => res, err => {
  if (err.response?.status === 401) {
    localStorage.removeItem('ertiqaa_token');
    localStorage.removeItem('ertiqaa_user');
    window.location.href = '/login';
  }
  return Promise.reject(err);
});

export const authAPI = {
  login:    d => api.post('/auth/login', d),
  register: d => api.post('/auth/register', d),
  me:       () => api.get('/auth/me'),
};

export const coursesAPI = {
  getAll:   p => api.get('/courses', { params: p }),
  getOne:   id => api.get(`/courses/${id}`),
  create:   d => api.post('/courses', d),
  update:   (id, d) => api.put(`/courses/${id}`, d),
  delete:   id => api.delete(`/courses/${id}`),
  // sections & lectures
  addSection:  (id, d) => api.post(`/courses/${id}/sections`, d),
  addLecture:  (id, secId, form) => api.post(`/courses/${id}/sections/${secId}/lectures`, form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  addQuiz:     (id, d) => api.post(`/courses/${id}/quizzes`, d),
  addAssignment: (id, d) => api.post(`/courses/${id}/assignments`, d),
  submitAssignment: (id, asnId, form) => api.post(`/courses/${id}/assignments/${asnId}/submit`, form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  gradeSubmission: (id, asnId, subId, d) => api.put(`/courses/${id}/assignments/${asnId}/submissions/${subId}/grade`, d),
};

export const categoriesAPI = {
  getAll: () => api.get('/categories'),
  create: d => api.post('/categories', d),
};

export const instructorsAPI = {
  getAll: p => api.get('/instructors', { params: p }),
};

export const enrollmentsAPI = {
  enroll:         courseId => api.post('/enrollments', { courseId }),
  myEnrollments:  () => api.get('/enrollments/my'),
  updateProgress: (id, d) => api.put(`/enrollments/${id}/progress`, d),
};

export const paymentsAPI = {
  create:   d => api.post('/payments', d),
  validate: (code, courseId) => api.post('/coupons/validate', { code, courseId }),
};

export const certificatesAPI = {
  my:    () => api.get('/certificates/my'),
  issue: courseId => api.post('/certificates/issue', { courseId }),
};

export const reviewsAPI = {
  create: d => api.post('/reviews', d),
};

export const usersAPI = {
  getAll:  p => api.get('/users', { params: p }),
  update:  (id, d) => api.put(`/users/${id}`, d),
  delete:  id => api.delete(`/users/${id}`),
};

export const analyticsAPI = {
  stats:      () => api.get('/stats'),
  admin:      () => api.get('/admin/analytics'),
  instructor: () => api.get('/instructor/analytics'),
};

export const blogAPI = {
  getAll: p => api.get('/blog', { params: p }),
};

export const miscAPI = {
  leaderboard:  () => api.get('/leaderboard'),
  achievements: () => api.get('/achievements'),
};

export default api;

// AI
export const aiAPI = {
  chat: (system, messages) => api.post('/ai/chat', { system, messages }),
};

// Messages
export const messagesAPI = {
  conversations: () => api.get('/messages/conversations'),
  getWith:       (uid) => api.get(`/messages/${uid}`),
  send:          (to, text) => api.post('/messages', { to, text }),
};

// Lecture management
export const lectureAPI = {
  delete:        (courseId, secId, lecId) => api.delete(`/courses/${courseId}/sections/${secId}/lectures/${lecId}`),
  update:        (courseId, secId, lecId, d) => api.put(`/courses/${courseId}/sections/${secId}/lectures/${lecId}`, d),
  deleteSection: (courseId, secId) => api.delete(`/courses/${courseId}/sections/${secId}`),
};

// Payment & wallet
export const financeAPI = {
  process:        (d) => api.post('/payments/process', d),
  myPayments:     () => api.get('/payments/my'),
  settings:       () => api.get('/payment-settings'),
  updateSettings: (d) => api.put('/payment-settings', d),
  dashboard:      () => api.get('/admin/finance'),
};
export const walletAPI = {
  my: () => api.get('/wallet/my'),
};
export const withdrawalsAPI = {
  request: (d) => api.post('/withdrawals', d),
  my:      () => api.get('/withdrawals/my'),
  all:     () => api.get('/withdrawals'),
  update:  (id, d) => api.put(`/withdrawals/${id}`, d),
};

// Instructor courses (public)
export const instructorCoursesAPI = {
  get: (instructorId) => api.get(`/instructors/${instructorId}/courses`),
};

// Blog management
export const blogManageAPI = {
  create: (d) => api.post('/blog', d),
  update: (id, d) => api.put(`/blog/${id}`, d),
  delete: (id) => api.delete(`/blog/${id}`),
};

// Export
export const exportAPI = {
  download: (type, format='csv') => {
    const token = localStorage.getItem('ertiqaa_token') || '';
    const url = `/api/admin/export/${type}?format=${format}`;
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `${type}.${format}`);
    // Add auth via fetch then trigger download
    fetch(url, { headers: { 'Authorization': `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const blobUrl = URL.createObjectURL(blob);
        a.href = blobUrl;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
      });
  }
};
