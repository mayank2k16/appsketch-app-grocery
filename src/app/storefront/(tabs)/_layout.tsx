import { Tabs } from 'expo-router';
import * as React from 'react';

import {
  Heart as HeartIcon,
  Home as HomeIcon,
  Search as SearchIcon,
  User as UserIcon,
} from '@/components/ui/icons';
import { useTenant } from '@/lib/tenant';

export default function TabsLayout() {
  const { isLoading } = useTenant();

  if (isLoading) {
    return null;
  }

  const primaryColor = '#000';
  const inactiveColor = '#888';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: primaryColor,
        tabBarInactiveTintColor: inactiveColor,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <HomeIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Explore',
          tabBarIcon: ({ color }) => <SearchIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Wishlist',
          tabBarIcon: ({ color }) => <HeartIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <UserIcon color={color} />,
        }}
      />
    </Tabs>
  );
}
