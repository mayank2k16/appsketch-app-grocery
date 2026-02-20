import * as React from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  Animated,
  Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCategories, useNewItems, useMostPopular } from '@/api/home/use-home';
import { authenticatedClient } from '@/api/common/client';
import type { Category, Product } from '@/api/home/types';

const { width } = Dimensions.get('window');

// ── Design tokens ──────────────────────────────────────────────────────────────
const BG       = '#FAFAF8';
const DARK     = '#0E0E0E';
const SURFACE  = '#FFFFFF';
const MUTED    = '#999999';
const BORDER   = '#EBEBEB';
const PINK     = '#E91E8C';
const LIME     = '#C8FF00';      // ⚡ lightning highlight
const H_PAD    = 12;
const COL_GAP  = 8;
const COL_W    = (width - H_PAD * 2 - COL_GAP) / 2;
const HEIGHT_POOL = [215, 275, 245, 295, 225, 265, 305, 235];
const CAROUSEL_W = 148;
const CAROUSEL_H = 210;

// ── Types ──────────────────────────────────────────────────────────────────────
type SearchResult = {
  id: number;
  product_name: string;
  photo: string;
  images: string[];
  market_price: number;
  price: number;
  rating: string;
  categories: { name: string; id: number }[];
};

type MasonryItem = {
  id: number;
  photo: string;
  name: string;
  price: number | string;
  mrp: number | string;
  imgHeight: number;
};

