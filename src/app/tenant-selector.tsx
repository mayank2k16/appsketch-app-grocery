import * as SplashScreen from 'expo-splash-screen';
import { Redirect, useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, ScrollView } from 'react-native';

import { Button, Text, View } from '@/components/ui';
import { useAuth } from '@/lib';
import { setItem } from '@/lib/storage';
import { useTenant } from '@/lib/tenant';
import { getDefaultTenant, loadDefaultConfig } from '@/lib/tenant/utils';

export default function TenantSelector() {
  const authStatus = useAuth.use.status();
  const { setTenant, isLoading, currentTenant, tenantConfig } = useTenant();
  const router = useRouter();
  const [isInitializing, setIsInitializing] = React.useState(false);
  const hasInitialized = React.useRef(false);

  // Only allow tenant-selector when authenticated; otherwise go to login
  if (authStatus !== 'signIn') {
    return <Redirect href="/login" />;
  }

  // Hide splash screen once component mounts
  React.useEffect(() => {
    const hideSplash = async () => {
      try {
        await SplashScreen.hideAsync();
      } catch (error) {
        // Ignore errors - splash screen might already be hidden
      }
    };
    // Hide splash immediately when component mounts
    hideSplash();
  }, []);

  // Auto-initialize default tenant on mount if none selected
  React.useEffect(() => {
    let isMounted = true;
    
    async function autoInitialize() {
      // Prevent multiple initializations
      if (hasInitialized.current) return;
      
      // Wait for tenant context to finish loading
      if (isLoading) {
        // Set a timeout to prevent infinite waiting
        setTimeout(() => {
          if (isMounted && isLoading) {
            console.warn('Tenant loading taking too long, proceeding anyway');
            hasInitialized.current = false;
          }
        }, 3000);
        return;
      }
      
      // If tenant already exists, redirect
      if (currentTenant && tenantConfig) {
        hasInitialized.current = true;
        if (isMounted) {
          router.replace('/storefront');
        }
        return;
      }
      
      // If no tenant and not initializing, auto-setup default
      if (!currentTenant && !isInitializing && isMounted) {
        hasInitialized.current = true;
        try {
          setIsInitializing(true);
          const defaultTenant = getDefaultTenant();
          const defaultConfig = await loadDefaultConfig();
          
          // Store config first
          await setItem(`tenant_config_${defaultTenant.id}`, defaultConfig);
          
          // Set tenant (this will trigger config load)
          await setTenant(defaultTenant);
          
          // Small delay to ensure state updates
          await new Promise((resolve) => setTimeout(resolve, 200));
          
          // Navigate to storefront
          if (isMounted) {
            router.replace('/storefront');
          }
        } catch (error) {
          console.error('Failed to auto-initialize tenant:', error);
          if (isMounted) {
            setIsInitializing(false);
            hasInitialized.current = false; // Allow retry on error
          }
        }
      }
    }
    
    autoInitialize();
    
    return () => {
      isMounted = false;
    };
  }, [isLoading, currentTenant, tenantConfig, isInitializing, setTenant, router]);

  async function handleSelectDefaultTenant() {
    try {
      setIsInitializing(true);
      const defaultTenant = getDefaultTenant();
      const defaultConfig = await loadDefaultConfig();
      
      // Store config first
      await setItem(`tenant_config_${defaultTenant.id}`, defaultConfig);
      
      // Set tenant (this will trigger config load)
      await setTenant(defaultTenant);
      
      // Navigate to storefront
      router.replace('/storefront');
    } catch (error) {
      console.error('Failed to initialize tenant:', error);
    } finally {
      setIsInitializing(false);
    }
  }

  // Show loading state, but with a timeout fallback
  const [showFallback, setShowFallback] = React.useState(false);
  
  React.useEffect(() => {
    if (isLoading || isInitializing) {
      const timer = setTimeout(() => {
        setShowFallback(true);
      }, 5000); // Show fallback after 5 seconds
      return () => clearTimeout(timer);
    } else {
      setShowFallback(false);
    }
  }, [isLoading, isInitializing]);

  if ((isLoading || isInitializing) && !showFallback) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" />
        <Text className="mt-4 text-gray-500">Loading storefront...</Text>
      </View>
    );
  }
  
  // Show fallback UI if loading takes too long
  if (showFallback && (isLoading || isInitializing)) {
    return (
      <ScrollView className="flex-1 bg-white">
        <View className="flex-1 items-center justify-center p-8">
          <Text className="text-xl font-bold mb-4 text-center">Loading taking longer than expected</Text>
          <Text className="text-base text-gray-600 mb-8 text-center">
            Please try selecting a store manually
          </Text>
          <Button
            label="Use Default E-commerce Store"
            onPress={handleSelectDefaultTenant}
            variant="default"
            className="w-full mb-4"
          />
        </View>
      </ScrollView>
    );
  }

  if (currentTenant && tenantConfig) {
    return <Redirect href="/storefront" />;
  }

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="flex-1 items-center justify-center p-8">
        <Text className="text-3xl font-bold mb-4 text-center">Select Store</Text>
        <Text className="text-base text-gray-600 mb-8 text-center">
          Choose a storefront to continue
        </Text>
        
        <Button
          label="Use Default E-commerce Store"
          onPress={handleSelectDefaultTenant}
          variant="default"
          className="w-full mb-4"
        />
        
        <Text className="text-sm text-gray-500 mt-8 text-center">
          More store options coming soon...
        </Text>
      </View>
    </ScrollView>
  );
}

