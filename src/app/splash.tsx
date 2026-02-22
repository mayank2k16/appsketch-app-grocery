import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as React from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import ReAnimated, {
  Easing as REasing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { hydrateAuth, useAuth } from '@/lib';
import { useCart } from '@/lib/store/cart-store';
import { useTenant } from '@/lib/tenant';

const { width, height } = Dimensions.get('window');
const SPLASH_DURATION_MS = 2500;

const GAP = 5;
const COL_W = (width - GAP * 4) / 3;
const IMG_H = 190;
const TILE_H = IMG_H + GAP;

const ALL_IMAGES = [
  'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&q=80',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400&q=80',
  'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=400&q=80',
  'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=400&q=80',
  'https://images.unsplash.com/photo-1488161628813-04466f872be2?w=400&q=80',
  'https://femina.wwmindia.com/content/2020/apr/fashionsilde-011588243743.jpg',
  'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=400&q=80',
  'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?w=400&q=80',
  'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=400&q=80',
  'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=400&q=80',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80',
  'https://images.unsplash.com/photo-1549062573-edc78a53ffa6?w=400&q=80',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&q=80',
  'https://images.unsplash.com/photo-1550614000-4895a10e1bfd?w=400&q=80',
  'https://images.unsplash.com/photo-1519741497674-611481863552?w=400&q=80',
  'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=400&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
  'https://images.unsplash.com/photo-1550639525-c97d455acf70?w=400&q=80',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=400&q=80',
  'https://images.unsplash.com/photo-1521577352947-9bb58764b69a?w=400&q=80',
  'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&q=80',
];

function makeColImgs(start: number, count = 8): string[] {
  const base = Array.from(
    { length: count },
    (_, i) => ALL_IMAGES[(start + i) % ALL_IMAGES.length]
  );
  return [...base, ...base, ...base];
}

const COL_DATA = [
  { imgs: makeColImgs(0), goDown: true, speed: 14 },
  { imgs: makeColImgs(7), goDown: false, speed: 11 },
  { imgs: makeColImgs(14), goDown: true, speed: 16 },
];

function ScrollColumn({
  imgs,
  goDown,
  speed,
}: {
  imgs: string[];
  goDown: boolean;
  speed: number;
}) {
  const pageH = (imgs.length / 3) * TILE_H;
  const anim = React.useRef(new Animated.Value(goDown ? 0 : -pageH)).current;

  React.useEffect(() => {
    const dur = (pageH / Math.max(speed, 1)) * 1000;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      anim.setValue(goDown ? 0 : -pageH);
      Animated.timing(anim, {
        toValue: goDown ? -pageH : 0,
        duration: dur,
        easing: Easing.linear,
        useNativeDriver: true,
        isInteraction: false,
      }).start(({ finished }) => {
        if (finished) loop();
      });
    };
    loop();
    return () => {
      alive = false;
      anim.stopAnimation();
    };
  }, []);

  return (
    <View style={{ width: COL_W, height: height, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY: anim }] }}>
        {imgs.map((uri, i) => (
          <Image
            key={i}
            source={{ uri }}
            style={{
              width: COL_W,
              height: IMG_H,
              marginBottom: GAP,
              borderRadius: 6,
              backgroundColor: '#111',
            }}
            resizeMode="cover"
          />
        ))}
      </Animated.View>
    </View>
  );
}

