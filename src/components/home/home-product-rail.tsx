import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Image, Text } from '@/components/ui';
import { ArrowRight } from '@/components/ui/icons';
import type { Product } from '@/api/home';

type HomeProductRailProps = {
  title: string;
  products: Product[] | undefined;
  primaryColor?: string;
  showSeeAll?: boolean;
};

export function HomeProductRail({
  title,
  products,
  primaryColor = '#2563EB',
  showSeeAll = true,
}: HomeProductRailProps) {
  const router = useRouter();

  if (!products?.length) return null;

  return (
    <View className="mb-4">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <Text className="text-lg font-semibold text-gray-900">{title}</Text>
        {showSeeAll && (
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
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4">
        {products.map((product) => (
          <Pressable
            key={product.id}
            onPress={() => router.push(`/storefront/${product.id}` as never)}
            className="mr-4"
            style={{ width: 160 }}
          >
            <Image
              source={{ uri: product.imageUrl }}
              style={{ width: 160, height: 200, borderRadius: 8 }}
              contentFit="cover"
            />
            <Text className="text-gray-600 text-sm mt-2" numberOfLines={2}>
              {product.title}
            </Text>
            <Text className="text-base font-bold text-gray-900 mt-1">
              ${typeof product.price === 'number' ? product.price.toFixed(2) : product.price}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
