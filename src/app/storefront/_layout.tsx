import { useFocusEffect } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as React from 'react';
import { AppState } from 'react-native';

import { getScreenNavConfig } from '@/lib/navigation';
import { useCart } from '@/lib/store/cart-store';
import { useTenant } from '@/lib/tenant';

function StorefrontCartHydrator() {
  const fetchCart = useCart((s) => s.fetchCart);

  // Fetch on mount - ensures cart is restored when storefront loads (e.g. after app reload)
  React.useEffect(() => {
    void fetchCart();
  }, [fetchCart]);

  useFocusEffect(
    React.useCallback(() => {
      void fetchCart();
    }, [fetchCart])
  );

  React.useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void fetchCart();
    });
    return () => sub.remove();
  }, [fetchCart]);

  return null;
}

export default function StorefrontLayout() {
  const { isLoading } = useTenant();

  if (isLoading) {
    return null;
  }

  const primaryColor = '#000';

  return (
    <>
      <StorefrontCartHydrator />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#fff' },
          headerTintColor: primaryColor,
          headerTitleStyle: { fontWeight: '600' },
        }}
      >
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="categories"
          options={{
            ...stackOptionsFromConfig('categories'),
          }}
        />
        <Stack.Screen
          name="[id]"
          options={{
            ...stackOptionsFromConfig('[id]'),
          }}
        />
        <Stack.Screen
          name="cart"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="checkout"
          options={{
            ...stackOptionsFromConfig('checkout'),
          }}
        />
        <Stack.Screen
          name="products"
          options={{
            ...stackOptionsFromConfig('products'),
          }}
        />
        <Stack.Screen
          name="terms"
          options={{
            ...stackOptionsFromConfig('terms'),
          }}
        />
        <Stack.Screen
          name="privacy"
          options={{
            ...stackOptionsFromConfig('privacy'),
          }}
        />
      </Stack>
    </>
  );
}

function stackOptionsFromConfig(routeName: string) {
  const config = getScreenNavConfig(routeName);
  return {
    title: config.title ?? routeName,
    headerShown: config.showHeader,
    headerTransparent: config.headerStyle === 'transparent',
  };
}
