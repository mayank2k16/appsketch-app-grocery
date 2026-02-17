import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Image, Text } from '@/components/ui';
import { ArrowRight } from '@/components/ui/icons';
import type { Product } from '@/api/home';

type FeaturedCategory = {
  name: string;
  currency: { code: string; symbol: string };
  products: Product[];
};

type HomeProductRailProps = {
  title?: string;
  products: FeaturedCategory[] | undefined;
  primaryColor?: string;
  showSeeAll?: boolean;
};

export function HomeProductRail({
  products,
  primaryColor = '#2563EB',
  showSeeAll = true,
}: HomeProductRailProps) {
  const router = useRouter();
  console.log(products.data)
  if (!products?.data?.length) return null;
  console.log("aaaa")
  return (
    <>
      {products?.data?.map((category) => (
        <View key={category.name} className="mb-6">
          
          {/* Category Header */}
          <View className="flex-row items-center justify-between px-4 mb-3">
            <Text className="text-lg font-semibold text-gray-900">
              {category.name}
            </Text>

            {showSeeAll && (
              <Pressable
                onPress={() =>
                  router.push(
                    `/storefront/categories/${category.name}` as never
                  )
                }
                className="flex-row items-center"
              >
                <Text className="text-gray-600 text-sm mr-1">
                  See All
                </Text>
                <View
                  className="w-8 h-8 rounded-full items-center justify-center"
                  style={{ backgroundColor: primaryColor }}
                >
                  <ArrowRight color="#FFF" />
                </View>
              </Pressable>
            )}
          </View>

          {/* Products Scroll */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="px-4"
          >
            {category.products.map((product) => (
              <Pressable
                key={product.id}
                onPress={() =>
                  router.push(`/storefront/${product.id}` as never)
                }
                className="mr-4 bg-white rounded-xl overflow-hidden"
                style={{
                  width: 180,
                  elevation: 3,
                }}
              >
                {/* Product Image */}
                <View className="relative">
                  <Image
                    source={{ uri: product.image_url }}
                    style={{ width: 180, height: 200 }}
                    contentFit="cover"
                  />

                  {/* Discount Badge */}
                  {product.discountPercent && product.discountPercent > 0 && (
                    <View className="absolute top-2 left-2 bg-red-500 px-2 py-1 rounded-md">
                      <Text className="text-white text-xs font-semibold">
                        {product.discountPercent}% OFF
                      </Text>
                    </View>
                  )}
                </View>

                <View className="p-3">
                  {/* Title */}
                  <Text
                    className="text-gray-900 font-semibold text-sm"
                    numberOfLines={2}
                  >
                    {product.name}
                  </Text>

                  {/* Description */}
                  {product.description && (
                    <Text
                      className="text-gray-500 text-xs mt-1"
                      numberOfLines={2}
                    >
                      {product.description}
                    </Text>
                  )}

                  {/* Rating */}
                  {product.rating && (
                    <View className="flex-row items-center mt-2">
                      <Text className="text-yellow-500 text-xs">
                        ⭐ {5}
                      </Text>
                      {product.reviewsCount && (
                        <Text className="text-gray-400 text-xs ml-1">
                          ({product.reviewsCount})
                        </Text>
                      )}
                    </View>
                  )}

                  {/* Price Section */}
                  <View className="flex-row items-center mt-2">
                    <Text className="text-base font-bold text-gray-900">
                      {category.currency.symbol}
                      {product.price}
                    </Text>

                    {product.originalPrice &&
                      product.originalPrice > product.price && (
                        <Text className="text-gray-400 text-xs line-through ml-2">
                          {category.currency.symbol}
                          {product.mrp.toFixed(2)}
                        </Text>
                      )}
                  </View>

                  {/* Add to Cart */}
                  <Pressable
                    className="mt-3 py-2 rounded-lg items-center"
                    style={{ backgroundColor: primaryColor }}
                    onPress={() => {
                      console.log('Add to cart', product.id);
                    }}
                  >
                    <Text className="text-white font-semibold text-sm">
                      Add to Cart
                    </Text>
                  </Pressable>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ))}
    </>
  );
}
