import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, View as RNView } from 'react-native';

import { Image, Text, View } from '@/components/ui';

const PROMO_DATA = {
  featured: {
    id: 'featured-1',
    imageUrl: 'https://cdn.appsketch.ai/phurti-cloudfront/website_images/Gemini_Generated_Image_jf2lmjf2lmjf2lmj_1.png',
    badge: 'SHOW\nNOW',
    promoText: 'GET UP TO\n40% OFF',
    path: '/storefront/sale',
  },
  secondary: {
    id: 'secondary-1',
    imageUrl: 'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=400',
    path: '/storefront/new-arrivals',
  },
  tertiary: {
    id: 'tertiary-1',
    imageUrl: 'https://cdn.appsketch.ai/phurti-cloudfront/website_images/Gemini_Generated_Image_3pzwni3pzwni3pzw.png',
    path: '/storefront/collections',
    extraCount: 8,
  },
};

export function HomeRecentlyViewed() {
  const router = useRouter();

  const { featured, secondary, tertiary } = PROMO_DATA;

  return (
    <View className="mb-4 px-4">
      <RNView style={{ flexDirection: 'row', gap: 9, height: 200, marginTop:7}}>
        {/* Large featured tile */}
        <Pressable
          onPress={() => router.push(featured.path as never)}
          style={{ flex: 1.6, borderRadius: 16, overflow: 'hidden' }}
        >
          <Image
            source={{ uri: featured.imageUrl }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
          {/* Dark gradient overlay */}
          <RNView
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              height: '55%',
              backgroundColor: 'rgba(0,0,0,0.38)',
              justifyContent: 'flex-end',
              paddingBottom: 10,
              paddingLeft: 70,
              paddingRight: 10,
            }}
          >
            <Text
              style={{
                color: '#fff',
                fontWeight: '700',
                fontSize: 13,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              {featured.promoText}
            </Text>
          </RNView>
          {/* "SHOW NOW" badge */}
          <RNView
            style={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              backgroundColor: '#FF6B35',
              borderRadius: 24,
              width: 48,
              height: 48,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                color: '#fff',
                fontWeight: '800',
                fontSize: 9,
                textTransform: 'uppercase',
                letterSpacing: 0.4,
                textAlign: 'center',
              }}
            >
              {featured.badge}
            </Text>
          </RNView>
        </Pressable>

        {/* Right column with two stacked tiles */}
        <RNView style={{ flex: 1, gap: 6 }}>
          {/* Secondary tile */}
          <Pressable
            onPress={() => router.push(secondary.path as never)}
            style={{ flex: 1, borderRadius: 16, overflow: 'hidden' }}
          >
            <Image
              source={{ uri: secondary.imageUrl }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
          </Pressable>

          {/* Tertiary tile with extra count overlay */}
          <Pressable
            onPress={() => router.push(tertiary.path as never)}
            style={{ flex: 1, borderRadius: 16, overflow: 'hidden' }}
          >
            <Image
              source={{ uri: tertiary.imageUrl }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
            />
            <RNView
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0,0,0,0.45)',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: '#fff',
                  fontWeight: '800',
                  fontSize: 22,
                }}
              >
                {tertiary.extraCount}+
              </Text>
            </RNView>
          </Pressable>
        </RNView>
      </RNView>
    </View>
  );
}