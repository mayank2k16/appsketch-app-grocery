import { Tabs } from 'expo-router';
import * as React from 'react';

import { useTenant } from '@/lib/tenant';

// Import icons
import {
  Category as CategoryIcon,
  Cart as CartIcon,
  Feed as ShopIcon,
  Heart as HeartIcon,
  Home as HomeIcon,
  Search as SearchIcon,
  User as UserIcon,
} from '@/components/ui/icons';

export default function StorefrontLayout() {
  const { tenantConfig, isLoading } = useTenant();

  if (isLoading || !tenantConfig) {
    return null;
  }

  const navigationType = tenantConfig.navigation.type;

  // Render tabs navigation if configured. Exclude product/explore and cart from tab bar (moved to menu).
    const tabItems = tenantConfig.navigation.items.filter(
      (item) =>
        item.route !== '/explore' &&
        item.route !== '/cart' &&
        item.icon !== 'cart' &&
        item.icon !== 'shop' &&
        item.icon !== 'products'
    );
  if (navigationType === 'tabs') {
    return (
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: tenantConfig.theme.colors.primary,
          tabBarInactiveTintColor: tenantConfig.theme.colors.textSecondary,
        }}
      >
        {tabItems.map((item) => {
          // Map route to screen name
          const screenName = item.route === '/' ? 'index' : item.route.replace('/', '');
          
          // Get icon component
          let IconComponent = HomeIcon;
          if (item.icon === 'shop' || item.icon === 'products') {
            IconComponent = ShopIcon;
          } else if (item.icon === 'cart') {
            IconComponent = CartIcon;
          } else if (item.icon === 'category' || item.icon === 'categories') {
            IconComponent = CategoryIcon;
          } else if (item.icon === 'search' || item.icon === 'explore') {
            IconComponent = SearchIcon;
          } else if (item.icon === 'heart' || item.icon === 'wishlist') {
            IconComponent = HeartIcon;
          } else if (item.icon === 'user' || item.icon === 'profile') {
            IconComponent = UserIcon;
          }

          return (
            <Tabs.Screen
              key={item.id}
              name={screenName}
              options={{
                title: item.label,
                tabBarIcon: ({ color }) => <IconComponent color={color} />,
                headerShown: false,
              }}
            />
          );
        })}
        {/* Hidden routes (accessible from drawer menu) */}
        <Tabs.Screen
          name="explore"
          options={{
            href: null,
            headerShown: true,
            title: 'Products',
          }}
        />
        <Tabs.Screen
          name="cart"
          options={{
            href: null,
            headerShown: false,
            title: 'Cart',
          }}
        />
        <Tabs.Screen
          name="categories"
          options={{
            href: null,
            headerShown: false,
            title: 'Categories',
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            href: null,
            headerShown: true,
            title: 'Profile',
          }}
        />
        <Tabs.Screen
          name="terms"
          options={{
            href: null,
            headerShown: true,
            title: 'Terms & Conditions',
          }}
        />
        <Tabs.Screen
          name="privacy"
          options={{
            href: null,
            headerShown: true,
            title: 'Privacy Policy',
          }}
        />
        <Tabs.Screen
          name="checkout"
          options={{
            href: null,
            headerShown: true,
            title: 'Checkout',
          }}
        />
        <Tabs.Screen
          name="[id]"
          options={{
            href: null,
            headerShown: false,
            title: 'Product Details',
          }}
        />
      </Tabs>
    );
  }

  // For stack navigation, use Stack (handled by parent)
  return null;
}
