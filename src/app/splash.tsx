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
const SPLASH_DURATION_MS = 3000;

const GAP = 5;
const COL_W = (width - GAP * 4) / 3;
const IMG_H = 190;
const TILE_H = IMG_H + GAP;

// ── Reliable Unsplash images (grocery / food / market themed) ─────────────────
// Using unsplash.com/photos/{id}/download?w=400 format — always resolves
const ALL_IMAGES = [
  'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&q=80', // grocery store
  'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=400&q=80', // fruits
  'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&q=80', // vegetables
  'https://images.unsplash.com/photo-1608686207856-001b95cf60ca?w=400&q=80', // fresh produce
  'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=400&q=80', // supermarket aisle
  'https://images.unsplash.com/photo-1583258292688-d0213dc5a3a8?w=400&q=80', // spices
  'https://images.unsplash.com/photo-1516594915697-87eb3b1c14ea?w=400&q=80', // tomatoes
  'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=400&q=80', // market
  'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=400&q=80', // apple
  'https://images.unsplash.com/photo-1518843875459-f738682238a6?w=400&q=80', // lemons
  'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400&q=80', // farm produce
  'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?w=400&q=80', // groceries bag
  'https://images.unsplash.com/photo-1506617420156-8e4536971650?w=400&q=80', // herbs
  'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=400&q=80', // food spread
  'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80', // salad bowl
  'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80', // veggie flat lay
  'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80', // milk dairy
  'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400&q=80', // cake bakery
  'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=400&q=80', // orange juice
  'https://images.unsplash.com/photo-1490885578174-acda8905c2c6?w=400&q=80', // fruit mix
];

function makeColImgs(start: number, count = 8): string[] {
  const base = Array.from(
    { length: count },
    (_, i) => ALL_IMAGES[(start + i) % ALL_IMAGES.length]
  );
  return [...base, ...base, ...base];
}

const COL_DATA = [
  { imgs: makeColImgs(0),  goDown: true,  speed: 14 },
  { imgs: makeColImgs(7),  goDown: false, speed: 11 },
  { imgs: makeColImgs(14), goDown: true,  speed: 16 },
];

function ScrollColumn({ imgs, goDown, speed }: { imgs: string[]; goDown: boolean; speed: number }) {
  const pageH = (imgs.length / 3) * TILE_H;
  const anim  = React.useRef(new Animated.Value(goDown ? 0 : -pageH)).current;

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
      }).start(({ finished }) => { if (finished) loop(); });
    };
    loop();
    return () => { alive = false; anim.stopAnimation(); };
  }, []);

  return (
    <View style={{ width: COL_W, height, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY: anim }] }}>
        {imgs.map((uri, i) => (
          <Image
            key={i}
            source={{
              uri,
              // headers required for Unsplash to serve without redirect
              headers: { 'Accept': 'image/webp,image/jpeg,*/*' },
            }}
            style={{
              width: COL_W,
              height: IMG_H,
              marginBottom: GAP,
              borderRadius: 6,
              backgroundColor: '#1a1a1a', // dark placeholder while loading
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

  const [authChecked,   setAuthChecked]   = React.useState(false);
  const [tenantFetched, setTenantFetched] = React.useState(false);
  const navigated = React.useRef(false);

  const brandOp  = useSharedValue(0);
  const brandTY  = useSharedValue(20);
  const btnOp    = useSharedValue(0);
  const btnTY    = useSharedValue(16);

  React.useEffect(() => { hydrateAuth(); setAuthChecked(true); }, []);

  React.useEffect(() => {
    if (!authChecked) return;
    SplashScreen.hideAsync().catch(() => {});
  }, [authChecked]);

  React.useEffect(() => {
    brandOp.value = withDelay(500,  withTiming(1, { duration: 900, easing: REasing.out(REasing.exp) }));
    brandTY.value = withDelay(500,  withTiming(0, { duration: 900, easing: REasing.out(REasing.exp) }));
    btnOp.value   = withDelay(1100, withTiming(1, { duration: 700, easing: REasing.out(REasing.exp) }));
    btnTY.value   = withDelay(1100, withTiming(0, { duration: 700, easing: REasing.out(REasing.exp) }));
  }, []);

  React.useEffect(() => {
    if (!authChecked) return;
    let alive = true;
    (async () => {
      try { await fetchAndSetTenant(); } catch (e) { console.warn('Tenant fetch failed:', e); }
      if (alive) setTenantFetched(true);
    })();
    return () => { alive = false; };
  }, [authChecked]);

  React.useEffect(() => {
    if (!authChecked || !tenantFetched) return;
    let alive = true;
    (async () => {
      if (status === 'signIn') { try { await fetchCart?.(); } catch {} }
      setTimeout(() => { if (alive && !navigated.current) doNavigate(); }, SPLASH_DURATION_MS);
    })();
    return () => { alive = false; };
  }, [authChecked, tenantFetched, status]);

  const doNavigate = () => {
    if (navigated.current) return;
    navigated.current = true;
    if (status === 'signIn') router.replace('/storefront');
    else router.replace('/login');
  };

  const brandStyle = useAnimatedStyle(() => ({
    opacity: brandOp.value,
    transform: [{ translateY: brandTY.value }],
  }));
  const btnStyle = useAnimatedStyle(() => ({
    opacity: btnOp.value,
    transform: [{ translateY: btnTY.value }],
  }));

  const displayName    = tenantData?.title || 'Flamingo';
  const displayTagline = tenantData?.description
    ? tenantData.description.substring(0, 50) + (tenantData.description.length > 50 ? '...' : '')
    : 'Premium Grocery Shopping App';

  return (
    <View style={styles.screen}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />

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
            <Text style={styles.btnText}>Get Started →</Text>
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
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'row', overflow: 'hidden',
  },
  scrim: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  fg: {
    flex: 1, flexDirection: 'column',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
  },
  brandWrap:   { alignItems: 'center' },
  brandName: {
    fontSize: 48, fontWeight: '900', color: '#fff',
    textAlign: 'center', letterSpacing: 1.2, lineHeight: 58,
    includeFontPadding: false,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  brandTagline: {
    fontSize: 13, color: 'rgba(255,255,255,0.90)',
    textAlign: 'center', letterSpacing: 3, marginTop: 8, fontStyle: 'italic',
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },
  btnWrap:    { width: '100%' },
  btn: {
    height: 56, backgroundColor: '#fff', borderRadius: 28,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 }, elevation: 14,
  },
  btnPressed: { opacity: 0.88, transform: [{ scale: 0.97 }] },
  btnText:    { fontSize: 16, fontWeight: '800', color: '#111', letterSpacing: 0.5 },
});