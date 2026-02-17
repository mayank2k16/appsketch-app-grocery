import axios from 'axios';

export const client = axios.create({
  baseURL: 'https://appsketch.ai/app/f886b88c-6260-424d-a171-e1531fc66888',
  timeout: 10000,
});
