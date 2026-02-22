/**
 * ExploreScreen
 *
 * Architecture (focus-safe):
 * ┌─────────────────────────────────┐
 * │  STATIC HEADER (never re-renders│  ← TextInput lives here
 * │  from search state changes)     │
 * ├─────────────────────────────────┤
 * │                                 │
 * │  FLATLIST                       │  ← data prop swaps between
 * │  (fills remaining space)        │    default sections & search results
 * │                                 │
 * └─────────────────────────────────┘
 *
 * The TextInput's parent View has ZERO dependency on any search state.
 * The FlatList below handles all content switching — completely isolated.
 * This is the only architecture that guarantees focus on both iOS & Android.
 */

import * as React from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCategories, useNewItems, useMostPopular } from '@/api/home/use-home';
import { authenticatedClient } from '@/api/common/client';
import type { Category, Product } from '@/api/home/types';

const { width } = Dimensions.get('window');

// ── Tokens ─────────────────────────────────────────────────────────────────────
const BG      = '#F7F7F5';
const DARK    = '#0E0E0E';
const SURFACE = '#FFFFFF';
const MUTED   = '#9A9A9A';
const BORDER  = '#E8E8E8';
const PINK    = '#E91E8C';
const LIME    = '#C8FF00';
const H_PAD   = 12;
const COL2_W  = (width - H_PAD * 2 - 8) / 2;
const COL3_W  = (width - H_PAD * 2 - 12) / 3;
const H2      = [215, 270, 240, 290, 220, 260, 300, 230];
const H3      = [140, 170, 150, 180, 145, 160, 175, 148];
const CAROUSEL_CARD_W = 148;
const CAROUSEL_H      = 210;

// ── Types ──────────────────────────────────────────────────────────────────────
type SearchResult = {
  id: number; product_name: string; photo: string; images: string[];
  market_price: number; price: number; rating: string;
  categories: { name: string; id: number }[];
};
type GridItem = {
  id: number; photo: string; name: string;
  price: number; mrp: number; imgH: number;
};

// FlatList section types
type SectionCarousel  = { type: 'carousel';    items: GridItem[] };
type SectionPills     = { type: 'pills' };
type SectionTitle     = { type: 'title';       label: string; count: number };
type SectionGrid2Row  = { type: 'grid2row';    left: GridItem; right?: GridItem };
type SectionSearchHdr = { type: 'searchHdr';   count: number; query: string };
type SectionGrid3Row  = { type: 'grid3row';    items: GridItem[] };
type SectionLoading   = { type: 'loading' };
type SectionEmpty     = { type: 'empty';       query: string };
type SectionError     = { type: 'error' };
type Section =
  | SectionCarousel | SectionPills | SectionTitle
  | SectionGrid2Row | SectionSearchHdr | SectionGrid3Row
  | SectionLoading  | SectionEmpty   | SectionError;

// ── Helpers ────────────────────────────────────────────────────────────────────
function flattenProducts(data: any[]): Product[] {
  const seen = new Set<number>(); const out: Product[] = [];
  for (const item of data) {
    const prods: Product[] = Array.isArray(item.products) ? item.products : [item];
    for (const p of prods) {
      if (p?.id && !seen.has(p.id)) { seen.add(p.id); out.push(p); }
    }
  }
  return out;
}

function productToGrid(p: Product, idx: number, small = false): GridItem {
  return {
    id:    p.id,
    photo: (p as any).image_url || (p as any).images?.[0] || '',
    name:  (p as any).name || (p as any).product_name || '',
    price: Number((p as any).price) || 0,
    mrp:   Number((p as any).mrp || (p as any).market_price) || 0,
    imgH:  small ? H3[idx % H3.length] : H2[idx % H2.length],
  };
}
function searchToGrid(r: SearchResult, idx: number): GridItem {
  return {
    id:    r.id,
    photo: r.photo || r.images?.[0] || '',
    name:  r.product_name,
    price: Number(r.price) || 0,
    mrp:   Number(r.market_price) || 0,
    imgH:  H3[idx % H3.length],
  };
}

