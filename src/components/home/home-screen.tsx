/**
 * HomeScreen
 *
 * Identical to the original in every way:
 *  - Same useHomePage destructuring
 *  - Same components, same props, same order
 *  - Same data passed directly (newItems, mostPopular as-is)
 *
 * Only change: the ugly full-screen ActivityIndicator loader is replaced
 * with per-section shimmer skeletons driven by the same `isLoading` flag.
 * When isLoading flips false, every section fades in at once.
 */

import * as React from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Text } from '@/components/ui';
import { Footer } from '@/components/footer';
import { useTenant } from '@/lib/tenant';
import { useHomePage } from '@/api/home';

import { HomeHeader }         from './home-header';
import { HomeGreeting }       from './home-greeting';
import { HomeAnnouncement }   from './home-announcement';
import { HomeRecentlyViewed } from './home-recently-viewed';
import { HomeOrders }         from './home-orders';
import { HomeStories }        from './home-stories';
import { HomeProductRail }    from './home-product-rail';
import { HomePopularRail }    from './home-popular-rail';
import { HomeCategories }     from './home-categories';

const { width } = Dimensions.get('window');

// ─── Shared shimmer animation ──────────────────────────────────────────────────
// One Animated.loop drives every skeleton — zero extra rAF overhead.
const shimmerAnim = new Animated.Value(0);
let shimmerStarted = false;
function startShimmer() {
  if (shimmerStarted) return;
  shimmerStarted = true;
  Animated.loop(
    Animated.sequence([
      Animated.timing(shimmerAnim, { toValue: 1, duration: 850, useNativeDriver: true }),
      Animated.timing(shimmerAnim, { toValue: 0, duration: 850, useNativeDriver: true }),
    ])
  ).start();
}
const shimmerOpacity = shimmerAnim.interpolate({
  inputRange: [0, 1], outputRange: [0.3, 0.7],
});

// ─── Bone — single skeleton rectangle ─────────────────────────────────────────
function Bone({ w, h, r = 8, mt = 0 }: { w: number | string; h: number; r?: number; mt?: number }) {
  return (
    <Animated.View style={{
      width: w as any, height: h, borderRadius: r,
      backgroundColor: '#E2E2E2', opacity: shimmerOpacity, marginTop: mt,
    }} />
  );
}

// ─── Section skeletons — shaped to match real components ──────────────────────
function SkeletonGreeting() {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 16, gap: 8 }}>
      <Bone w={180} h={22} r={6} />
      <Bone w={240} h={14} r={5} />
    </View>
  );
}

function SkeletonAnnouncement() {
  return (
    <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
      <Bone w="100%" h={60} r={12} />
    </View>
  );
}

function SkeletonCategories() {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 16 }}>
      {/* Header row */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
        <Bone w={100} h={18} r={6} />
        <Bone w={60}  h={18} r={6} />
      </View>
      {/* Category cards row */}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[1, 2, 3].map(i => (
          <View key={i} style={{ flex: 1, gap: 6 }}>
            <Bone w="100%" h={90} r={10} />
            <Bone w="70%"  h={12} r={4} />
            <Bone w="50%"  h={11} r={4} />
          </View>
        ))}
      </View>
    </View>
  );
}

function SkeletonRail({ title = true }: { title?: boolean }) {
  return (
    <View style={{ paddingVertical: 16 }}>
      {title && (
        <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
          <Bone w={140} h={20} r={6} />
        </View>
      )}
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, gap: 12 }}>
        {[1, 2, 3].map(i => (
          <View key={i} style={{ gap: 7 }}>
            <Bone w={140} h={180} r={12} />
            <Bone w={100} h={13}  r={4}  />
            <Bone w={70}  h={13}  r={4}  />
          </View>
        ))}
      </View>
    </View>
  );
}

function SkeletonOrders() {
  const cardW = (width - 32 - 16) / 3;
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 16, gap: 12 }}>
      <Bone w={120} h={20} r={6} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[1, 2, 3].map(i => <Bone key={i} w={cardW} h={80} r={12} />)}
      </View>
    </View>
  );
}

