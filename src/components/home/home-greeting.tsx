import * as React from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui';
import type { UserProfile } from '@/api/home';

type HomeGreetingProps = {
  user: UserProfile | undefined;
};

export function HomeGreeting({ user }: HomeGreetingProps) {
  const name = user?.firstName ?? 'Guest';
  return (
    <View className="px-4 pt-4 pb-2">
      <Text className="text-2xl font-bold text-gray-900">Hello, {name}!</Text>
    </View>
  );
}
