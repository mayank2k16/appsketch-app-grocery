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
            onPress={() =>
              router.push({
                pathname: 'storefront/categories',
                params: { categoryId: cat.id, categoryName: cat.name },
              })
            }
            className="mr-4"
            style={{ width: 90 }}
          >
            {/* Single image with green border */}
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 16,
                borderWidth: 2.5,
                borderColor: '#16A34A',
                overflow: 'hidden',
                alignSelf: 'center',
              }}
            >
              <Image
                source={{ uri: cat.image }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
              />
            </View>

            <Text
              className="text-gray-900 font-medium mt-2 text-center"
              numberOfLines={1}
            >
              {cat.name}
            </Text>
            <Text className="text-gray-500 text-xs text-center">{5} items</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}