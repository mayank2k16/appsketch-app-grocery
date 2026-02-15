import * as SplashScreen from 'expo-splash-screen';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui';
import { hydrateAuth, useAuth } from '@/lib';

const FASHION_PRIMARY = '#2563EB';
const SPLASH_DURATION_MS = 2000;

export default function FashionSplashScreen() {
  const router = useRouter();
  const status = useAuth.use.status();
  const [authChecked, setAuthChecked] = React.useState(false);

  // 1. Hydrate auth from storage on mount so we know if user is signed in
  React.useEffect(() => {
    hydrateAuth();
    setAuthChecked(true);
  }, []);

  // 2. Hide native splash once we've checked auth
  React.useEffect(() => {
    if (!authChecked) return;
    const hideNative = async () => {
      try {
        await SplashScreen.hideAsync();
      } catch {
        // ignore
      }
    };
    hideNative();
  }, [authChecked]);

  // 3. After splash duration: if authenticated -> home (tenant-selector then storefront), else -> login
  React.useEffect(() => {
    if (!authChecked) return;

    const timer = setTimeout(() => {
      if (status === 'signIn') {
        router.replace('/tenant-selector');
      } else {
        router.replace('/login');
      }
    }, SPLASH_DURATION_MS);

    return () => clearTimeout(timer);
  }, [authChecked, status, router]);

  return (
    <View
      className="flex-1 items-center justify-center bg-white"
      style={{ backgroundColor: '#FFFFFF' }}
    >
      <Text
        className="text-5xl font-bold tracking-wide"
        style={{ color: FASHION_PRIMARY }}
      >
        Fashion
      </Text>
    </View>
  );
}
