import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Image, Text } from '@/components/ui';
import { ArrowRight, Heart } from '@/components/ui/icons';
import type { Product } from '@/api/home';

type HomePopularRailProps = {
  products: Product[] | undefined;
  primaryColor?: string;
};

export function HomePopularRail({
  products,
  primaryColor = '#2563EB',
}: HomePopularRailProps) {
  const router = useRouter();

  if (!products?.length) return null;

  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <Text className="text-lg font-semibold text-gray-900">Most Popular</Text>
        <Pressable
          onPress={() => router.push('/storefront/categories')}
          className="flex-row items-center"
        >
          <Text className="text-gray-600 text-sm mr-1">See All</Text>
          <View
            className="w-8 h-8 rounded-full items-center justify-center"
            style={{ backgroundColor: primaryColor }}
          >
            <ArrowRight color="#FFF" />
          </View>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4">
        {products.map((product) => (
          <Pressable
            key={product.id}
            onPress={() => router.push(`/storefront/${product.id}` as never)}
            className="mr-4"
            style={{ width: 160 }}
          >
            <View className="relative">
              <Image
                source={{ uri: product.imageUrl }}
                style={{ width: 160, height: 200, borderRadius: 8 }}
                contentFit="cover"
              />
              {product.statusTag && (
                <View className="absolute top-2 left-2 bg-white px-2 py-0.5 rounded">
                  <Text className="text-gray-800 text-xs font-semibold">
                    {product.statusTag}
                  </Text>
                </View>
              )}
              <View className="absolute bottom-2 left-2 flex-row items-center bg-black/50 rounded px-2 py-1">
                <Heart color="#FFF" size={14} filled />
                <Text className="text-white text-xs ml-1">
                  {product.likesCount ?? 0}
                </Text>
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
