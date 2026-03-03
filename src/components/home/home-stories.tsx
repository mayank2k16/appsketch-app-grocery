import * as React from 'react';
import {
  View,
  Dimensions,
  Animated,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Image, Text } from '@/components/ui';

const { width } = Dimensions.get('window');

// ── Types ─────────────────────────────────────────────────────────────────────
type Story = {
  id: string;
  quote: string;
  logos: { id: string; logoUrl: string }[];
  rating?: string;
};
type HomeStoriesProps = {
  stories?: Story[];
};

// ── Grocery-themed dummy data ─────────────────────────────────────────────────
const DUMMY_STORIES: Story[] = [
  {
    id: '1',
    quote: 'Fresh vegetables delivered in under 30 minutes, straight from our farm partners.',
    logos: [
      { id: 'a', logoUrl: 'https://cdn-icons-png.flaticon.com/128/2153/2153787.png' },
      { id: 'b', logoUrl: 'https://cdn-icons-png.flaticon.com/128/3081/3081559.png' },
      { id: 'c', logoUrl: 'https://cdn-icons-png.flaticon.com/128/1625/1625229.png' },
    ],
    rating: '4.9',
  },
  {
    id: '2',
    quote: 'Over 2,000 organic products — sourced locally, priced honestly, delivered daily.',
    logos: [
      { id: 'd', logoUrl: 'https://cdn-icons-png.flaticon.com/128/2553/2553651.png' },
      { id: 'e', logoUrl: 'https://cdn-icons-png.flaticon.com/128/3724/3724791.png' },
      { id: 'f', logoUrl: 'https://cdn-icons-png.flaticon.com/128/1728/1728773.png' },
    ],
    rating: '4.8',
  },
  {
    id: '3',
    quote: 'Zero preservatives. Zero compromise. Just food the way nature intended.',
    logos: [
      { id: 'g', logoUrl: 'https://cdn-icons-png.flaticon.com/128/2515/2515183.png' },
      { id: 'h', logoUrl: 'https://cdn-icons-png.flaticon.com/128/1147/1147809.png' },
      { id: 'i', logoUrl: 'https://cdn-icons-png.flaticon.com/128/3143/3143678.png' },
    ],
    rating: '5.0',
  },
];

// ── Trust badges ──────────────────────────────────────────────────────────────
const BADGES = [
  { icon: '🌿', label: '100% Organic' },
  { icon: '🚚', label: 'Free Delivery' },
  { icon: '♻️', label: 'Eco Packed' },
  { icon: '🤝', label: 'Farm Direct' },
  { icon: '❄️', label: 'Cold Chain' },
  { icon: '🏆', label: 'Award 2025' },
];

// ── Floating leaf particle ─────────────────────────────────────────────────────
function Leaf({ delay, x, emoji }: { delay: number; x: number; emoji: string }) {
  const anim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const loop = () => {
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 4000 + Math.random() * 2000,
        delay,
        useNativeDriver: true,
      }).start(({ finished }) => { if (finished) loop(); });
    };
    loop();
  }, []);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-30, 120] });
  const translateX = anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 12, -8] });
  const opacity    = anim.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] });
  const rotate     = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.Text
      style={[
        { position: 'absolute', left: x, top: 0, fontSize: 16 },
        { opacity, transform: [{ translateY }, { translateX }, { rotate }] },
      ]}
    >
      {emoji}
    </Animated.Text>
  );
}

