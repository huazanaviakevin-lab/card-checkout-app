const DEFAULT_API_URL = 'http://localhost:3000/api/v1';

/** The only place that reads Vite variables (Jest replaces this module). */
export const env = {
  apiUrl: (import.meta.env.VITE_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, ''),
};
