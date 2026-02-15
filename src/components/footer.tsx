import * as React from 'react';
import { Pressable } from 'react-native';

import { Text, View } from '@/components/ui';
import { useTenant } from '@/lib/tenant';

export function Footer() {
  const { tenantConfig } = useTenant();
  const currentYear = new Date().getFullYear();

  return (
    <View className="bg-gray-50 border-t border-gray-200 py-6 px-4">
      <View className="items-center mb-4">
        <Text className="text-lg font-bold mb-2">{tenantConfig?.name || 'Store'}</Text>
        <Text className="text-sm text-gray-600 text-center">
          Premium fashion for everyone
        </Text>
      </View>
      <View className="flex-row justify-center mb-4">
        <Pressable onPress={() => {}} className="mx-2">
          <Text className="text-sm text-gray-600">About</Text>
        </Pressable>
        <Pressable onPress={() => {}} className="mx-2">
          <Text className="text-sm text-gray-600">Contact</Text>
        </Pressable>
        <Pressable onPress={() => {}} className="mx-2">
          <Text className="text-sm text-gray-600">Support</Text>
        </Pressable>
      </View>
      <Text className="text-xs text-gray-500 text-center">
        © {currentYear} {tenantConfig?.name || 'Store'}. All rights reserved.
      </Text>
    </View>
  );
}