// ── Scrolling badge strip ─────────────────────────────────────────────────────
function BadgeStrip() {
  const anim = React.useRef(new Animated.Value(0)).current;
  const STRIP_W = BADGES.length * 140;

  React.useEffect(() => {
    const loop = () => {
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: -STRIP_W,
        duration: 12000,
        useNativeDriver: true,
      }).start(({ finished }) => { if (finished) loop(); });
    };
    loop();
  }, []);

  const doubled = [...BADGES, ...BADGES, ...BADGES];

  return (
    <View style={{ overflow: 'hidden', height: 44, marginBottom: 28 }}>
      <Animated.View style={{ flexDirection: 'row', transform: [{ translateX: anim }] }}>
        {doubled.map((b, i) => (
          <View key={i} style={styles.badge}>
            <Text style={styles.badgeIcon}>{b.icon}</Text>
            <Text style={styles.badgeLabel}>{b.label}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

// ── Story card ────────────────────────────────────────────────────────────────
function StoryCard({ story, isActive }: { story: Story; isActive: boolean }) {
  const scale   = React.useRef(new Animated.Value(isActive ? 1 : 0.92)).current;
  const opacity = React.useRef(new Animated.Value(isActive ? 1 : 0.5)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.spring(scale,   { toValue: isActive ? 1 : 0.92, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: isActive ? 1 : 0.5, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [isActive]);

  // Pulse ring on active card
  const ring = React.useRef(new Animated.Value(1)).current;
  React.useEffect(() => {
    if (!isActive) return;
    const loop = () => {
      Animated.sequence([
        Animated.timing(ring, { toValue: 1.06, duration: 900, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1,    duration: 900, useNativeDriver: true }),
      ]).start(({ finished }) => { if (finished) loop(); });
    };
    loop();
  }, [isActive]);

  return (
    <Animated.View style={[styles.card, { width: width - 48, transform: [{ scale }], opacity }]}>
      {/* Decorative corner leaf */}
      <Text style={styles.cornerLeaf}>🌿</Text>

      {/* Quote mark */}
      <Text style={styles.openQuote}>"</Text>

      <Text style={styles.quoteText}>{story.quote}</Text>

      <Text style={styles.closeQuote}>"</Text>

      {/* Icon row */}
      <View style={styles.iconRow}>
        {story.logos.map((logo) => (
          <View key={logo.id} style={styles.iconWrap}>
            <Image
              source={{ uri: logo.logoUrl }}
              style={{ width: 36, height: 36 }}
              contentFit="contain"
            />
          </View>
        ))}
      </View>

      {/* Rating */}
      {story.rating && (
        <View style={styles.ratingRow}>
          {[1,2,3,4,5].map(i => (
            <Text key={i} style={styles.star}>★</Text>
          ))}
          <Text style={styles.ratingNum}>{story.rating}</Text>
          <Text style={styles.ratingLabel}>Customer Rating</Text>
        </View>
      )}
    </Animated.View>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export function HomeStories({ stories }: HomeStoriesProps) {
  const scrollRef  = React.useRef<ScrollView>(null);
  const [index, setIndex] = React.useState(0);
  const headerAnim = React.useRef(new Animated.Value(0)).current;

  const data = Array.isArray(stories) && stories.length > 0 ? stories : DUMMY_STORIES;

  // Entrance animation
  React.useEffect(() => {
    Animated.timing(headerAnim, {
      toValue: 1,
      duration: 800,
      delay: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  // Auto-rotate
  React.useEffect(() => {
    const t = setInterval(() => {
      const next = (index + 1) % data.length;
      scrollRef.current?.scrollTo({ x: next * (width - 48 + 16), animated: true });
      setIndex(next);
    }, 4000);
    return () => clearInterval(t);
  }, [index, data.length]);

  const headerTranslateY = headerAnim.interpolate({ inputRange: [0, 1], outputRange: [30, 0] });

  // Leaf particles
  const LEAVES = [
    { x: 20,  delay: 0,    emoji: '🍃' },
    { x: 80,  delay: 800,  emoji: '🌿' },
    { x: 160, delay: 1600, emoji: '🍀' },
    { x: 240, delay: 400,  emoji: '🍃' },
    { x: 300, delay: 1200, emoji: '🌱' },
  ];

  return (
    <View style={styles.root}>
      {/* Floating leaves */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {LEAVES.map((l, i) => <Leaf key={i} {...l} />)}
      </View>

      {/* Header */}
      <Animated.View
        style={[
          styles.header,
          { opacity: headerAnim, transform: [{ translateY: headerTranslateY }] },
        ]}
      >
        <View style={styles.headerAccent} />
        <Text style={styles.headerEyebrow}>WHY SHOP WITH US</Text>
        <Text style={styles.headerTitle}>Freshness{'\n'}Guaranteed 🥦</Text>
        <Text style={styles.headerSub}>
          Trusted by 50,000+ households across the city
        </Text>
      </Animated.View>

      {/* Auto-scrolling badge strip */}
      <BadgeStrip />

      {/* Story cards */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, gap: 16 }}
        decelerationRate="fast"
        snapToInterval={width - 48 + 16}
        onMomentumScrollEnd={(e) => {
          setIndex(Math.round(e.nativeEvent.contentOffset.x / (width - 48 + 16)));
        }}
      >
        {data.map((story, i) => (
          <StoryCard key={story.id} story={story} isActive={i === index} />
        ))}
      </ScrollView>

      {/* Dot indicators */}
      <View style={styles.dots}>
        {data.map((_, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => {
              scrollRef.current?.scrollTo({ x: i * (width - 48 + 16), animated: true });
              setIndex(i);
            }}
          >
            <Animated.View
              style={[
                styles.dot,
                i === index && styles.dotActive,
              ]}
            />
          </TouchableOpacity>
        ))}
      </View>

      {/* Bottom CTA */}
      <View style={styles.ctaWrap}>
        <View style={styles.ctaCard}>
          <Text style={styles.ctaEmoji}>🛒</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.ctaTitle}>Ready to order?</Text>
            <Text style={styles.ctaSub}>Get groceries in 30 min</Text>
          </View>
          <View style={styles.ctaBtn}>
            <Text style={styles.ctaBtnTxt}>Order Now</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const GREEN       = '#16A34A';
const GREEN_LIGHT = '#DCFCE7';
const GREEN_MID   = '#86EFAC';
const GREEN_DARK  = '#14532D';
const CREAM       = '#F0FDF4';

const styles = StyleSheet.create({
  root: {
    backgroundColor: CREAM,
    paddingTop: 36,
    paddingBottom: 32,
    overflow: 'hidden',
  },

  // Header
  header:        { paddingHorizontal: 24, marginBottom: 28 },
  headerAccent:  { width: 48, height: 4, backgroundColor: GREEN, borderRadius: 2, marginBottom: 12 },
  headerEyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 3, color: GREEN, marginBottom: 6 },
  headerTitle: {
    fontSize: 36, fontWeight: '900', color: GREEN_DARK,
    lineHeight: 42, marginBottom: 10,
  },
  headerSub: { fontSize: 14, color: '#4B7A5A', lineHeight: 20 },

  // Badge strip
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#fff',
    borderWidth: 1.5, borderColor: GREEN_MID,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
    marginRight: 10,
  },
  badgeIcon:  { fontSize: 15 },
  badgeLabel: { fontSize: 12, fontWeight: '700', color: GREEN_DARK },

  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    borderWidth: 2,
    borderColor: GREEN_MID,
    shadowColor: GREEN,
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
    overflow: 'hidden',
  },
  cornerLeaf: { position: 'absolute', top: 12, right: 14, fontSize: 28, opacity: 0.25 },
  openQuote:  { fontSize: 64, color: GREEN_MID, lineHeight: 60, marginBottom: -10, fontWeight: '900' },
  closeQuote: { fontSize: 64, color: GREEN_MID, lineHeight: 40, textAlign: 'right', fontWeight: '900' },
  quoteText: {
    fontSize: 17, color: GREEN_DARK, lineHeight: 27,
    fontStyle: 'italic', fontWeight: '500',
  },

  // Icons
  iconRow: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 16 },
  iconWrap: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: GREEN_LIGHT,
    alignItems: 'center', justifyContent: 'center',
  },

  // Rating
  ratingRow:   { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  star:        { fontSize: 16, color: '#F59E0B' },
  ratingNum:   { fontSize: 15, fontWeight: '800', color: GREEN_DARK, marginLeft: 4 },
  ratingLabel: { fontSize: 12, color: '#6B7280', marginLeft: 4 },

  // Dots
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 20, marginBottom: 24 },
  dot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: GREEN_MID,
  },
  dotActive: {
    width: 24, backgroundColor: GREEN,
  },

  // CTA
  ctaWrap: { paddingHorizontal: 24 },
  ctaCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: GREEN,
    borderRadius: 20, padding: 16,
    shadowColor: GREEN_DARK, shadowOpacity: 0.3,
    shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  ctaEmoji: { fontSize: 32 },
  ctaTitle: { fontSize: 16, fontWeight: '800', color: '#fff' },
  ctaSub:   { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  ctaBtn: {
    backgroundColor: '#fff', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  ctaBtnTxt: { fontSize: 13, fontWeight: '800', color: GREEN },
});