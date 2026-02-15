import * as React from 'react';
import { ScrollView } from 'react-native';

import { Footer } from '@/components/footer';
import { ConfigRenderer } from '@/lib/config-renderer/renderer';
import { useTenant } from '@/lib/tenant';

export default function ExploreScreen() {
  const { tenantConfig, isLoading } = useTenant();

  if (isLoading || !tenantConfig) {
    return null;
  }

  const exploreScreen = tenantConfig.screens.find((screen) => screen.route === '/explore');

  if (!exploreScreen) {
    return null;
  }

  return (
    <ScrollView className="flex-1 bg-white">
      <ConfigRenderer screenConfig={exploreScreen} />
      <Footer />
    </ScrollView>
  );
}
