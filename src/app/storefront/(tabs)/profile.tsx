import * as React from 'react';
import { ScrollView } from 'react-native';

import { Footer } from '@/components/footer';
import { ConfigRenderer } from '@/lib/config-renderer/renderer';
import { useTenant } from '@/lib/tenant';

export default function ProfileScreen() {
  const { tenantConfig, isLoading } = useTenant();

  if (isLoading || !tenantConfig) {
    return null;
  }

  const profileScreen = tenantConfig.screens.find(
    (screen) => screen.route === '/profile'
  );

  if (!profileScreen) {
    return null;
  }

  return (
    <ScrollView className="flex-1 bg-white">
      <ConfigRenderer screenConfig={profileScreen} />
      <Footer />
    </ScrollView>
  );
}
