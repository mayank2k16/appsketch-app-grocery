import { useRouter } from 'expo-router';
import * as React from 'react';
import { Dimensions, Pressable, View } from 'react-native';

import { Image, Text } from '@/components/ui';
import { ArrowRight } from '@/components/ui/icons';
import type { Category } from '@/api/home';

const SCREEN_WIDTH = Dimensions.get('window').width;
// 3 per row: 24px total horizontal padding (12 each side) + 16px total gap (2 × 8px)
const GAP = 8;
const ITEM_WIDTH = (SCREEN_WIDTH - 24 - GAP * 2) / 3;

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
    <View style={{ marginBottom: 24 }}>
      {/* Header row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 14 }}>
        <Text className="text-lg font-bold text-gray-900">Categories</Text>
        <Pressable
          onPress={() => router.push('/storefront/categories')}
          style={{ flexDirection: 'row', alignItems: 'center' }}
        >
          <Text className="text-gray-500 text-sm mr-2">See All</Text>
          <View
            style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: primaryColor }}
          >
            <ArrowRight color="#FFF" />
          </View>
        </Pressable>
      </View>

      {/* 3-column grid — explicit margins instead of gap for RN compatibility */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12 }}>
        {categories.map((cat, idx) => (
          <Pressable
            key={cat.id}
            onPress={() =>
              router.push({
                pathname: 'storefront/categories',
                params: { categoryId: cat.id, categoryName: cat.name },
              })
            }
            style={{
              width: ITEM_WIDTH,
              marginBottom: 12,
              marginRight: (idx % 3 === 2) ? 0 : GAP,
              alignItems: 'center',
            }}
          >
            {/* Enlarged square image with green border */}
            <View
              style={{
                width: ITEM_WIDTH,
                height: ITEM_WIDTH,
                borderRadius: 20,
                borderWidth: 2.5,
                borderColor: '#16A34A',
                overflow: 'hidden',
                backgroundColor: '#F0FDF4',
              }}
            >
              <Image
                source={{ uri: cat.image }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
              />
            </View>

            <Text
              className="text-gray-900 font-semibold mt-2 text-center text-xs"
              numberOfLines={1}
              style={{ width: ITEM_WIDTH }}
            >
              {cat.name}
            </Text>
            <Text className="text-gray-400 text-xs text-center">{5} items</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
