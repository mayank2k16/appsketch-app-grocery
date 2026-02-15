import * as React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { Button, Image, Text, View } from '@/components/ui';
import { useCart } from '@/lib/store/cart-store';
import { useTenant } from '@/lib/tenant';

// Sample product data - in real app, this would come from API/state
const PRODUCTS: Record<string, { id: string; title: string; price: number; image: string; description: string }> = {
  '1': {
    id: '1',
    title: 'Classic White T-Shirt',
    price: 29.99,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400',
    description: 'A comfortable and stylish white t-shirt made from 100% organic cotton. Perfect for everyday wear.',
  },
  '2': {
    id: '2',
    title: 'Blue Denim Jeans',
    price: 79.99,
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=400',
    description: 'Classic blue denim jeans with a perfect fit. Made from premium denim fabric.',
  },
  '3': {
    id: '3',
    title: 'Black Leather Jacket',
    price: 199.99,
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400',
    description: 'Premium black leather jacket with a timeless design. Perfect for any occasion.',
  },
  '4': {
    id: '4',
    title: 'Red Sneakers',
    price: 89.99,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400',
    description: 'Stylish red sneakers with comfortable cushioning. Great for sports and casual wear.',
  },
  '5': {
    id: '5',
    title: 'Green Backpack',
    price: 59.99,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400',
    description: 'Durable green backpack with multiple compartments. Perfect for travel and daily use.',
  },
  '6': {
    id: '6',
    title: 'Silver Watch',
    price: 149.99,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    description: 'Elegant silver watch with a modern design. Water-resistant and durable.',
  },
};

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tenantConfig } = useTenant();
  const { addToCart } = useCart();

  const product = id ? PRODUCTS[id] : null;

  if (!product || !tenantConfig) {
    return (
      <View className="flex-1 items-center justify-center">
        <Text className="text-gray-500">Product not found</Text>
      </View>
    );
  }

  function handleAddToCart() {
    addToCart({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.image,
      quantity: 1,
    });
  }

  return (
    <ScrollView className="flex-1 bg-white">
      <Image
        source={{ uri: product.image }}
        style={{ width: '100%', height: 400 }}
        contentFit="cover"
      />
      <View className="p-6">
        <Text className="text-3xl font-bold mb-2">{product.title}</Text>
        <Text
          className="text-3xl font-bold mb-4"
          style={{ color: tenantConfig.theme.colors.primary }}
        >
          ${product.price.toFixed(2)}
        </Text>
        <Text className="text-base text-gray-600 mb-6 leading-6">{product.description}</Text>
        
        <View className="border-t border-gray-200 pt-6">
          <Button
            label="Add to Cart"
            onPress={handleAddToCart}
            variant="default"
            className="w-full"
          />
        </View>
      </View>
    </ScrollView>
  );
}

