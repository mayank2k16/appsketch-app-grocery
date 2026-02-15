import { useRouter } from 'expo-router';
import * as React from 'react';
import { Modal, Pressable, ScrollView } from 'react-native';

import { Text, View } from '@/components/ui';
import {
  Cart as CartIcon,
  Category as CategoryIcon,
  Feed as ProductsIcon,
  Settings as SettingsIcon,
  User as UserIcon,
} from '@/components/ui/icons';
import { signOut } from '@/lib/auth';

type DrawerMenuProps = {
  visible: boolean;
  onClose: () => void;
};

export function DrawerMenu({ visible, onClose }: DrawerMenuProps) {
  const router = useRouter();

  const menuItems = [
    {
      id: 'profile',
      label: 'Profile',
      icon: UserIcon,
      route: '/storefront/profile',
    },
    {
      id: 'products',
      label: 'Products',
      icon: ProductsIcon,
      route: '/storefront/explore',
    },
    {
      id: 'cart',
      label: 'Cart',
      icon: CartIcon,
      route: '/storefront/cart',
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: CategoryIcon,
      route: '/storefront/categories',
    },
    {
      id: 'terms',
      label: 'Terms & Conditions',
      icon: SettingsIcon,
      route: '/storefront/terms',
    },
    {
      id: 'privacy',
      label: 'Privacy Policy',
      icon: SettingsIcon,
      route: '/storefront/privacy',
    },
  ];

  function handlePress(route: string) {
    onClose();
    router.push(route as never);
  }

  function handleLogout() {
    onClose();
    signOut();
    router.replace('/login');
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable className="flex-1" onPress={onClose}>
        <View className="flex-1 bg-black/50" />
      </Pressable>
      <View className="absolute right-0 top-0 bottom-0 w-64 bg-white shadow-lg">
        <View className="p-6 border-b border-gray-200">
          <Text className="text-2xl font-bold">Menu</Text>
        </View>
        <ScrollView className="flex-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.id}
                onPress={() => handlePress(item.route)}
                className="flex-row items-center p-4 border-b border-gray-100"
              >
                <Icon color="#111827" size={20} />
                <Text className="ml-4 text-base">{item.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={handleLogout}
            className="flex-row items-center p-4 border-b border-gray-100 mt-2"
          >
            <SettingsIcon color="#111827" width={20} height={20} />
            <Text className="ml-4 text-base text-red-600 font-medium">Log out</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