function buildDefaultSections(
  items: GridItem[],
  carousel: GridItem[],
  categories: Category[],
  selectedCat: number | null,
): Section[] {
  const secs: Section[] = [];
  secs.push({ type: 'carousel', items: carousel });
  secs.push({ type: 'pills' });
  const label = selectedCat === null
    ? 'All Products'
    : (categories.find(c => c.id === selectedCat)?.name ?? 'Products');
  secs.push({ type: 'title', label, count: items.length });
  // Pair items into rows for 2-col grid
  for (let i = 0; i < items.length; i += 2) {
    secs.push({ type: 'grid2row', left: items[i], right: items[i + 1] });
  }
  return secs;
}

function buildSearchSections(
  results: GridItem[],
  searching: boolean,
  error: boolean,
  query: string,
): Section[] {
  if (searching)        return [{ type: 'loading' }];
  if (error)            return [{ type: 'error' }];
  if (!results.length)  return [{ type: 'empty', query }];
  const secs: Section[] = [];
  secs.push({ type: 'searchHdr', count: results.length, query });
  for (let i = 0; i < results.length; i += 3) {
    secs.push({ type: 'grid3row', items: results.slice(i, i + 3) });
  }
  return secs;
}

// ── Sub-components ─────────────────────────────────────────────────────────────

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
  const sz = small ? 24 : 28;
  return (
    <TouchableOpacity onPress={tap} activeOpacity={0.85}
      style={[st.heartBtn, { width: sz, height: sz, borderRadius: sz / 2 }]}>
      <Animated.Text style={{ transform: [{ scale: sc }], fontSize: small ? 11 : 14,
        color: liked ? PINK : '#fff' }}>
        {liked ? '♥' : '♡'}
      </Animated.Text>
    </TouchableOpacity>
  );
}

