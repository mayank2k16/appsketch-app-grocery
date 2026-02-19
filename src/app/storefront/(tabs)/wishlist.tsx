import * as React from 'react';
import { ScrollView } from 'react-native';

import { Footer } from '@/components/footer';
import { ConfigRenderer } from '@/lib/config-renderer/renderer';
import { useTenant } from '@/lib/tenant';

export default function WishlistScreen() {
  const { tenantConfig, isLoading } = useTenant();

  if (isLoading || !tenantConfig) {
    return null;
  }

  const wishlistScreen = tenantConfig.screens.find(
    (screen) => screen.route === '/wishlist'
  );

  if (!wishlistScreen) {
    return null;
  }

  return (
    <ScrollView className="flex-1 bg-white">
      <ConfigRenderer screenConfig={wishlistScreen} />
      <Footer />
    </ScrollView>
  );
}
