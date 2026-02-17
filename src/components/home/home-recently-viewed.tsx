import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView } from 'react-native';

import { Image, Text, View } from '@/components/ui';
import type { RecentlyViewedItem } from '@/api/home';

type HomeRecentlyViewedProps = {
  items: RecentlyViewedItem[] | undefined;
};

export function HomeRecentlyViewed({ items }: HomeRecentlyViewedProps) {
  const router = useRouter();

  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  return (
    <View className="mb-4">
      <Text className="text-lg font-semibold text-gray-900 px-4 mb-3">Recently viewed</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4">
        {items.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => router.push(`/storefront/${item.id}` as never)}
            className="mr-4 items-center"
          >
            <Image
              source={{ uri: item.imageUrl }}
              style={{ width: 64, height: 64, borderRadius: 32 }}
              contentFit="cover"
            />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
