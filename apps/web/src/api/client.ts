import axios from 'axios';

export const api = axios.create({
  // Use '/api' by default so dev server proxy and nginx work out of the box
  baseURL: (import.meta as any).env?.VITE_API_URL || '/api',
});
