import * as SplashScreen from 'expo-splash-screen';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { View, Image, Pressable, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { hydrateAuth, useAuth } from '@/lib';
import { useCart } from '@/lib/store/cart-store';


const { width } = Dimensions.get('window');
const SPLASH_DURATION_MS = 5000;

export default function FashionSplashScreen() {
  const router = useRouter();
  const status = useAuth.use.status();
  const fetchCart = useCart((state) => state.fetchCart);

  const [authChecked, setAuthChecked] = React.useState(false);

  // Animation values
  const fadeIn = useSharedValue(0);
  const slideUp = useSharedValue(40);

  // 1️⃣ Hydrate auth (UNCHANGED)
  React.useEffect(() => {
    hydrateAuth();
    setAuthChecked(true);
  }, []);

  // 2️⃣ Hide native splash (UNCHANGED)
  React.useEffect(() => {
    if (!authChecked) return;
    SplashScreen.hideAsync().catch(() => {});
  }, [authChecked]);

  // 3️⃣ Animations
  React.useEffect(() => {
    fadeIn.value = withTiming(1, {
      duration: 1000,
      easing: Easing.out(Easing.exp),
    });

    slideUp.value = withTiming(0, {
      duration: 1200,
      easing: Easing.out(Easing.exp),
    });
  }, []);

  // 4️⃣ Redirect (UNCHANGED)
  React.useEffect(() => {
    if (!authChecked) return;
  
    const initializeApp = async () => {
      if (status === 'signIn') {
        await fetchCart(); // 🔥 wait for cart hydration
      }
  
      setTimeout(() => {
        if (status === 'signIn') {
          router.replace('/tenant-selector');
        } else {
          router.replace('/login');
        }
      }, SPLASH_DURATION_MS);
    };
  
    initializeApp();
  }, [authChecked, status]);
  

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: fadeIn.value,
    transform: [{ translateY: slideUp.value }],
  }));

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: '#F8F6F2',
        paddingHorizontal: 20,
        paddingTop: 60,
      }}
    >
      {/* ===== IMAGE COLLAGE ===== */}
      <Animated.View
        style={[
          {
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 40,
          },
          animatedStyle,
        ]}
      >
        {/* Left Tall Image */}
        <Image
          source={{
            uri: 'https://cdn.appsketch.ai/phurti-cloudfront/imagestore/Screenshot_2026-02-18_at_5.16.03PM.png',
          }}
          style={{
            width: width * 0.42,
            height: 360,
            borderRadius: 24,
          }}
          resizeMode="cover"
        />

        {/* Right Column */}
        <View style={{ justifyContent: 'space-between' }}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e',
            }}
            style={{
              width: width * 0.42,
              height: 180,
              borderRadius: 24,
            }}
            resizeMode="cover"
          />

          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1519741497674-611481863552',
            }}
            style={{
              width: width * 0.42,
              height: 160,
              borderRadius: 24,
            }}
            resizeMode="cover"
          />
        </View>
      </Animated.View>

      {/* ===== HEADLINE SECTION ===== */}
      <Animated.View style={animatedStyle}>
        <Text
          style={{
            fontSize: 34,
            fontWeight: '700',
            textAlign: 'center',
            color: '#111111',
            lineHeight: 44,
          }}
        >
          Discover the Art of{'\n'}
          Dressing Well &{'\n'}
          Made Simple
        </Text>

        <Text
          style={{
            marginTop: 16,
            fontSize: 14,
            textAlign: 'center',
            color: '#6B7280',
            paddingHorizontal: 10,
            lineHeight: 22,
          }}
        >
          Explore curated styles that bring elegance and
          comfort to your everyday wear.
        </Text>
      </Animated.View>

      {/* ===== CTA SECTION ===== */}
      <Animated.View
        style={[
          {
            marginTop: 40,
          },
          animatedStyle,
        ]}
      >
        <Pressable
          style={{
            backgroundColor: '#111111',
            paddingVertical: 16,
            borderRadius: 30,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              color: '#FFFFFF',
              fontSize: 16,
              fontWeight: '600',
            }}
          >
            Get Started
          </Text>
        </Pressable>

        {/* <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 16 }}>
          <Text style={{ color: '#6B7280', fontSize: 14 }}>
            Already have account?{' '}
          </Text>
          <Text style={{ color: '#E76F51', fontWeight: '600', fontSize: 14 }}>
            Login
          </Text>
        </View> */}
      </Animated.View>
    </View>
  );
}
