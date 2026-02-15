import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, View } from 'react-native';

import { Image, Text } from '@/components/ui';
import { Cart, Settings } from '@/components/ui/icons';
import type { UserProfile } from '@/api/home';

type HomeHeaderProps = {
  user: UserProfile | undefined;
  primaryColor?: string;
  onMenuPress?: () => void;
};

export function HomeHeader({
  user,
  primaryColor = '#2563EB',
  onMenuPress,
}: HomeHeaderProps) {
  const router = useRouter();

  return (
    <View className="flex-row items-center justify-between px-4 pt-12 pb-4 bg-white border-b border-gray-200">
      <View className="flex-row items-center flex-1">
        <Pressable onPress={() => router.push('/storefront/profile')} className="mr-3">
          <Image
            source={{ uri: user?.profilePictureUrl }}
            style={{ width: 40, height: 40, borderRadius: 20 }}
            contentFit="cover"
          />
        </Pressable>
        <Pressable
          onPress={() => {}}
          className="rounded-xl px-4 py-2"
          style={{ backgroundColor: primaryColor }}
        >
          <Text className="text-white font-semibold text-sm">My Activity</Text>
        </Pressable>
      </View>
      <View className="flex-row items-center">
        <Pressable onPress={() => router.push('/storefront/cart')} className="p-2 mr-1">
          <Cart color="#111827" size={22} />
        </Pressable>
        <Pressable className="p-2 relative mr-1">
          <View className="w-2 h-2 rounded-full absolute top-1.5 right-1.5 bg-blue-500 z-10" />
          <View className="w-5 h-5 rounded-full border border-gray-300 items-center justify-center">
            <View className="w-3 h-0.5 bg-gray-600" />
            <View className="w-3 h-0.5 bg-gray-600 mt-0.5" />
            <View className="w-3 h-0.5 bg-gray-600 mt-0.5" />
          </View>
        </Pressable>
        {onMenuPress ? (
          <Pressable onPress={onMenuPress} className="p-2">
            <Settings color="#111827" width={22} height={22} />
          </Pressable>
        ) : (
          <Pressable onPress={() => {}} className="p-2">
            <Settings color="#111827" width={22} height={22} />
          </Pressable>
        )}
      </View>
    </View>
  );
}
