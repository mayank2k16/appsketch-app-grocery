import axios from 'axios';
import { useAuth } from '@/lib/auth';

export const client = axios.create({
  baseURL: 'https://appsketch.ai/app/93d160d2-e44d-4098-a91d-7150f78a9c55',
  Accept: 'application/json',
  Origin: 'https://appsketch.ai',
  Referer: 'https://appsketch.ai/',
  timeout: 10000,
});


export const authenticatedClient = axios.create({
  baseURL: 'https://appsketch.ai/app/93d160d2-e44d-4098-a91d-7150f78a9c55',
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