function SkeletonStories() {
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 12, gap: 16 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <View key={i} style={{ alignItems: 'center', gap: 6 }}>
          <Bone w={60} h={60} r={30} />
          <Bone w={48} h={10} r={4}  />
        </View>
      ))}
    </View>
  );
}

// ─── FadeIn wrapper — fades content in once skeleton is replaced ───────────────
function FadeIn({ children }: { children: React.ReactNode }) {
  const opacity = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, []);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

// ─── Main ──────────────────────────────────────────────────────────────────────
type HomeScreenProps = { onMenuPress?: () => void };

export function HomeScreen({ onMenuPress }: HomeScreenProps) {
  const { tenantConfig } = useTenant();

  // ── Exact same destructuring as the original ──────────────────────────────
  const {
    user,
    announcement,
    recentlyViewed,
    orderCounts,
    stories,
    newItems,
    mostPopular,
    categories,
    isLoading,
    isError,
  } = useHomePage();

  const primaryColor = tenantConfig?.theme?.colors?.primary ?? '#2563EB';

  // Start shimmer on mount (noop if already running)
  React.useEffect(() => { startShimmer(); }, []);

  // Prefetch first images as soon as data arrives — warms the cache before
  // the components that need them even render.
  React.useEffect(() => {
    if (isLoading) return;
    const urls: string[] = [];
    // Categories
    const cats = Array.isArray(categories) ? categories : (categories as any)?.data ?? [];
    cats.slice(0, 6).forEach((c: any) => { if (c?.image) urls.push(c.image); });
    // New items
    const items = Array.isArray(newItems) ? newItems : (newItems as any)?.data ?? [];
    items.slice(0, 4).forEach((p: any) => {
      const u = p?.image_url || p?.photo || p?.images?.[0];
      if (u) urls.push(u);
    });
    urls.forEach(u => Image.prefetch(u).catch(() => {}));
  }, [isLoading]);

  // ── Error ─────────────────────────────────────────────────────────────────
  if (isError) {
    return (
      <View style={st.center}>
        <Text style={{ textAlign: 'center', color: '#6B7280' }}>
          Something went wrong. Please try again.
        </Text>
      </View>
    );
  }

  // ── Skeleton — shown while isLoading, replaces the ugly full-screen loader ─
  if (isLoading) {
    return (
      <View style={st.screen}>
        <HomeHeader user={null} primaryColor={primaryColor} onMenuPress={onMenuPress} />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 32 }}
          scrollEventThrottle={16}
        >
          <SkeletonGreeting />
          <SkeletonAnnouncement />
          <SkeletonCategories />
          <SkeletonRail />
          <SkeletonOrders />
          <SkeletonStories />
          <SkeletonRail />
        </ScrollView>
      </View>
    );
  }

  // ── Loaded — exact same JSX as the original, just wrapped in FadeIn ───────
  return (
    <View style={st.screen}>
      <HomeHeader
        user={user.data}
        primaryColor={primaryColor}
        onMenuPress={onMenuPress}
      />
      <ScrollView
        style={st.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        removeClippedSubviews={Platform.OS === 'android'}
        scrollEventThrottle={16}
      >
        <FadeIn>
          <HomeGreeting user={user.data} />
          <HomeAnnouncement announcement={announcement.data} primaryColor={primaryColor} />
          <HomeCategories categories={categories.data} primaryColor={primaryColor} />
          <HomeRecentlyViewed items={recentlyViewed.data} />
          <HomeProductRail
            title="New Items"
            products={newItems}
            primaryColor={primaryColor}
          />
          <HomeOrders counts={orderCounts.data} primaryColor={primaryColor} />
          <HomeStories stories={stories.data} />
          <HomePopularRail products={mostPopular.data} primaryColor={primaryColor} />
          <Footer />
        </FadeIn>
      </ScrollView>
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  scroll: { flex: 1 },
  center: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff', paddingHorizontal: 24,
  },
});