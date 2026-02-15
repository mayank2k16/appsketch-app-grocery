import * as React from 'react';
import { Pressable, ScrollView } from 'react-native';

import { Footer } from '@/components/footer';
import { Button, Text, View } from '@/components/ui';
import { ConfigRenderer } from '@/lib/config-renderer/renderer';
import { useTenant } from '@/lib/tenant';

export default function CategoriesScreen() {
  const { tenantConfig, isLoading } = useTenant();

  if (isLoading || !tenantConfig) {
    return null;
  }

  const categoriesScreen = tenantConfig.screens.find((screen) => screen.route === '/categories');

  if (!categoriesScreen) {
    return (
      <View className="flex-1 items-center justify-center">
        <Text className="text-gray-500">Categories screen not found</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      {/* Sticky Filter Bar */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
        <Text className="text-lg font-bold">All Products</Text>
        <View className="flex-row">
          <Pressable className="mr-4">
            <Text className="text-sm text-gray-600">Filter</Text>
          </Pressable>
          <Pressable>
            <Text className="text-sm text-gray-600">Sort</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView className="flex-1">
        <ConfigRenderer screenConfig={categoriesScreen} />
        <Footer />
      </ScrollView>
    </View>
  );
}
