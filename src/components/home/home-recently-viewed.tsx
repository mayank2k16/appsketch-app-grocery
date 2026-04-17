import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, View as RNView, StyleSheet } from 'react-native';

import { Image, Text, View } from '@/components/ui';

const BANNERS = {
  featured: {
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600',
    badge: 'SHOP\nNOW',
    promoTitle: 'FRESH DEALS',
    promoSub: 'Up to 40% off',
    path: '/storefront/categories',
  },
  secondary: {
    imageUrl: 'https://images.unsplash.com/photo-1546548970-71785318a17b?w=400',
    label: 'Fresh Fruits',
    path: '/storefront/categories',
  },
  tertiary: {
    imageUrl: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=400',
    label: 'Daily Essentials',
    extraText: '50+',
    path: '/storefront/categories',
  },
};

export function HomeRecentlyViewed() {
  const router = useRouter();
  const { featured, secondary, tertiary } = BANNERS;

  return (
    <View className="mb-4 px-4">
      <RNView style={s.row}>

        {/* ── Large featured tile ── */}
        <Pressable
          onPress={() => router.push(featured.path as never)}
          style={s.featuredTile}
        >
          <Image source={{ uri: featured.imageUrl }} style={StyleSheet.absoluteFillObject} contentFit="cover" />

          {/* Gradient overlay */}
          <RNView style={s.overlay}>
            <Text style={s.promoTitle}>{featured.promoTitle}</Text>
            <Text style={s.promoSub}>{featured.promoSub}</Text>
          </RNView>

          {/* Round badge */}
          <RNView style={s.badge}>
            <Text style={s.badgeTxt}>{featured.badge}</Text>
          </RNView>
        </Pressable>

        {/* ── Right column ── */}
        <RNView style={s.rightCol}>

          {/* Fresh Fruits tile */}
          <Pressable
            onPress={() => router.push(secondary.path as never)}
            style={s.smallTile}
          >
            <Image source={{ uri: secondary.imageUrl }} style={StyleSheet.absoluteFillObject} contentFit="cover" />
            <RNView style={s.smallOverlay}>
              <Text style={s.smallLabel}>{secondary.label}</Text>
            </RNView>
          </Pressable>

          {/* Daily Essentials tile */}
          <Pressable
            onPress={() => router.push(tertiary.path as never)}
            style={s.smallTile}
          >
            <Image source={{ uri: tertiary.imageUrl }} style={StyleSheet.absoluteFillObject} contentFit="cover" />
            <RNView style={s.darkOverlay}>
              <Text style={s.extraCount}>{tertiary.extraText}</Text>
              <Text style={s.extraLabel}>{tertiary.label}</Text>
            </RNView>
          </Pressable>

        </RNView>
      </RNView>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 9, height: 210, marginTop: 8 },

  featuredTile: { flex: 1.6, borderRadius: 18, overflow: 'hidden', position: 'relative' },
  overlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%',
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    paddingBottom: 12, paddingLeft: 60, paddingRight: 10,
  },
  promoTitle: { color: '#fff', fontWeight: '800', fontSize: 14, letterSpacing: 0.6, textTransform: 'uppercase' },
  promoSub:   { color: '#FDE68A', fontWeight: '600', fontSize: 11, marginTop: 1 },

  badge: {
    position: 'absolute', bottom: 12, left: 10,
    backgroundColor: '#16A34A',
    borderRadius: 28, width: 52, height: 52,
    justifyContent: 'center', alignItems: 'center',
  },
  badgeTxt: { color: '#fff', fontWeight: '800', fontSize: 9, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.4 },

  rightCol: { flex: 1, gap: 8 },

  smallTile: { flex: 1, borderRadius: 16, overflow: 'hidden', position: 'relative' },
  smallOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.38)',
    paddingVertical: 7, paddingHorizontal: 8,
  },
  smallLabel: { color: '#fff', fontWeight: '700', fontSize: 11 },

  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'center', alignItems: 'center',
  },
  extraCount: { color: '#fff', fontWeight: '900', fontSize: 26 },
  extraLabel: { color: '#fff', fontWeight: '600', fontSize: 10, marginTop: 2, textAlign: 'center' },
});
