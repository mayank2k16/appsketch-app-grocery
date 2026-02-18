import * as React from 'react';
import { useRouter } from 'expo-router';

import { Button, Text, View } from '@/components/ui';
import { ConfigRenderer } from '@/lib/config-renderer/renderer';
import { useCart as useCart } from '@/lib/store/cart-store';
import { useTenant } from '@/lib/tenant';

export default function CartScreen() {
  const { tenantConfig, isLoading } = useTenant();
  const { items, getTotal } = useCart();
  const router = useRouter();

  if (isLoading || !tenantConfig) {
    return null;
  }

  const cartScreen = tenantConfig.screens.find((screen) => screen.route === '/cart');

  if (!cartScreen) {
    return null;
  }

  // Add checkout button if cart has items
  const hasItems = items.length > 0;

  return (
    <View className="flex-1">
      <ConfigRenderer screenConfig={cartScreen} />
      {hasItems && (
        <View className="p-4 border-t border-gray-200 bg-white">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold">Total</Text>
            <Text className="text-2xl font-bold" style={{ color: tenantConfig.theme.colors.primary }}>
              ${getTotal().toFixed(2)}
            </Text>
          </View>
          <Button
            label="Proceed to Checkout"
            onPress={() => router.push('/storefront/checkout')}
            variant="default"
            className="w-full"
          />
        </View>
      )}
    </View>
  );
}
