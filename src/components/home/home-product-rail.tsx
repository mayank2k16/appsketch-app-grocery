import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, ScrollView, View, ActivityIndicator } from 'react-native';
import { Image, Text } from '@/components/ui';
import { ArrowRight, Heart } from '@/components/ui/icons';
import { authenticatedClient } from '@/api/common/client';
import { useCart } from '@/lib/store/cart-store';

type FeaturedCategory = {
  name: string;
  currency: { code: string; symbol: string };
  products: any[];
};

type Props = {
  products: any;
  primaryColor?: string;
  showSeeAll?: boolean;
};

export function HomeProductRail({
  products,
  primaryColor = '#2563EB',
  showSeeAll = true,
}: Props) {
  const router = useRouter();

  const {
    cartItems,
    addToCart,
    loadingProductId,
  } = useCart();

  const [favouritedIds, setFavouritedIds] = React.useState<Set<number>>(
    () => new Set()
  );
  const [heartLoadingId, setHeartLoadingId] = React.useState<number | null>(
    null
  );

  const handleFavourite = React.useCallback(async (productId: number) => {
      const pid = Number(productId);
      const isFav = favouritedIds.has(pid);
      if (isFav) return;

      setFavouritedIds((prev) => new Set(prev).add(pid));
      setHeartLoadingId(pid);

      try {
        await authenticatedClient.post('api/shop/addfavourite_products/', {
          product_id: pid,
        });
      } catch {
        setFavouritedIds((prev) => {
          const next = new Set(prev);
          next.delete(pid);
          return next;
        });
      } finally {
        setHeartLoadingId(null);
      }
    }, [favouritedIds]);

  if (!products?.data?.length) return null;

  const getProductQuantity = (productId: number) => {
    const pid = Number(productId);
    const item = cartItems.find((i) => Number(i.id) === pid);
    return item ? Number(item.quantity) : 0;
  };

  return (
    <>
      {products.data.map((category: FeaturedCategory) => (
        <View key={category.name} className="mb-8">

          {/* Header */}
          <View className="flex-row items-center justify-between px-3 mb-4">
            <Text className="text-lg font-semibold text-gray-900">
              {category.name}
            </Text>

            {showSeeAll && (
              <Pressable
                onPress={() =>
                  router.push(`/storefront/categories/${category.name}` as never)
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

              const quantity = getProductQuantity(product.id);
              const isLoading = loadingProductId === product.id;

              const colors = ['#000000', '#FFFFFF', '#1E3A8A', '#DC2626'];
              const [selectedColor, setSelectedColor] = React.useState(colors[0]);

              const handleIncrease = () => {
                addToCart(product.id, quantity + 1);
              };

              const handleDecrease = () => {
                addToCart(product.id, quantity - 1);
              };

              return (
                <Pressable
                  key={product.id}
                  onPress={() =>
                    router.push(`/storefront/${product.id}` as never)
                  }
                  className="mr-4 bg-white rounded-2xl overflow-hidden"
                  style={{ width: 190, elevation: 4 }}
                >
                  {/* Image */}
                  <View>
                    <Image
                      source={{ uri: product.image_url }}
                      style={{ width: 190, height: 220 }}
                      contentFit="cover"
                    />

                    <Pressable
                      onPress={() => handleFavourite(product.id)}
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        width: 25,
                        height: 25,
                        borderRadius: 16,
                        backgroundColor: 'white',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      hitSlop={8}
                    >
                      {heartLoadingId === product.id ? (
                        <ActivityIndicator color="#FFF" size="small" />
                      ) : (
                        <Heart
                          color={
                            favouritedIds.has(Number(product.id))
                              ? '#EF4444'
                              : '#000000'
                          }
                          filled={favouritedIds.has(Number(product.id))}
                          width={14}
                          height={14}
                        />
                      )}
                    </Pressable>

                    {hasDiscount && (
                      <View className="absolute top-2 left-2 bg-red-600 px-2 py-1 rounded-md">
                        <Text className="text-white text-xs font-semibold">
                          {product.discount_percent}% OFF
                        </Text>
                      </View>
                    )}
                  </View>

                  <View className="p-3">

                    <Text
                      className="text-gray-900 font-semibold text-sm"
                      numberOfLines={2}
                    >
                      {product.name}
                    </Text>

                    <Text
                      className="text-gray-500 text-xs mt-1"
                      numberOfLines={2}
                    >
                      {product.description}
                    </Text>

                    <View className="flex-row items-center mt-2">
                      <Text className="text-yellow-500 text-xs">
                        ⭐ 4.5
                      </Text>
                      <Text className="text-gray-400 text-xs ml-1">
                        (120)
                      </Text>
                    </View>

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

                    {/* Color Selector */}
                    <View className="flex-row items-center mt-3">
                      {colors.map((color) => (
                        <Pressable
                          key={color}
                          onPress={() => setSelectedColor(color)}
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 10,
                            backgroundColor: color,
                            marginRight: 8,
                            borderWidth: selectedColor === color ? 2 : 1,
                            borderColor:
                              selectedColor === color
                                ? primaryColor
                                : '#E5E7EB',
                          }}
                        />
                      ))}
                    </View>

                    {/* Cart Controls */}
                    {quantity > 0 ? (
                      <View
                        className="mt-3 flex-row items-center justify-between rounded-xl px-3 py-2"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <Pressable onPress={handleDecrease}>
                          <Text className="text-white text-lg font-bold">
                            −
                          </Text>
                        </Pressable>

                        {isLoading ? (
                          <ActivityIndicator color="#FFF" size="small" />
                        ) : (
                          <Text className="text-white font-semibold">
                            {quantity}
                          </Text>
                        )}

                        <Pressable onPress={handleIncrease}>
                          <Text className="text-white text-lg font-bold">
                            +
                          </Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        className="mt-3 py-2 rounded-xl items-center"
                        style={{ backgroundColor: primaryColor }}
                        onPress={() => addToCart(product.id, 1)}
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
                    )}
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