// ── Slow horizontal auto-scrolling carousel ────────────────────────────────────
function SlowCarousel({ items, label }: { items: MasonryItem[]; label: string }) {
  const router     = useRouter();
  const translateX = React.useRef(new Animated.Value(0)).current;
  const TILE_W     = CAROUSEL_W + 10;
  const tripled    = React.useMemo(() => [...items, ...items, ...items], [items]);
  const pageW      = items.length * TILE_W;

  React.useEffect(() => {
    if (items.length === 0) return;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      translateX.setValue(0);
      Animated.timing(translateX, {
        toValue: -pageW,
        duration: pageW * 90,   // ~90ms/px = very slow drift
        useNativeDriver: true,
        isInteraction: false,
      }).start(({ finished }) => { if (finished) loop(); });
    };
    loop();
    return () => { alive = false; translateX.stopAnimation(); };
  }, [items.length, pageW]);

  if (items.length === 0) return null;

  return (
    <View style={{ marginBottom: 28 }}>
      <View style={s.carouselHeader}>
        <Text style={s.carouselLabel}>{label}</Text>
        <View style={s.carouselLine} />
      </View>
      <View style={{ height: CAROUSEL_H, overflow: 'hidden' }}>
        <Animated.View style={{ flexDirection: 'row', transform: [{ translateX }] }}>
          {tripled.map((item, i) => (
            <Pressable
              key={`${item.id}-${i}`}
              onPress={() => router.push(`/storefront/${item.id}` as never)}
              style={s.carouselCard}
            >
              <Image source={{ uri: item.photo }} style={s.carouselImg} resizeMode="cover" />
              <View style={s.carouselInfo}>
                <Text numberOfLines={1} style={s.carouselName}>{item.name}</Text>
                <Text style={s.carouselPrice}>₹{Number(item.price).toLocaleString()}</Text>
              </View>
            </Pressable>
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

// ── ⚡ Lightning card (search match flash animation) ───────────────────────────
function LightningCard({
  item, matched, dimmed, onPress,
}: {
  item: MasonryItem; matched: boolean; dimmed: boolean; onPress: () => void;
}) {
  const glow  = React.useRef(new Animated.Value(0)).current;
  const scale = React.useRef(new Animated.Value(1)).current;
  const fired = React.useRef(false);

  React.useEffect(() => {
    if (matched && !fired.current) {
      fired.current = true;
      // Triple flash then fade
      Animated.sequence([
        Animated.timing(glow,  { toValue: 1,    duration: 70,  useNativeDriver: false }),
        Animated.timing(glow,  { toValue: 0.25, duration: 50,  useNativeDriver: false }),
        Animated.timing(glow,  { toValue: 1,    duration: 70,  useNativeDriver: false }),
        Animated.timing(glow,  { toValue: 0.25, duration: 50,  useNativeDriver: false }),
        Animated.timing(glow,  { toValue: 1,    duration: 100, useNativeDriver: false }),
        Animated.timing(glow,  { toValue: 0,    duration: 700, useNativeDriver: false }),
      ]).start();
      Animated.sequence([
        Animated.spring(scale, { toValue: 1.045, useNativeDriver: true, speed: 50 }),
        Animated.spring(scale, { toValue: 1,     useNativeDriver: true, speed: 25 }),
      ]).start();
    }
    if (!matched) { fired.current = false; glow.setValue(0); }
  }, [matched]);

  const borderColor = glow.interpolate({ inputRange: [0,1], outputRange: ['rgba(200,255,0,0)', 'rgba(200,255,0,1)'] });
  const glowBg      = glow.interpolate({ inputRange: [0,1], outputRange: ['rgba(200,255,0,0)', 'rgba(200,255,0,0.1)'] });

  const p    = Number(item.price) || 0;
  const m    = Number(item.mrp)   || 0;
  const disc = m > p ? Math.round(((m - p) / m) * 100) : 0;

  return (
    <Animated.View style={[{ transform: [{ scale }], marginBottom: 12, opacity: dimmed ? 0.35 : 1 }]}>
      <Animated.View style={[s.gridCard, { width: COL_W, borderColor }]}>
        {/* Lime glow overlay */}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: glowBg as any, borderRadius: 13, zIndex: 10 }]} pointerEvents="none" />
        <Pressable onPress={onPress}>
          <View style={{ height: item.imgHeight, borderRadius: 13, overflow: 'hidden', backgroundColor: BORDER }}>
            <Image source={{ uri: item.photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            <HeartBtn />
            {disc > 0 && (
              <View style={s.discBadge}>
                <Text style={s.discText}>{disc}% off</Text>
              </View>
            )}
          </View>
          <View style={s.cardInfo}>
            <Text numberOfLines={2} style={s.cardName}>{item.name}</Text>
            <View style={s.priceRow}>
              <Text style={s.cardPrice}>₹{p.toLocaleString()}</Text>
              {m > p && <Text style={s.cardMrp}>₹{m.toLocaleString()}</Text>}
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

// ── Heart button ───────────────────────────────────────────────────────────────
function HeartBtn() {
  const [liked, setLiked] = React.useState(false);
  const sc = React.useRef(new Animated.Value(1)).current;
  const tap = () => {
    Animated.sequence([
      Animated.spring(sc, { toValue: 1.5, useNativeDriver: true, speed: 50 }),
      Animated.spring(sc, { toValue: 1,   useNativeDriver: true, speed: 25 }),
    ]).start();
    setLiked(v => !v);
  };
  return (
    <TouchableOpacity onPress={tap} style={s.heartBtn} activeOpacity={0.85}>
      <Animated.Text style={{ transform: [{ scale: sc }], fontSize: 14, color: liked ? PINK : '#fff' }}>
        {liked ? '♥' : '♡'}
      </Animated.Text>
    </TouchableOpacity>
  );
}

// ── 2-column masonry with lightning effect ─────────────────────────────────────
function MasonryGrid({
  items, matchIds, onPress,
}: {
  items: MasonryItem[]; matchIds: Set<number>; onPress: (id: number) => void;
}) {
  const searching = matchIds.size > 0;
  const left  = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  const renderCard = (item: MasonryItem) => (
    <LightningCard
      key={item.id}
      item={item}
      matched={matchIds.has(item.id)}
      dimmed={searching && !matchIds.has(item.id)}
      onPress={() => onPress(item.id)}
    />
  );

  return (
    <View style={s.masonryRow}>
      <View style={{ width: COL_W }}>{left.map(renderCard)}</View>
      <View style={{ width: COL_W, marginTop: 28 }}>{right.map(renderCard)}</View>
    </View>
  );
}

// ── Category pills ─────────────────────────────────────────────────────────────
function CategoryTabs({ categories, selected, onSelect }: {
  categories: Category[]; selected: number | null; onSelect: (id: number | null) => void;
}) {
  const ALL = { id: -1, name: 'All', image: '', description: '', slug: '', products: [], home_page: true };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabsRow}>
      {[ALL, ...categories].map((cat) => {
        const active = cat.id === -1 ? selected === null : selected === cat.id;
        return (
          <TouchableOpacity key={cat.id} onPress={() => onSelect(cat.id === -1 ? null : cat.id)}
            style={[s.pill, active && s.pillActive]} activeOpacity={0.8}>
            <Text style={[s.pillText, active && s.pillTextActive]}>{cat.name}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────────
const flattenProducts = (data: any[]): Product[] => {
  const seen = new Set<number>(); const out: Product[] = [];
  for (const item of data) {
    const prods: Product[] = Array.isArray(item.products) ? item.products : [item];
    for (const p of prods) { if (p?.id && !seen.has(p.id)) { seen.add(p.id); out.push(p); } }
  }
  return out;
};

const toMasonry = (p: Product | SearchResult, idx: number, isSearch = false): MasonryItem => ({
  id:        (p as any).id,
  photo:     isSearch ? ((p as SearchResult).photo || (p as SearchResult).images?.[0] || '') : ((p as Product).image_url || (p as Product).images?.[0] || ''),
  name:      isSearch ? (p as SearchResult).product_name : (p as Product).name,
  price:     (p as any).price,
  mrp:       isSearch ? (p as SearchResult).market_price : (p as Product).mrp,
  imgHeight: HEIGHT_POOL[idx % HEIGHT_POOL.length],
});

// ── Main ───────────────────────────────────────────────────────────────────────
export default function ExploreScreen() {
  const router = useRouter();
  const { data: categories = [] } = useCategories();
  const { data: newItems    = [] } = useNewItems();
  const { data: popular     = [] } = useMostPopular();

  const [query,         setQuery]         = React.useState('');
  const [selectedCat,   setSelectedCat]   = React.useState<number | null>(null);
  const [searching,     setSearching]     = React.useState(false);
  const [searchResults, setSearchResults] = React.useState<SearchResult[]>([]);
  const [searchError,   setSearchError]   = React.useState(false);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) { setSearchResults([]); setSearchError(false); return; }
    debounceRef.current = setTimeout(() => doSearch(query.trim()), 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const doSearch = async (key: string) => {
    try {
      setSearching(true); setSearchError(false);
      const res = await authenticatedClient.get(`api/shop/sellableproductsearch/${encodeURIComponent(key)}/`);
      setSearchResults(res.data?.results || []);
    } catch { setSearchError(true); }
    finally { setSearching(false); }
  };

  const handleClear = () => { setQuery(''); setSearchResults([]); Keyboard.dismiss(); };

  const defaultPool = React.useMemo(() => flattenProducts([...newItems, ...popular]), [newItems, popular]);
  const gridItems   = React.useMemo(() => defaultPool.map((p, i) => toMasonry(p, i)), [defaultPool]);
  const carouselItems = React.useMemo(() => gridItems.slice(0, 14), [gridItems]);
  const matchIds    = React.useMemo(() => new Set(searchResults.map(r => r.id)), [searchResults]);

  const isSearchMode = query.trim().length >= 2;

  // In search mode: keep full grid visible, highlight matches, dim non-matches
  const displayGrid = gridItems;

  return (
    <View style={s.screen}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.scrollContent}>

        {/* Header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Explore</Text>
          <Text style={s.headerSub}>Discover what's trending</Text>
        </View>

        {/* Search */}
        <View style={{ paddingHorizontal: H_PAD, marginBottom: 14 }}>
          <View style={[s.searchBox, isSearchMode && s.searchBoxActive]}>
            <Text style={{ fontSize: 15, color: isSearchMode ? DARK : MUTED }}>⌕</Text>
            <TextInput
              value={query} onChangeText={setQuery}
              placeholder="Search products…" placeholderTextColor="#BBBBBB"
              style={s.searchInput} returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={handleClear}>
                <Text style={{ color: MUTED, fontSize: 15, fontWeight: '600' }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Category pills */}
        {!isSearchMode && (
          <CategoryTabs categories={categories} selected={selectedCat} onSelect={setSelectedCat} />
        )}

        {/* Carousel */}
        {!isSearchMode && carouselItems.length > 0 && (
          <SlowCarousel items={carouselItems} label="New Arrivals" />
        )}

        {/* Search loading */}
        {isSearchMode && searching && (
          <View style={s.stateWrap}>
            <ActivityIndicator color={DARK} size="small" />
            <Text style={s.stateText}>Searching…</Text>
          </View>
        )}

        {/* Section row */}
        <View style={s.sectionHeader}>
          {isSearchMode && !searching ? (
            <>
              <Text style={s.sectionTitle}>
                {matchIds.size > 0 ? `${matchIds.size} matches` : `No results for "${query}"`}
              </Text>
              {matchIds.size > 0 && (
                <View style={s.liBadge}><Text style={s.liBadgeText}>⚡ highlighted</Text></View>
              )}
            </>
          ) : !isSearchMode ? (
            <>
              <Text style={s.sectionTitle}>
                {selectedCat === null ? 'All Products' : (categories.find(c => c.id === selectedCat)?.name ?? 'Products')}
              </Text>
              <Text style={s.sectionCount}>{gridItems.length} items</Text>
            </>
          ) : null}
        </View>

        {/* Grid */}
        {displayGrid.length > 0 && !searching && (
          <MasonryGrid
            items={displayGrid}
            matchIds={isSearchMode ? matchIds : new Set()}
            onPress={(id) => router.push(`/storefront/${id}` as never)}
          />
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  screen:        { flex: 1, backgroundColor: BG },
  scrollContent: { paddingTop: Platform.OS === 'ios' ? 56 : 20, paddingBottom: 40 },

  header:      { paddingHorizontal: H_PAD, marginBottom: 16 },
  headerTitle: { fontSize: 30, fontWeight: '900', color: DARK, letterSpacing: -0.8 },
  headerSub:   { fontSize: 13, color: MUTED, marginTop: 2 },

  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: SURFACE, borderRadius: 14,
    borderWidth: 1.5, borderColor: BORDER,
    paddingHorizontal: 14, height: 48, gap: 10,
  },
  searchBoxActive: { borderColor: DARK, elevation: 3,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width:0, height:2 } },
  searchInput: { flex: 1, fontSize: 15, color: DARK, paddingVertical: 0 },

  tabsRow: { paddingHorizontal: H_PAD, gap: 8, marginBottom: 20 },
  pill:         { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50, backgroundColor: SURFACE, borderWidth: 1.5, borderColor: BORDER },
  pillActive:   { backgroundColor: DARK, borderColor: DARK },
  pillText:     { fontSize: 13, fontWeight: '600', color: MUTED },
  pillTextActive: { color: '#fff' },

  carouselHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: H_PAD, marginBottom: 12, gap: 12 },
  carouselLabel:  { fontSize: 10, fontWeight: '800', color: DARK, letterSpacing: 2.5, textTransform: 'uppercase' },
  carouselLine:   { flex: 1, height: 1, backgroundColor: BORDER },
  carouselCard: {
    width: CAROUSEL_W, height: CAROUSEL_H, marginRight: 10,
    borderRadius: 14, overflow: 'hidden', backgroundColor: SURFACE,
    borderWidth: 1, borderColor: BORDER,
  },
  carouselImg:   { width: '100%', height: '72%' },
  carouselInfo:  { padding: 8, gap: 2 },
  carouselName:  { fontSize: 11, color: MUTED },
  carouselPrice: { fontSize: 12, fontWeight: '800', color: DARK },

  masonryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: H_PAD, gap: COL_GAP },
  gridCard:   { borderRadius: 13, borderWidth: 1.5, borderColor: BORDER, overflow: 'visible', backgroundColor: SURFACE },

  heartBtn: {
    position: 'absolute', top: 8, right: 8,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center', justifyContent: 'center',
  },
  discBadge: {
    position: 'absolute', top: 8, left: 8,
    backgroundColor: LIME, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2,
  },
  discText:  { fontSize: 9, fontWeight: '900', color: '#0E0E0E' },
  cardInfo:  { padding: 10, gap: 2 },
  cardName:  { fontSize: 12, fontWeight: '600', color: DARK, lineHeight: 16 },
  priceRow:  { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  cardPrice: { fontSize: 13, fontWeight: '800', color: DARK },
  cardMrp:   { fontSize: 11, color: '#CCC', textDecorationLine: 'line-through' },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: H_PAD, marginBottom: 14, minHeight: 28 },
  sectionTitle:  { fontSize: 16, fontWeight: '800', color: DARK, letterSpacing: -0.3 },
  sectionCount:  { fontSize: 12, color: MUTED, fontWeight: '600' },
  liBadge:       { backgroundColor: LIME, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  liBadgeText:   { fontSize: 11, fontWeight: '800', color: '#0E0E0E' },

  stateWrap: { alignItems: 'center', paddingTop: 40, gap: 10 },
  stateText: { fontSize: 14, color: MUTED, fontWeight: '500' },
});