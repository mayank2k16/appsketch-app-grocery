import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui';
import type { OrderStatusCounts } from '@/api/home';

type HomeOrdersProps = {
  counts: OrderStatusCounts | undefined;
  primaryColor?: string;
};

const TABS = [
  { key: 'toPay' as const, label: 'To Pay' },
  { key: 'toReceive' as const, label: 'To Receive', showDot: true },
  { key: 'toReview' as const, label: 'To Review' },
] as const;

export function HomeOrders({ counts, primaryColor = '#2563EB' }: HomeOrdersProps) {
  const router = useRouter();

  return (
    <View className="mb-4">
      <Text className="text-lg font-semibold text-gray-900 px-4 mb-3">My Orders</Text>
      <View className="flex-row px-4 gap-2">
        {TABS.map(({ key, label, showDot }) => {
          const count = counts?.[key] ?? 0;
          const hasDot = showDot && count > 0;
          return (
            <Pressable
              key={key}
              onPress={() => router.push('/storefront/cart' as never)}
              className="flex-row items-center rounded-full border border-gray-200 px-4 py-2"
            >
              {hasDot && (
                <View className="w-2 h-2 rounded-full bg-green-500 mr-2" />
              )}
              <Text className="text-gray-700 font-medium">{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
