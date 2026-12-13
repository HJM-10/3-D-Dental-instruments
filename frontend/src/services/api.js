import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta.env?.VITE_API_URL || '').replace(/\/+$/, ''),
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global response handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status  = error.response?.status;
    if (status === 404 && error.config?.optionalSchema) return Promise.reject(error);
    const data = error.response?.data;
    // FastAPI validation details contain objects that React cannot render directly.
    if (data?.detail && typeof data.detail !== 'string') {
      error.validationDetail = data.detail;
      const issues = Array.isArray(data.detail) ? data.detail : [data.detail];
      data.detail = issues.map(issue => {
        const field = issue?.loc?.slice(1).join('.');
        return [field, issue?.msg].filter(Boolean).join(': ');
      }).filter(Boolean).join(' · ') || 'Invalid request.';
    }
    const message = data?.detail || error.message || 'An unexpected error occurred.';

    // A role restriction alone does not invalidate a session.
    if (status === 401 || (status === 403 && message === 'Account pending admin approval')) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.dispatchEvent(new Event('auth-error'));
      // Only redirect if not already on login
      if (!window.location.pathname.startsWith('/login')) {
        window.location.replace('/login');
      }
      return Promise.reject(error);
    }

    // For all other errors, emit a custom event for the toast system
    const event = new CustomEvent('api_error', { detail: message });
    window.dispatchEvent(event);

    return Promise.reject(error);
  }
);

export default api;
