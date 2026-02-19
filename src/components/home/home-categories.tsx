import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Image, Text } from '@/components/ui';
import { ArrowRight } from '@/components/ui/icons';
import type { Category } from '@/api/home';

type HomeCategoriesProps = {
  categories: Category[] | undefined;
  primaryColor?: string;
};

export function HomeCategories({
  categories,
  primaryColor = '#2563EB',
}: HomeCategoriesProps) {
  const router = useRouter();
  console.log(categories)
  if (!categories?.length) return null;

  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between px-4 mb-3">
        <Text className="text-lg font-semibold text-gray-900">Categories</Text>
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
        {categories.map((cat) => (
          <Pressable
            key={cat.id}
            onPress={() => router.push({
              pathname: 'storefront/categories',
              params: {
                categoryId: cat.id,
                categoryName: cat.name,
              },
            })}
            className="mr-4"
            style={{ width: 140 }}
          >
            <View className="flex-row rounded-xl overflow-hidden bg-gray-100" style={{ height: 80 }}>
              <Image
                source={{ uri: cat.image }}
                style={{ width: 70, height: 80 }}
                contentFit="cover"
              />
              <Image
                source={{ uri: cat.image }}
                style={{ width: 70, height: 80 }}
                contentFit="cover"
              />
            </View>
            <Text className="text-gray-900 font-medium mt-2">{cat.name}</Text>
            <Text className="text-gray-500 text-sm">{5} items</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
