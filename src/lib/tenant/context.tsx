import React, { createContext, useContext, useEffect, useState } from 'react';

import { getItem, setItem } from '@/lib/storage';
import type { TenantConfig, TenantInfo } from '@/types/config';

type TenantContextType = {
  currentTenant: TenantInfo | null;
  tenantConfig: TenantConfig | null;
  isLoading: boolean;
  error: Error | null;
  setTenant: (tenant: TenantInfo) => Promise<void>;
  loadTenantConfig: (tenantId: string) => Promise<void>;
  clearTenant: () => void;
};

const TenantContext = createContext<TenantContextType | undefined>(undefined);

const TENANT_STORAGE_KEY = 'current_tenant';
const TENANT_CONFIG_STORAGE_KEY = 'tenant_config';

type TenantProviderProps = {
  children: React.ReactNode;
};

export function TenantProvider({ children }: TenantProviderProps) {
  const [currentTenant, setCurrentTenant] = useState<TenantInfo | null>(null);
  const [tenantConfig, setTenantConfig] = useState<TenantConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function initializeTenant() {
      try {
        const stored = getItem<TenantInfo>(TENANT_STORAGE_KEY);
        if (stored) {
          setCurrentTenant(stored);
          await loadTenantConfig(stored.id);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to load tenant'));
      } finally {
        setIsLoading(false);
      }
    }

    initializeTenant();
  }, []);

  async function setTenant(tenant: TenantInfo) {
    try {
      setIsLoading(true);
      setError(null);
      await setItem(TENANT_STORAGE_KEY, tenant);
      setCurrentTenant(tenant);
      await loadTenantConfig(tenant.id);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to set tenant'));
      throw err;
    } finally {
      setIsLoading(false);
    }
  }

  async function loadTenantConfig(tenantId: string) {
    try {
      setIsLoading(true);
      setError(null);

      // Try to load from storage first
      const storedConfig = getItem<TenantConfig>(`${TENANT_CONFIG_STORAGE_KEY}_${tenantId}`);
      if (storedConfig) {
        setTenantConfig(storedConfig);
        setIsLoading(false);
        return;
      }

      // Fetch from API if tenant has configUrl
      const tenant = currentTenant || getItem<TenantInfo>(TENANT_STORAGE_KEY);
      if (tenant?.configUrl) {
        const response = await fetch(tenant.configUrl);
        if (!response.ok) {
          throw new Error(`Failed to fetch config: ${response.statusText}`);
        }
        const config: TenantConfig = await response.json();
        await setItem(`${TENANT_CONFIG_STORAGE_KEY}_${tenantId}`, config);
        setTenantConfig(config);
      } else {
        // If no configUrl and no stored config, try loading default
        const { loadDefaultConfig } = await import('./utils');
        const defaultConfig = await loadDefaultConfig();
        await setItem(`${TENANT_CONFIG_STORAGE_KEY}_${tenantId}`, defaultConfig);
        setTenantConfig(defaultConfig);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load tenant config'));
      // If API fails but we have stored config, keep using it
      if (!tenantConfig) {
        throw err;
      }
    } finally {
      setIsLoading(false);
    }
  }

  function clearTenant() {
    setCurrentTenant(null);
    setTenantConfig(null);
    setError(null);
  }

  return (
    <TenantContext.Provider
      value={{
        currentTenant,
        tenantConfig,
        isLoading,
        error,
        setTenant,
        loadTenantConfig,
        clearTenant,
      }}
    >
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
}

