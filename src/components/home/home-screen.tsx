import * as React from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui';
import { Footer } from '@/components/footer';
import { useTenant } from '@/lib/tenant';
import { useHomePage } from '@/api/home';

import { HomeHeader } from './home-header';
import { HomeGreeting } from './home-greeting';
import { HomeAnnouncement } from './home-announcement';
import { HomeRecentlyViewed } from './home-recently-viewed';
import { HomeOrders } from './home-orders';
import { HomeStories } from './home-stories';
import { HomeProductRail } from './home-product-rail';
import { HomePopularRail } from './home-popular-rail';
import { HomeCategories } from './home-categories';

type HomeScreenProps = {
  onMenuPress?: () => void;
};

export function HomeScreen({ onMenuPress }: HomeScreenProps) {
  const { tenantConfig } = useTenant();
  const {
    user,
    announcement,
    recentlyViewed,
    orderCounts,
    stories,
    newItems,
    mostPopular,
    categories,
    isLoading,
    isError,
  } = useHomePage();

  const primaryColor = tenantConfig?.theme?.colors?.primary ?? '#2563EB';

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color={primaryColor} />
        <Text className="mt-4 text-gray-500">Loading...</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-6">
        <Text className="text-center text-gray-600">Something went wrong. Please try again.</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <HomeHeader
        user={user.data}
        primaryColor={primaryColor}
        onMenuPress={onMenuPress}
      />
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <HomeGreeting user={user.data} />
        <HomeAnnouncement announcement={announcement.data} primaryColor={primaryColor} />
        <HomeCategories categories={categories.data} primaryColor={primaryColor} />
        <HomeRecentlyViewed items={recentlyViewed.data} />
        
        
        
        <HomeProductRail
          title="New Items"
          products={newItems}
          primaryColor={primaryColor}
        />
        
        <HomeOrders counts={orderCounts.data} primaryColor={primaryColor} />
        <HomeStories stories={stories.data} />
        <HomePopularRail products={mostPopular.data} primaryColor={primaryColor} />
        
        <Footer />
      </ScrollView>
    </View>
  );
}
