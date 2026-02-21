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
  KeyboardAvoidingView,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCategories, useNewItems, useMostPopular } from '@/api/home/use-home';
import { authenticatedClient } from '@/api/common/client';
import type { Category, Product } from '@/api/home/types';

const { width } = Dimensions.get('window');

// ── Tokens ─────────────────────────────────────────────────────────────────────
const BG      = '#FAFAF8';
const DARK    = '#0E0E0E';
const SURFACE = '#FFFFFF';
const MUTED   = '#999999';
const BORDER  = '#EBEBEB';
const PINK    = '#E91E8C';
const LIME    = '#C8FF00';
const H_PAD   = 12;

// 2-col for default grid
const COL2_GAP = 8;
const COL2_W   = (width - H_PAD * 2 - COL2_GAP) / 2;

// 3-col for search results (smaller cards)
const COL3_GAP = 6;
const COL3_W   = (width - H_PAD * 2 - COL3_GAP * 2) / 3;

const H2_POOL = [215, 275, 245, 295, 225, 265, 305, 235];
const H3_POOL = [140, 175, 155, 185, 145, 165, 180, 150]; // shorter for 3-col

const CAROUSEL_W = 148;
const CAROUSEL_H = 210;

// ── Types ──────────────────────────────────────────────────────────────────────
type SearchResult = {
  id: number; product_name: string; photo: string; images: string[];
  market_price: number; price: number; rating: string;
  categories: { name: string; id: number }[];
};

type MasonryItem = {
  id: number; photo: string; name: string;
  price: number | string; mrp: number | string; imgHeight: number;
};