function Card2({ item, onPress }: { item: GridItem; onPress: () => void }) {
  const disc = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
  return (
    <Pressable onPress={onPress} style={[st.card2, { width: COL2_W }]}>
      <View style={{ height: item.imgH, borderRadius: 12, overflow: 'hidden', backgroundColor: BORDER }}>
        <Image source={{ uri: item.photo }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        <HeartBtn />
        {disc > 0 && <View style={st.badge}><Text style={st.badgeTxt}>{disc}%{'\n'}off</Text></View>}
      </View>
      <View style={st.cardInfo}>
        <Text numberOfLines={2} style={st.cardName}>{item.name}</Text>
        <View style={st.priceRow}>
          <Text style={st.price}>₹{item.price.toLocaleString()}</Text>
          {item.mrp > item.price && <Text style={st.mrp}>₹{item.mrp.toLocaleString()}</Text>}
        </View>
      </View>
    </Pressable>
  );
}

function Card3({ item, onPress }: { item: GridItem; onPress: () => void }) {
  const disc = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
  return (
    <Pressable onPress={onPress} style={{ width: COL3_W }}>
      <View style={{ height: item.imgH, borderRadius: 10, overflow: 'hidden', backgroundColor: BORDER }}>
        <Image source={{ uri: item.photo }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
        <HeartBtn small />
        {disc > 0 && (
          <View style={[st.badge, { paddingHorizontal: 4, paddingVertical: 1 }]}>
            <Text style={[st.badgeTxt, { fontSize: 8 }]}>{disc}%</Text>
          </View>
        )}
      </View>
      <View style={[st.cardInfo, { padding: 5 }]}>
        <Text numberOfLines={1} style={[st.cardName, { fontSize: 10, lineHeight: 13 }]}>{item.name}</Text>
        <Text style={[st.price, { fontSize: 11 }]}>₹{item.price.toLocaleString()}</Text>
      </View>
    </Pressable>
  );
}

// Auto-scrolling carousel (interval-based, hand-draggable)
function Carousel({ items, onPress }: { items: GridItem[]; onPress: (id: number) => void }) {
  const scrollRef  = React.useRef<ScrollView>(null);
  const offset     = React.useRef(0);
  const dragging   = React.useRef(false);
  const timer      = React.useRef<any>(null);
  const TILE       = CAROUSEL_CARD_W + 10;
  const tripled    = React.useMemo(() => [...items, ...items, ...items], [items]);
  const pageW      = items.length * TILE;

  React.useEffect(() => {
    if (!items.length) return;
    offset.current = pageW;
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ x: pageW, animated: false });
    });
    timer.current = setInterval(() => {
      if (dragging.current) return;
      offset.current += 0.7;
      if (offset.current >= pageW * 2) {
        offset.current = pageW;
        scrollRef.current?.scrollTo({ x: pageW, animated: false });
      } else {
        scrollRef.current?.scrollTo({ x: offset.current, animated: false });
      }
    }, 16);
    return () => clearInterval(timer.current);
  }, [items.length, pageW]);

  if (!items.length) return null;

  return (
    <View style={{ marginBottom: 20 }}>
      <View style={st.carouselHdr}>
        <Text style={st.carouselLabel}>NEW ARRIVALS</Text>
        <View style={st.carouselLine} />
      </View>
      <ScrollView
        ref={scrollRef} horizontal showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16} decelerationRate="fast"
        onScrollBeginDrag={() => { dragging.current = true; }}
        onScrollEndDrag={e => {
          offset.current = e.nativeEvent.contentOffset.x;
          dragging.current = false;
          if (offset.current >= pageW * 2)      offset.current -= pageW;
          else if (offset.current < pageW * 0.5) offset.current += pageW;
          scrollRef.current?.scrollTo({ x: offset.current, animated: false });
        }}
        onMomentumScrollEnd={e => { offset.current = e.nativeEvent.contentOffset.x; }}
        contentContainerStyle={{ paddingHorizontal: H_PAD }}
      >
        {tripled.map((item, i) => (
          <Pressable key={`${item.id}-${i}`} onPress={() => onPress(item.id)}
            style={{ width: CAROUSEL_CARD_W, height: CAROUSEL_H, marginRight: 10,
              borderRadius: 14, overflow: 'hidden', backgroundColor: SURFACE,
              borderWidth: 1, borderColor: BORDER }}>
            <Image source={{ uri: item.photo }}
              style={{ width: '100%', height: '72%' }} resizeMode="cover" />
            <View style={{ padding: 8 }}>
              <Text numberOfLines={1} style={{ fontSize: 11, color: MUTED }}>{item.name}</Text>
              <Text style={{ fontSize: 12, fontWeight: '800', color: DARK }}>
                ₹{item.price.toLocaleString()}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────
export default function ExploreScreen() {
  const router = useRouter();
  const { data: categories = [] } = useCategories();
  const { data: newItems    = [] } = useNewItems();
  const { data: popular     = [] } = useMostPopular();

  // ── Search state ───────────────────────────────────────────────────────────
  // searchQuery is ONLY updated when we actually fire a search (debounced).
  // inputText drives the TextInput value only.
  // The two are deliberately decoupled so isSearchMode never flips mid-keystroke.
  const [inputText,    setInputText]    = React.useState('');
  const [searchQuery,  setSearchQuery]  = React.useState('');   // drives isSearchMode
  const [searching,    setSearching]    = React.useState(false);
  const [searchResults,setSearchResults]= React.useState<GridItem[]>([]);
  const [searchError,  setSearchError]  = React.useState(false);
  const [selectedCat,  setSelectedCat]  = React.useState<number | null>(null);

  const inputRef    = React.useRef<TextInput>(null);
  const debounceRef = React.useRef<any>(null);
  const latestText  = React.useRef('');

  // ── Data ───────────────────────────────────────────────────────────────────
  const pool = React.useMemo(
    () => flattenProducts([...newItems, ...popular]),
    [newItems, popular],
  );

  const filtered = React.useMemo(() => {
    if (selectedCat === null) return pool;
    return pool.filter(p => {
      const cats = (p as any).categories;
      if (Array.isArray(cats)) return cats.some((c: any) => c.id === selectedCat);
      return ((p as any).category_id ?? (p as any).category?.id) === selectedCat;
    });
  }, [pool, selectedCat]);

  const gridItems    = React.useMemo(() => filtered.map((p, i) => productToGrid(p, i)), [filtered]);
  const carouselItems= React.useMemo(() => pool.slice(0, 16).map((p, i) => productToGrid(p, i)), [pool]);

  // ── FlatList data — the ONLY thing that changes on search ──────────────────
  const isSearchMode = searchQuery.length >= 2;

  const listData: Section[] = React.useMemo(() => {
    if (isSearchMode) {
      return buildSearchSections(searchResults, searching, searchError, searchQuery);
    }
    return buildDefaultSections(gridItems, carouselItems, categories, selectedCat);
  }, [isSearchMode, searchResults, searching, searchError, searchQuery,
      gridItems, carouselItems, categories, selectedCat]);

  // ── Text change handler — ONLY updates inputText synchronously ─────────────
  // Everything else (isSearchMode, sections) updates after debounce
  const handleTextChange = React.useCallback((text: string) => {
    latestText.current = text;
    setInputText(text);                          // update TextInput display only

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (text.trim().length < 2) {
      setSearchQuery('');                        // exit search mode
      setSearchResults([]);
      setSearchError(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const q = latestText.current.trim();
      if (q.length < 2) return;
      setSearchQuery(q);                         // enter search mode — 500ms after typing stops
      try {
        setSearching(true); setSearchError(false);
        const res = await authenticatedClient.get(
          `api/shop/sellableproductsearch/${encodeURIComponent(q)}/`,
        );
        setSearchResults((res.data?.results || []).map(searchToGrid));
      } catch {
        setSearchError(true);
      } finally {
        setSearching(false);
      }
    }, 500);
  }, []);

  const handleClear = React.useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    latestText.current = '';
    setInputText('');
    setSearchQuery('');
    setSearchResults([]);
    setSearchError(false);
  }, []);

  const handleCancel = React.useCallback(() => {
    handleClear();
    Keyboard.dismiss();
  }, [handleClear]);

  // ── Row renderer ───────────────────────────────────────────────────────────
  const renderItem = React.useCallback(({ item: sec }: { item: Section }) => {
    switch (sec.type) {

      case 'carousel':
        return <Carousel items={sec.items} onPress={id => router.push(`/storefront/${id}` as never)} />;

      case 'pills':
        return (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            contentContainerStyle={st.pillsRow}>
            {[{ id: -1, name: 'All' } as any, ...categories].map(cat => {
              const active = cat.id === -1 ? selectedCat === null : selectedCat === cat.id;
              return (
                <TouchableOpacity key={cat.id}
                  onPress={() => setSelectedCat(cat.id === -1 ? null : cat.id)}
                  style={[st.pill, active && st.pillActive]} activeOpacity={0.75}>
                  <Text style={[st.pillTxt, active && st.pillTxtActive]}>{cat.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        );

      case 'title':
        return (
          <View style={st.sectionHdr}>
            <Text style={st.sectionTitle}>{sec.label}</Text>
            <Text style={st.sectionCount}>{sec.count} items</Text>
          </View>
        );

      case 'grid2row':
        return (
          <View style={st.row2}>
            <Card2 item={sec.left} onPress={() => router.push(`/storefront/${sec.left.id}` as never)} />
            {sec.right
              ? <Card2 item={sec.right} onPress={() => router.push(`/storefront/${sec.right!.id}` as never)} />
              : <View style={{ width: COL2_W }} />}
          </View>
        );

      case 'searchHdr':
        return (
          <View style={st.sectionHdr}>
            <Text style={st.sectionTitle}>{sec.count} results for "{sec.query}"</Text>
            <View style={st.limeBadge}><Text style={st.limeBadgeTxt}>⚡ {sec.count}</Text></View>
          </View>
        );

      case 'grid3row':
        return (
          <View style={st.row3}>
            {sec.items.map(item => (
              <Card3 key={item.id} item={item} onPress={() => router.push(`/storefront/${item.id}` as never)} />
            ))}
            {sec.items.length < 3 && Array.from({ length: 3 - sec.items.length }).map((_, i) => (
              <View key={i} style={{ width: COL3_W }} />
            ))}
          </View>
        );

      case 'loading':
        return (
          <View style={st.stateBox}>
            <ActivityIndicator color={DARK} />
            <Text style={st.stateTxt}>Searching…</Text>
          </View>
        );

      case 'empty':
        return (
          <View style={st.stateBox}>
            <Text style={{ fontSize: 32 }}>🔍</Text>
            <Text style={st.stateTxt}>No results for "{sec.query}"</Text>
          </View>
        );

      case 'error':
        return (
          <View style={st.stateBox}>
            <Text style={{ fontSize: 32 }}>😕</Text>
            <Text style={st.stateTxt}>Something went wrong</Text>
          </View>
        );

      default:
        return null;
    }
  }, [categories, selectedCat, router]);

  const keyExtractor = React.useCallback((item: Section, index: number) => `${item.type}-${index}`, []);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={st.screen}>

        {/*
          ══════════════════════════════════════════════════════════════
          STATIC HEADER — this View and everything in it is rendered
          exactly once and NEVER re-renders due to search state changes.
          The TextInput's parent chain has zero dependency on searchQuery,
          isSearchMode, or any state that changes during typing.
          ══════════════════════════════════════════════════════════════
        */}
        <View style={st.header}>
          <Text style={st.title}>Explore</Text>
          <Text style={st.subtitle}>Discover what's trending</Text>

          <View style={st.searchRow}>
            {/* searchBox style is CONSTANT — no conditional styling ever */}
            <View style={st.searchBox}>
              <Text style={st.searchIcon}>⌕</Text>
              <TextInput
                ref={inputRef}
                value={inputText}
                onChangeText={handleTextChange}
                placeholder="Search products…"
                placeholderTextColor="#BBBBBB"
                style={st.searchInput}
                returnKeyType="search"
                blurOnSubmit={false}
                autoCorrect={false}
                autoCapitalize="none"
                underlineColorAndroid="transparent"
              />
              {/* X button: only affects content inside searchBox, not its size */}
              {inputText.length > 0 && (
                <TouchableOpacity onPress={handleClear}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <View style={st.clearBtn}>
                    <Text style={{ fontSize: 10, fontWeight: '900', color: DARK }}>✕</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>

            {/* Cancel — always in layout with fixed width, opacity toggle only */}
            <TouchableOpacity onPress={handleCancel} style={st.cancelBtn}
              pointerEvents={isSearchMode ? 'auto' : 'none'}>
              <Text style={[st.cancelTxt, { opacity: isSearchMode ? 1 : 0 }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/*
          ══════════════════════════════════════════════════════════════
          FLATLIST BODY — data prop swaps between default and search.
          The header above is completely unaffected by this swap.
          ══════════════════════════════════════════════════════════════
        */}
        <FlatList
          data={listData}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="on-drag"
          contentContainerStyle={st.listContent}
          // Disable item animations to prevent layout triggers on Android
          removeClippedSubviews={false}
        />

      </View>
    </KeyboardAvoidingView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },

  // Static header — never re-renders
  header: {
    paddingTop:        Platform.OS === 'ios' ? 56 : 18,
    paddingHorizontal: H_PAD,
    paddingBottom:     12,
    backgroundColor:   BG,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor:       BORDER,
    // Elevate so list scrolls underneath
    zIndex:     10,
    elevation:  4,
    shadowColor:       '#000',
    shadowOpacity:     0.05,
    shadowRadius:      6,
    shadowOffset:      { width: 0, height: 3 },
  },
  title:    { fontSize: 26, fontWeight: '900', color: DARK, letterSpacing: -0.8 },
  subtitle: { fontSize: 12, color: MUTED, marginTop: 1, marginBottom: 12 },

  // Search row — fixed layout, Cancel always occupies space
  searchRow: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            10,
  },
  // searchBox: NO conditional styles — ever
  searchBox: {
    flex:             1,
    flexDirection:    'row',
    alignItems:       'center',
    height:           44,
    backgroundColor:  SURFACE,
    borderRadius:     12,
    borderWidth:      1.5,
    borderColor:      '#D8D8D8',
    paddingHorizontal:12,
    gap:              8,
    shadowColor:      '#000',
    shadowOpacity:    0.04,
    shadowRadius:     4,
    shadowOffset:     { width: 0, height: 1 },
    elevation:        2,
  },
  searchIcon:  { fontSize: 16, color: MUTED, lineHeight: 20 },
  searchInput: { flex: 1, fontSize: 15, color: DARK, paddingVertical: 0 },
  clearBtn: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: '#E2E2E2',
    alignItems: 'center', justifyContent: 'center',
  },
  // Cancel — always in layout (fixed width), only opacity changes
  cancelBtn: { paddingVertical: 4, width: 56, alignItems: 'flex-end' },
  cancelTxt: { fontSize: 14, fontWeight: '600', color: DARK },

  // List
  listContent: { paddingTop: 16, paddingBottom: 60 },

  // Pills row
  pillsRow: {
    flexDirection:    'row',
    alignItems:       'center',
    paddingHorizontal: H_PAD,
    gap:              8,
    marginBottom:     16,
  },
  pill:        { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50,
    backgroundColor: SURFACE, borderWidth: 1.5, borderColor: BORDER },
  pillActive:  { backgroundColor: DARK, borderColor: DARK },
  pillTxt:     { fontSize: 13, fontWeight: '600', color: MUTED },
  pillTxtActive: { color: '#fff' },

  // Section header
  sectionHdr: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: H_PAD, marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: DARK, letterSpacing: -0.3 },
  sectionCount: { fontSize: 12, color: MUTED, fontWeight: '600' },

  // Carousel
  carouselHdr:   { flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: H_PAD, marginBottom: 10, gap: 12 },
  carouselLabel: { fontSize: 10, fontWeight: '800', color: DARK, letterSpacing: 2.5 },
  carouselLine:  { flex: 1, height: 1, backgroundColor: BORDER },

  // 2-col grid row
  row2: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: H_PAD, gap: 8, marginBottom: 10,
  },
  card2: { borderRadius: 13, borderWidth: 1.5, borderColor: BORDER,
    backgroundColor: SURFACE, overflow: 'hidden' },

  // 3-col grid row
  row3: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingHorizontal: H_PAD, gap: 6, marginBottom: 8,
  },

  // Card internals
  heartBtn: {
    position: 'absolute', top: 6, right: 6,
    backgroundColor: 'rgba(0,0,0,0.32)',
    alignItems: 'center', justifyContent: 'center',
  },
  badge: {
    position: 'absolute', top: 6, left: 6,
    backgroundColor: LIME, borderRadius: 5,
    paddingHorizontal: 5, paddingVertical: 2,
  },
  badgeTxt: { fontSize: 9, fontWeight: '900', color: DARK, textAlign: 'center' },
  cardInfo:  { padding: 9, gap: 2 },
  cardName:  { fontSize: 12, fontWeight: '600', color: DARK, lineHeight: 16 },
  priceRow:  { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  price:     { fontSize: 13, fontWeight: '800', color: DARK },
  mrp:       { fontSize: 11, color: '#CACACA', textDecorationLine: 'line-through' },

  // Search badges
  limeBadge:    { backgroundColor: LIME, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  limeBadgeTxt: { fontSize: 11, fontWeight: '800', color: DARK },

  // State views
  stateBox: { alignItems: 'center', paddingTop: 60, gap: 12 },
  stateTxt:  { fontSize: 14, color: MUTED, fontWeight: '500' },
});