import axios from 'axios';
import { useAuth } from '@/lib/auth';

export const client = axios.create({
  baseURL: 'https://appsketch.ai/app/f886b88c-6260-424d-a171-e1531fc66888',
  Accept: 'application/json',
  Origin: 'https://appsketch.ai',
  Referer: 'https://appsketch.ai/',
  timeout: 10000,
});


export const authenticatedClient = axios.create({
  baseURL: 'https://appsketch.ai/app/f886b88c-6260-424d-a171-e1531fc66888',
  Accept: 'application/json',
  Origin: 'https://appsketch.ai',
  Referer: 'https://appsketch.ai/',
  timeout: 10000,
});


authenticatedClient.interceptors.request.use((config) => {
  const token = useAuth.getState().token?.access;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