// ── Hand-scrollable carousel with auto-drift ───────────────────────────────────
function SlowCarousel({ items, label }: { items: MasonryItem[]; label: string }) {
  const router      = useRouter();
  const scrollRef   = React.useRef<ScrollView>(null);
  const offsetRef   = React.useRef(0);
  const timerRef    = React.useRef<any>(null);
  const dragging    = React.useRef(false);
  const TILE_W      = CAROUSEL_W + 10;
  const tripled     = React.useMemo(() => [...items, ...items, ...items], [items]);
  const pageW       = items.length * TILE_W;

  // Auto-drift: every 16ms nudge by 0.5px
  const startDrift = React.useCallback(() => {
    timerRef.current = setInterval(() => {
      if (dragging.current) return;
      offsetRef.current += 0.6;
      // Seamless loop: when we pass one page, jump back silently
      if (offsetRef.current >= pageW * 2) {
        offsetRef.current = pageW;
        scrollRef.current?.scrollTo({ x: pageW, animated: false });
      } else {
        scrollRef.current?.scrollTo({ x: offsetRef.current, animated: false });
      }
    }, 16);
  }, [pageW]);

  React.useEffect(() => {
    if (items.length === 0) return;
    // Start at middle page so user can drag backwards
    offsetRef.current = pageW;
    scrollRef.current?.scrollTo({ x: pageW, animated: false });
    startDrift();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [items.length, pageW]);

  const onScrollBeginDrag = () => { dragging.current = true; };
  const onScrollEndDrag   = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsetRef.current = e.nativeEvent.contentOffset.x;
    dragging.current  = false;
    // Seamless loop after manual drag
    if (offsetRef.current >= pageW * 2) {
      offsetRef.current = offsetRef.current - pageW;
      scrollRef.current?.scrollTo({ x: offsetRef.current, animated: false });
    } else if (offsetRef.current < pageW * 0.5) {
      offsetRef.current = offsetRef.current + pageW;
      scrollRef.current?.scrollTo({ x: offsetRef.current, animated: false });
    }
  };

  if (items.length === 0) return null;

  return (
    <View style={{ marginBottom: 24 }}>
      <View style={s.carouselHeader}>
        <Text style={s.carouselLabel}>{label}</Text>
        <View style={s.carouselLine} />
      </View>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        decelerationRate="fast"
        onScrollBeginDrag={onScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollEnd={(e) => { offsetRef.current = e.nativeEvent.contentOffset.x; }}
        contentContainerStyle={{ paddingLeft: H_PAD, paddingRight: H_PAD }}
      >
        {tripled.map((item, i) => (
          <Pressable
            key={`${item.id}-${i}`}
            onPress={() => router.push(`/storefront/${item.id}` as never)}
            style={[s.carouselCard, { marginRight: 10 }]}
          >
            <Image source={{ uri: item.photo }} style={s.carouselImg} resizeMode="cover" />
            <View style={s.carouselInfo}>
              <Text numberOfLines={1} style={s.carouselName}>{item.name}</Text>
              <Text style={s.carouselPrice}>₹{Number(item.price).toLocaleString()}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

// ── Heart button ───────────────────────────────────────────────────────────────
function HeartBtn({ small = false }: { small?: boolean }) {
  const [liked, setLiked] = React.useState(false);
  const sc = React.useRef(new Animated.Value(1)).current;
  const tap = () => {
    Animated.sequence([
      Animated.spring(sc, { toValue: 1.5, useNativeDriver: true, speed: 50 }),
      Animated.spring(sc, { toValue: 1,   useNativeDriver: true, speed: 25 }),
    ]).start();
    setLiked(v => !v);
  };
  const size = small ? 24 : 28;
  return (
    <TouchableOpacity onPress={tap}
      style={[s.heartBtn, { width: size, height: size, borderRadius: size / 2 }]}
      activeOpacity={0.85}>
      <Animated.Text style={{ transform: [{ scale: sc }], fontSize: small ? 11 : 14, color: liked ? PINK : '#fff' }}>
        {liked ? '♥' : '♡'}
      </Animated.Text>
    </TouchableOpacity>
  );
}

// ── 2-col masonry card (default grid) ─────────────────────────────────────────
function GridCard2({ item, onPress }: { item: MasonryItem; onPress: () => void }) {
  const p    = Number(item.price) || 0;
  const m    = Number(item.mrp)   || 0;
  const disc = m > p ? Math.round(((m - p) / m) * 100) : 0;
  return (
    <Pressable onPress={onPress} style={[s.card2, { width: COL2_W, marginBottom: 12 }]}>
      <View style={{ height: item.imgHeight, borderRadius: 13, overflow: 'hidden', backgroundColor: BORDER }}>
        <Image source={{ uri: item.photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        <HeartBtn />
        {disc > 0 && <View style={s.discBadge}><Text style={s.discText}>{disc}% off</Text></View>}
      </View>
      <View style={s.cardInfo}>
        <Text numberOfLines={2} style={s.cardName}>{item.name}</Text>
        <View style={s.priceRow}>
          <Text style={s.cardPrice}>₹{p.toLocaleString()}</Text>
          {m > p && <Text style={s.cardMrp}>₹{m.toLocaleString()}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

// ── 3-col search result card (compact, no stagger) ────────────────────────────
function SearchCard({ item, onPress }: { item: MasonryItem; onPress: () => void }) {
  const enterAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.88)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(enterAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, tension: 80, friction: 10, useNativeDriver: true }),
    ]).start();
  }, []);

  const p    = Number(item.price) || 0;
  const m    = Number(item.mrp)   || 0;
  const disc = m > p ? Math.round(((m - p) / m) * 100) : 0;

  return (
    <Animated.View style={{ width: COL3_W, marginBottom: 10, opacity: enterAnim, transform: [{ scale: scaleAnim }] }}>
      <Pressable onPress={onPress} style={s.card3}>
        <View style={{ height: item.imgHeight, borderRadius: 10, overflow: 'hidden', backgroundColor: BORDER }}>
          <Image source={{ uri: item.photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          <HeartBtn small />
          {disc > 0 && (
            <View style={[s.discBadge, { paddingHorizontal: 4, paddingVertical: 1 }]}>
              <Text style={[s.discText, { fontSize: 8 }]}>{disc}%</Text>
            </View>
          )}
        </View>
        <View style={[s.cardInfo, { padding: 6 }]}>
          <Text numberOfLines={1} style={[s.cardName, { fontSize: 10, lineHeight: 13 }]}>{item.name}</Text>
          <Text style={[s.cardPrice, { fontSize: 11 }]}>₹{p.toLocaleString()}</Text>
          {m > p && <Text style={[s.cardMrp, { fontSize: 9 }]}>₹{m.toLocaleString()}</Text>}
        </View>
      </Pressable>
    </Animated.View>
  );
}

// ── 2-col staggered masonry ────────────────────────────────────────────────────
function MasonryGrid2({ items, onPress }: { items: MasonryItem[]; onPress: (id: number) => void }) {
  const left  = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);
  return (
    <View style={s.masonryRow}>
      <View style={{ width: COL2_W }}>
        {left.map(item => <GridCard2 key={item.id} item={item} onPress={() => onPress(item.id)} />)}
      </View>
      <View style={{ width: COL2_W, marginTop: 28 }}>
        {right.map(item => <GridCard2 key={item.id} item={item} onPress={() => onPress(item.id)} />)}
      </View>
    </View>
  );
}

// ── 3-col search results grid ──────────────────────────────────────────────────
function SearchGrid({ items, onPress }: { items: MasonryItem[]; onPress: (id: number) => void }) {
  // Group into rows of 3
  const rows: MasonryItem[][] = [];
  for (let i = 0; i < items.length; i += 3) {
    rows.push(items.slice(i, i + 3));
  }
  return (
    <View style={{ paddingHorizontal: H_PAD }}>
      {rows.map((row, ri) => (
        <View key={ri} style={{ flexDirection: 'row', gap: COL3_GAP }}>
          {row.map(item => (
            <SearchCard key={item.id} item={item} onPress={() => onPress(item.id)} />
          ))}
          {/* Fill empty slots in last row */}
          {row.length < 3 && Array.from({ length: 3 - row.length }).map((_, fi) => (
            <View key={`fill-${fi}`} style={{ width: COL3_W }} />
          ))}
        </View>
      ))}
    </View>
  );
}

// ── Category pills ─────────────────────────────────────────────────────────────
function CategoryTabs({ categories, selected, onSelect }: {
  categories: Category[]; selected: number | null; onSelect: (id: number | null) => void;
}) {
  const ALL = { id: -1, name: 'All' };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="always"
      contentContainerStyle={s.tabsRow}
    >
      {[ALL, ...categories].map(cat => {
        const active = cat.id === -1 ? selected === null : selected === cat.id;
        return (
          <TouchableOpacity
            key={cat.id}
            onPress={() => onSelect(cat.id === -1 ? null : cat.id)}
            style={[s.pill, active && s.pillActive]}
            activeOpacity={0.75}
          >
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
  imgHeight: isSearch ? H3_POOL[idx % H3_POOL.length] : H2_POOL[idx % H2_POOL.length],
});

// ── Main screen ────────────────────────────────────────────────────────────────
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

  // ── KEYBOARD FOCUS FIX: ref stays alive across re-renders ──
  const inputRef  = React.useRef<TextInput>(null);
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

  const handleClear = () => {
    setQuery('');
    setSearchResults([]);
    inputRef.current?.focus(); // keep keyboard open after clear
  };

  const defaultPool   = React.useMemo(() => flattenProducts([...newItems, ...popular]), [newItems, popular]);

  // Filter by selected category — each Product has a categories array
  const filteredPool  = React.useMemo(() => {
    if (selectedCat === null) return defaultPool;
    return defaultPool.filter(p => {
      // Products may have categories as array of {id, name} or flat category_id
      const cats = (p as any).categories;
      if (Array.isArray(cats)) return cats.some((c: any) => c.id === selectedCat || c === selectedCat);
      const catId = (p as any).category_id ?? (p as any).category?.id;
      return catId === selectedCat;
    });
  }, [defaultPool, selectedCat]);
  const gridItems     = React.useMemo(() => filteredPool.map((p, i) => toMasonry(p, i, false)), [filteredPool]);
  const carouselItems = React.useMemo(() => defaultPool.slice(0, 16).map((p, i) => toMasonry(p, i, false)), [defaultPool]);

  // Search results mapped to compact 3-col heights
  const searchItems = React.useMemo(() => searchResults.map((r, i) => toMasonry(r, i, true)), [searchResults]);

  const isSearchMode = query.trim().length >= 2;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={s.screen}>

        {/* ── FIXED HEADER ── */}
        <View style={s.fixedHeader}>
          <View style={s.titleRow}>
            <View>
              <Text style={s.headerTitle}>Explore</Text>
              <Text style={s.headerSub}>Discover what's trending</Text>
            </View>
          </View>

          {/* Search row: Cancel is ALWAYS rendered, just hidden — so searchBox flex never shifts */}
          <View style={s.searchRow}>
            <View style={[s.searchBox, isSearchMode && s.searchBoxActive]}>
              <Text style={{ fontSize: 16, color: isSearchMode ? DARK : MUTED, lineHeight: 20 }}>⌕</Text>
              <TextInput
                ref={inputRef}
                value={query}
                onChangeText={setQuery}
                placeholder="Search products…"
                placeholderTextColor="#BBBBBB"
                style={s.searchInput}
                returnKeyType="search"
                blurOnSubmit={false}
                autoCorrect={false}
                autoCapitalize="none"
                importantForAutofill="no"
              />
              {query.length > 0 && (
                <TouchableOpacity
                  onPress={handleClear}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <View style={s.clearBtn}>
                    <Text style={{ color: DARK, fontSize: 10, fontWeight: '900' }}>✕</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>

            {/*
              Cancel ALWAYS in layout (pointerEvents none when hidden) so the
              searchBox flex:1 width NEVER changes → no layout recalc → no blur
            */}
            <TouchableOpacity
              onPress={() => { setQuery(''); setSearchResults([]); Keyboard.dismiss(); }}
              style={[s.cancelBtn, { opacity: isSearchMode ? 1 : 0 }]}
              pointerEvents={isSearchMode ? 'auto' : 'none'}
            >
              <Text style={s.cancelTxt}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── SCROLLABLE BODY (below fixed header) ─────────────────────────── */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="on-drag"
          contentContainerStyle={s.scrollContent}
        >
          {/* DEFAULT MODE */}
          {!isSearchMode && (
            <>
              <CategoryTabs
                categories={categories}
                selected={selectedCat}
                onSelect={setSelectedCat}
              />
              {carouselItems.length > 0 && (
                <SlowCarousel items={carouselItems} label="New Arrivals" />
              )}
              <View style={s.sectionHeader}>
                <Text style={s.sectionTitle}>
                  {selectedCat === null
                    ? 'All Products'
                    : (categories.find(c => c.id === selectedCat)?.name ?? 'Products')}
                </Text>
                <Text style={s.sectionCount}>
                  {gridItems.length} item{gridItems.length !== 1 ? 's' : ''}
                </Text>
              </View>
              <MasonryGrid2
                items={gridItems}
                onPress={id => router.push(`/storefront/${id}` as never)}
              />
            </>
          )}

          {/* SEARCH MODE */}
          {isSearchMode && (
            <>
              {searching && (
                <View style={s.stateWrap}>
                  <ActivityIndicator color={DARK} size="small" />
                  <Text style={s.stateText}>Searching…</Text>
                </View>
              )}

              {!searching && searchError && (
                <View style={s.stateWrap}>
                  <Text style={{ fontSize: 28 }}>😕</Text>
                  <Text style={s.stateText}>Something went wrong</Text>
                </View>
              )}

              {!searching && !searchError && (
                <View style={s.sectionHeader}>
                  <Text style={s.sectionTitle}>
                    {searchItems.length > 0
                      ? `${searchItems.length} results`
                      : `No results for "${query}"`}
                  </Text>
                  {searchItems.length > 0 && (
                    <View style={s.resultsBadge}>
                      <Text style={s.resultsBadgeText}>⚡ {searchItems.length}</Text>
                    </View>
                  )}
                </View>
              )}

              {!searching && searchItems.length > 0 && (
                <SearchGrid
                  items={searchItems}
                  onPress={id => router.push(`/storefront/${id}` as never)}
                />
              )}
            </>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const FIXED_HEADER_H = Platform.OS === 'ios' ? 130 : 110;

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },

  // Fixed header sits above the ScrollView, never remounts
  fixedHeader: {
    paddingTop:    Platform.OS === 'ios' ? 54 : 16,
    paddingBottom: 10,
    paddingHorizontal: H_PAD,
    backgroundColor: BG,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: BORDER,
    // Subtle shadow so it reads as floating above scroll content
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    zIndex: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  headerTitle: { fontSize: 26, fontWeight: '900', color: DARK, letterSpacing: -0.8 },
  headerSub:   { fontSize: 12, color: MUTED, marginTop: 1 },

  // Search row — stable flex container, Cancel slides in without shifting TextInput
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: SURFACE, borderRadius: 12,
    borderWidth: 1.5, borderColor: BORDER,
    paddingHorizontal: 12, height: 44, gap: 8,
  },
  searchBoxActive: {
    borderColor: DARK,
    shadowColor: '#000', shadowOpacity: 0.07,
    shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  searchInput: { flex: 1, fontSize: 15, color: DARK, paddingVertical: 0 },
  clearBtn: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: '#E0E0E0',
    alignItems: 'center', justifyContent: 'center',
  },
  cancelBtn: { paddingVertical: 6, paddingLeft: 2 },
  cancelTxt: { fontSize: 14, color: DARK, fontWeight: '600' },

  // ScrollView content starts below fixed header
  scrollContent: { paddingTop: 14, paddingBottom: 60 },

  tabsRow: {
    flexDirection: 'row',      // ← CRITICAL: pills must be in a row
    alignItems: 'center',
    paddingHorizontal: H_PAD,
    paddingVertical: 2,
    gap: 8,
    marginBottom: 18,
  },
  pill:         { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50, backgroundColor: SURFACE, borderWidth: 1.5, borderColor: BORDER },
  pillActive:   { backgroundColor: DARK, borderColor: DARK },
  pillText:     { fontSize: 13, fontWeight: '600', color: MUTED },
  pillTextActive: { color: '#fff' },

  carouselHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: H_PAD, marginBottom: 10, gap: 12 },
  carouselLabel:  { fontSize: 10, fontWeight: '800', color: DARK, letterSpacing: 2.5, textTransform: 'uppercase' },
  carouselLine:   { flex: 1, height: 1, backgroundColor: BORDER },
  carouselCard: {
    width: CAROUSEL_W, height: CAROUSEL_H,
    borderRadius: 14, overflow: 'hidden', backgroundColor: SURFACE,
    borderWidth: 1, borderColor: BORDER,
  },
  carouselImg:   { width: '100%', height: '72%' },
  carouselInfo:  { padding: 8, gap: 2 },
  carouselName:  { fontSize: 11, color: MUTED },
  carouselPrice: { fontSize: 12, fontWeight: '800', color: DARK },

  masonryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: H_PAD, gap: COL2_GAP },
  card2: { borderRadius: 13, borderWidth: 1.5, borderColor: BORDER, backgroundColor: SURFACE, overflow: 'hidden' },
  card3: { borderRadius: 10, borderWidth: 1, borderColor: BORDER, backgroundColor: SURFACE, overflow: 'hidden' },

  heartBtn: {
    position: 'absolute', top: 6, right: 6,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center', justifyContent: 'center',
  },
  discBadge: {
    position: 'absolute', top: 6, left: 6,
    backgroundColor: LIME, borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2,
  },
  discText:  { fontSize: 9, fontWeight: '900', color: '#0E0E0E' },
  cardInfo:  { padding: 10, gap: 2 },
  cardName:  { fontSize: 12, fontWeight: '600', color: DARK, lineHeight: 16 },
  priceRow:  { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  cardPrice: { fontSize: 13, fontWeight: '800', color: DARK },
  cardMrp:   { fontSize: 11, color: '#CCC', textDecorationLine: 'line-through' },

  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: H_PAD, marginBottom: 12, minHeight: 28,
  },
  sectionTitle:     { fontSize: 15, fontWeight: '800', color: DARK, letterSpacing: -0.3 },
  sectionCount:     { fontSize: 12, color: MUTED, fontWeight: '600' },
  resultsBadge:     { backgroundColor: LIME, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  resultsBadgeText: { fontSize: 11, fontWeight: '800', color: '#0E0E0E' },

  stateWrap: { alignItems: 'center', paddingTop: 50, paddingBottom: 20, gap: 10 },
  stateText: { fontSize: 14, color: MUTED, fontWeight: '500' },
});

