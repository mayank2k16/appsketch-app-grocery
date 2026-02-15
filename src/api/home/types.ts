/**
 * Home screen API types
 * Aligns with the homepage sections: profile, announcements, orders, stories, products, categories
 */

export type UserProfile = {
  id: string;
  firstName: string;
  fullName: string;
  profilePictureUrl: string;
};

export type Announcement = {
  id: string;
  title: string;
  message: string;
  actionLink?: string;
};

export type RecentlyViewedItem = {
  id: string;
  imageUrl: string;
  title?: string;
};

export type OrderStatusCounts = {
  toPay: number;
  toReceive: number;
  toReview: number;
};

export type Story = {
  id: string;
  thumbnailUrl: string;
  videoUrl?: string;
  isLive: boolean;
  title?: string;
};

export type Product = {
  id: string;
  imageUrl: string;
  title: string;
  price: number;
  originalPrice?: number;
  brand?: string;
  likesCount?: number;
  statusTag?: 'New' | 'Sale' | 'Hot';
};

export type Category = {
  id: string;
  name: string;
  itemCount: number;
  previewImageUrls: [string, string];
};

export type HomePageData = {
  user: UserProfile;
  announcement: Announcement | null;
  recentlyViewed: RecentlyViewedItem[];
  orderCounts: OrderStatusCounts;
  stories: Story[];
  newItems: Product[];
  mostPopular: Product[];
  categories: Category[];
};
