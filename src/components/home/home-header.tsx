import { useRouter } from 'expo-router';
import * as React from 'react';
import {
  Pressable,
  View,
  StyleSheet,
} from 'react-native';
import { Image, Text } from '@/components/ui';
import { Cart, Settings } from '@/components/ui/icons';
import { useCart } from '@/lib/store/cart-store';
import { Ionicons } from '@expo/vector-icons';

type Props = {
  user?: any;
  primaryColor?: string;
  onMenuPress?: () => void;
  showBackButton?: boolean;
  onBackPress?: () => void;
};

export function HomeHeader({
  user,
  primaryColor = '#111',
  onMenuPress,
  showBackButton = false,
  onBackPress,
}: Props) {
  const router = useRouter();
  const { totalItems } = useCart();

  return (
    <View style={s.wrapper}>
      {/* ── Floating Pill ── */}
      <View style={s.pill}>
        {/* Logo / back */}
        <Pressable
          onPress={showBackButton ? onBackPress : () => router.push('/storefront')}
          style={s.logoWrap}
        >
          {showBackButton ? (
            <Ionicons name="chevron-back" size={24} color="#111" />
          ) : (
            <Image
              source={{ uri: 'https://appsketch-prod-1.s3.amazonaws.com/phurti-cloudfront/website_images/Screenshot_2025-11-20_at_12.06.57_AM_V2hcfON.png' }}
              style={{ width: 78, height: 22 }}
              contentFit="contain"
            />
          )}
        </Pressable>

        <View style={s.divider} />

        {/* Search — tappable pill → navigate to explore */}
        <Pressable
          style={s.searchBtn}
          onPress={() => router.navigate('/storefront/explore')}
        >
          <Ionicons name="search" size={16} color="#9CA3AF" />
          <Text style={s.searchPlaceholder}>Search products...</Text>
        </Pressable>

        <View style={s.divider} />

        {/* Cart */}
        <Pressable onPress={() => router.push('/storefront/cart')} style={s.iconBtn}>
          <Cart color="#111" size={22} />
          {totalItems > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeTxt}>{totalItems}</Text>
            </View>
          )}
        </Pressable>

        {/* Settings */}
        <Pressable onPress={onMenuPress} style={[s.iconBtn, { marginLeft: 8 }]}>
          <Settings color="#111" width={22} height={22} />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrapper: {
    paddingTop: 50,
    paddingHorizontal: 12,
    paddingBottom: 8,
    backgroundColor: 'transparent',
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 50,
    paddingHorizontal: 16,
    paddingVertical: 17,   // ~25% taller than original 11
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 18,
    elevation: 8,
  },
  logoWrap: { paddingRight: 2 },
  divider: { width: 1, height: 22, backgroundColor: '#E5E7EB', marginHorizontal: 10 },
  searchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  searchPlaceholder: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  iconBtn: { position: 'relative' },
  badge: {
    position: 'absolute',
    top: -7,
    right: -9,
    backgroundColor: '#EF4444',
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeTxt: { color: '#fff', fontSize: 9, fontWeight: '700' },
});
