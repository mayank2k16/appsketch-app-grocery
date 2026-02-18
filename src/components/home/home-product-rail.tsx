import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View, ActivityIndicator } from 'react-native';

import { Image, Text } from '@/components/ui';
import { ArrowRight } from '@/components/ui/icons';
import { useCart as useCartStore } from '@/lib/store/cart-store';

type ApiProduct = {
  id: number;
  name: string;
  description: string;
  price: string;
  mrp: string;
  discount_percent?: number;
  image_url: string;
};

type FeaturedCategory = {
  name: string;
  currency: { code: string; symbol: string };
  products: ApiProduct[];
};

type HomeProductRailProps = {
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

  const addToCart = useCartStore((state) => state.addToCart);
  const isLoading = useCartStore((state) => state.isLoading);

  if (!products?.data?.length) return null;

  return (
    <>
      {products?.data?.map((category) => (
        <View key={category.name} className="mb-8">

          {/* Category Header */}
          <View className="flex-row items-center justify-between px-3 mb-4">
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
                  className="w-7 h-7 rounded-full items-center justify-center"
                  style={{ backgroundColor: primaryColor }}
                >
                  <ArrowRight color="#FFF" size={16} />
                </View>
              </Pressable>
            )}
          </View>

          {/* Products */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 12 }}
          >
            {category.products.map((product) => {
              const price = parseFloat(product.price);
              const mrp = parseFloat(product.mrp);
              const hasDiscount =
                product.discount_percent &&
                product.discount_percent > 0 &&
                mrp > price;

              return (
                <Pressable
                  key={product.id}
                  onPress={() =>
                    router.push(`/storefront/${product.id}` as never)
                  }
                  className="mr-4 bg-white rounded-2xl overflow-hidden"
                  style={{
                    width: 190,
                    elevation: 4,
                  }}
                >
                  {/* Image */}
                  <View className="relative">
                    <Image
                      source={{ uri: product.image_url }}
                      style={{ width: 190, height: 220 }}
                      contentFit="cover"
                    />

                    {hasDiscount && (
                      <View className="absolute top-2 left-2 bg-red-600 px-2 py-1 rounded-md">
                        <Text className="text-white text-xs font-semibold">
                          {product.discount_percent}% OFF
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Content */}
                  <View className="p-3">

                    {/* Title */}
                    <Text
                      className="text-gray-900 font-semibold text-sm"
                      numberOfLines={2}
                    >
                      {product.name}
                    </Text>

                    {/* Description */}
                    <Text
                      className="text-gray-500 text-xs mt-1"
                      numberOfLines={2}
                    >
                      {product.description}
                    </Text>

                    {/* Fake Premium Rating */}
                    <View className="flex-row items-center mt-2">
                      <Text className="text-yellow-500 text-xs">
                        ⭐ 4.5
                      </Text>
                      <Text className="text-gray-400 text-xs ml-1">
                        (120)
                      </Text>
                    </View>

                    {/* Price */}
                    <View className="flex-row items-center mt-2">
                      <Text className="text-base font-bold text-gray-900">
                        {category.currency.symbol}
                        {price.toFixed(2)}
                      </Text>

                      {hasDiscount && (
                        <Text className="text-gray-400 text-xs line-through ml-2">
                          {category.currency.symbol}
                          {mrp.toFixed(2)}
                        </Text>
                      )}
                    </View>

                    {/* Add To Cart */}
                    <Pressable
                      className="mt-3 py-2 rounded-xl items-center"
                      style={{
                        backgroundColor: primaryColor,
                        opacity: isLoading ? 0.7 : 1,
                      }}
                      onPress={() => addToCart(product.id)}
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <ActivityIndicator color="#FFF" size="small" />
                      ) : (
                        <Text className="text-white font-semibold text-sm">
                          Add to Cart
                        </Text>
                      )}
                    </Pressable>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ))}
    </>
  );
}