export default function FashionSplashScreen() {
  const router = useRouter();
  const status = useAuth.use.status();
  const fetchCart = useCart((s) => s.fetchCart);
  const { fetchAndSetTenant, tenantData } = useTenant();

  const [authChecked, setAuthChecked] = React.useState(false);
  const [tenantFetched, setTenantFetched] = React.useState(false);
  const navigated = React.useRef(false);

  const brandOp = useSharedValue(0);
  const brandTY = useSharedValue(20);
  const btnOp = useSharedValue(0);
  const btnTY = useSharedValue(16);

  React.useEffect(() => {
    hydrateAuth();
    setAuthChecked(true);
  }, []);

  React.useEffect(() => {
    if (!authChecked) return;
    SplashScreen.hideAsync().catch(() => {});
  }, [authChecked]);

  React.useEffect(() => {
    brandOp.value = withDelay(
      500,
      withTiming(1, { duration: 900, easing: REasing.out(REasing.exp) })
    );
    brandTY.value = withDelay(
      500,
      withTiming(0, { duration: 900, easing: REasing.out(REasing.exp) })
    );
    btnOp.value = withDelay(
      1100,
      withTiming(1, { duration: 700, easing: REasing.out(REasing.exp) })
    );
    btnTY.value = withDelay(
      1100,
      withTiming(0, { duration: 700, easing: REasing.out(REasing.exp) })
    );
  }, []);

  React.useEffect(() => {
    if (!authChecked) return;

    let alive = true;

    (async () => {
      try {
        await fetchAndSetTenant();
      } catch (error) {
        console.warn('Failed to fetch tenant, using cached data:', error);
      }

      if (alive) {
        setTenantFetched(true);
      }
    })();

    return () => {
      alive = false;
    };
  }, [authChecked]);

  React.useEffect(() => {
    if (!authChecked || !tenantFetched) return;

    let alive = true;

    (async () => {
      if (status === 'signIn') {
        try {
          await fetchCart?.();
        } catch {}
      }

      setTimeout(() => {
        if (alive && !navigated.current) {
          doNavigate();
        }
      }, SPLASH_DURATION_MS);
    })();

    return () => {
      alive = false;
    };
  }, [authChecked, tenantFetched, status]);

  const doNavigate = () => {
    if (navigated.current) return;
    navigated.current = true;

    if (status === 'signIn') {
      router.replace('/storefront');
    } else {
      router.replace('/login');
    }
  };

  const brandStyle = useAnimatedStyle(() => ({
    opacity: brandOp.value,
    transform: [{ translateY: brandTY.value }],
  }));
  const btnStyle = useAnimatedStyle(() => ({
    opacity: btnOp.value,
    transform: [{ translateY: btnTY.value }],
  }));

  const displayName = tenantData?.title || 'Flamingo';
  const displayTagline = tenantData?.description
    ? tenantData.description.substring(0, 50) +
      (tenantData.description.length > 50 ? '...' : '')
    : 'Best Fashion Shopping App';

  return (
    <View style={styles.screen}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="light-content"
      />

      <View style={styles.bgCols}>
        <View style={{ width: GAP }} />
        {COL_DATA.map((c, i) => (
          <React.Fragment key={i}>
            <ScrollColumn imgs={c.imgs} goDown={c.goDown} speed={c.speed} />
            <View style={{ width: GAP }} />
          </React.Fragment>
        ))}
      </View>

      <View style={styles.scrim} />

      <View style={styles.fg}>
        <View style={{ flex: 1 }} />

        <ReAnimated.View style={[styles.brandWrap, brandStyle]}>
          <Text style={styles.brandName}>{displayName}</Text>
          <Text style={styles.brandTagline}>{displayTagline}</Text>
        </ReAnimated.View>

        <View style={{ flex: 1 }} />

        <ReAnimated.View style={[styles.btnWrap, btnStyle]}>
          <Pressable
            onPress={doNavigate}
            style={({ pressed }) => [styles.btn, pressed && styles.btnPressed]}
          >
            {/* Button content hidden */}
          </Pressable>
        </ReAnimated.View>

        <View style={{ height: Platform.OS === 'ios' ? 44 : 24 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },

  bgCols: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    overflow: 'hidden',
  },

  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },

  fg: {
    flex: 1,
    flexDirection: 'column',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
  },

  brandWrap: {
    alignItems: 'center',
  },
  brandName: {
    fontSize: 48,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    letterSpacing: 1.2,
    lineHeight: 58,
    includeFontPadding: false,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  brandTagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.90)',
    textAlign: 'center',
    letterSpacing: 3,
    marginTop: 8,
    fontStyle: 'italic',
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },

  btnWrap: { width: '100%' },
  btn: {
    height: 56,
    backgroundColor: '#fff',
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 14,
  },
  btnPressed: { opacity: 0.88, transform: [{ scale: 0.97 }] },
  btnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111',
    letterSpacing: 0.5,
  },
});
