/**
 * Home API client
 * Fetches home screen data. Uses mock responses when USE_MOCK_HOME_API is true
 * or when the real API fails (e.g. no backend).
 */

import { client } from '../common/client';
import type {
  UserProfile,
  Announcement,
  RecentlyViewedItem,
  OrderStatusCounts,
  Story,
  Product,
  Category,
} from './types';
import {
  mockUserProfile,
  mockAnnouncement,
  mockRecentlyViewed,
  mockOrderCounts,
  mockStories,
  mockNewItems,
  mockMostPopular,
  mockCategories,
} from './mock-data';

const USE_MOCK = true; // Toggle to use real API when backend is ready

function delay<T>(ms: number, value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

export async function fetchUserProfile(): Promise<UserProfile> {
  if (USE_MOCK) {
    return delay(300, mockUserProfile);
  }
  const { data } = await client.get<UserProfile>('/users/me/profile');
  return data;
}

export async function fetchAnnouncement(): Promise<Announcement | null> {
  if (USE_MOCK) {
    return delay(300, mockAnnouncement);
  }
  const { data } = await client.get<{ items: Announcement[] }>('/announcements?limit=1');
  return data.items?.[0] ?? null;
}

export async function fetchRecentlyViewed(): Promise<RecentlyViewedItem[]> {
  if (USE_MOCK) {
    return delay(300, mockRecentlyViewed);
  }
  const { data } = await client.get<RecentlyViewedItem[]>('/users/me/recently-viewed');
  return data ?? [];
}

export async function fetchOrderCounts(): Promise<OrderStatusCounts> {
  if (USE_MOCK) {
    return delay(300, mockOrderCounts);
  }
  const { data } = await client.get<OrderStatusCounts>('/users/me/orders/counts');
  return data;
}

export async function fetchStories(): Promise<Story[]> {
  if (USE_MOCK) {
    return delay(300, mockStories);
  }
  const { data } = await client.get<Story[]>('/stories');
  return data ?? [];
}

export async function fetchNewItems(): Promise<Product[]> {
  if (USE_MOCK) {
    return delay(300, mockNewItems);
  }
  const { data } = await client.get<{ items: Product[] }>('/products/new');
  return data.items ?? [];
}

export async function fetchMostPopular(): Promise<Product[]> {
  if (USE_MOCK) {
    return delay(300, mockMostPopular);
  }
  const { data } = await client.get<{ items: Product[] }>('/products/popular');
  return data.items ?? [];
}

export async function fetchCategories(): Promise<Category[]> {
  if (USE_MOCK) {
    return delay(300, mockCategories);
  }
  const { data } = await client.get<Category[]>('/categories');
  return data ?? [];
}
