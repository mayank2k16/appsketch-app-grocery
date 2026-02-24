import * as React from 'react';
import {
  Dimensions, Image, Keyboard, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
  ActivityIndicator, Animated, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCategories, useNewItems, useMostPopular } from '@/api/home/use-home';
import { DrawerMenu } from '@/components/drawer-menu';
import { StorefrontHeaderWrapper } from '@/components/storefront/StorefrontHeaderWrapper';
import { authenticatedClient } from '@/api/common/client';
import type { Category, Product } from '@/api/home/types';

const { width: SW } = Dimensions.get('window');
const H_PAD  = 14;
const GAP    = 8;
const COL2_W = (SW - H_PAD * 2 - GAP) / 2;
const COL3_W = (SW - H_PAD * 2 - GAP * 2) / 3;
const CARD_W = 150;
const CARD_H = 210;
const IMGS2  = [210, 260, 235, 280, 215, 255, 245, 225];
const IMGS3  = [140, 165, 148, 172, 143, 158, 168, 145];

const C = {
  bg: '#F7F7F5', surface: '#FFFFFF', dark: '#0E0E0E',
  muted: '#9A9A9A', border: '#E8E8E8', pink: '#E91E8C', lime: '#C8FF00',
};

type GridItem = {
  id: number; photo: string; name: string;
  price: number; mrp: number; imgH: number;
};

// ── Data helpers ───────────────────────────────────────────────────────────────
function flattenProducts(raw: any[]): Product[] {
  const seen = new Set<number>(); const out: Product[] = [];
  for (const item of raw) {
    const arr: Product[] = Array.isArray(item.products) ? item.products : [item];
    for (const p of arr) {
      if (p?.id && !seen.has(p.id)) { seen.add(p.id); out.push(p); }
    }
  }
  return out;
}
function toGrid2(p: any, idx: number): GridItem {
  return {
    id: p.id,
    photo: p.image_url ?? p.images?.[0] ?? '',
    name: p.name ?? p.product_name ?? '',
    price: Number(p.price) || 0,
    mrp: Number(p.mrp ?? p.market_price) || 0,
    imgH: IMGS2[idx % IMGS2.length],
  };
}
function toGrid3(r: any, idx: number): GridItem {
  return {
    id: r.id,
    photo: r.photo ?? r.image_url ?? r.images?.[0] ?? '',
    name: r.product_name ?? r.name ?? '',
    price: Number(r.price) || 0,
    mrp: Number(r.market_price ?? r.mrp) || 0,
    imgH: IMGS3[idx % IMGS3.length],
  };
}

// ── HeartBtn ───────────────────────────────────────────────────────────────────
function HeartBtn({ small }: { small?: boolean }) {
  const [liked, set] = React.useState(false);
  const scale = React.useRef(new Animated.Value(1)).current;
  const sz = small ? 22 : 26;
  const tap = () => {
    set(v => !v);
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.45, useNativeDriver: true, speed: 50 }),
      Animated.spring(scale, { toValue: 1,    useNativeDriver: true, speed: 25 }),
    ]).start();
  };
  return (
    <TouchableOpacity
      onPress={tap}
      activeOpacity={0.8}
      style={[s.heart, { width: sz, height: sz, borderRadius: sz / 2 }]}
    >
      <Animated.Text style={{ transform: [{ scale }], fontSize: small ? 10 : 13, color: liked ? C.pink : '#fff' }}>
        {liked ? '♥' : '♡'}
      </Animated.Text>
    </TouchableOpacity>
  );
}

// ── ProductCard2 ───────────────────────────────────────────────────────────────
// KEY FIX: pointerEvents="none" on every child View/Text inside the card
// so touches pass through them up to the TouchableOpacity parent.
// The overlays (discTag, heart) handle their own events independently.
function ProductCard2({ item, onPress }: { item: GridItem; onPress: () => void }) {
  const disc = item.mrp > item.price
    ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => {
        console.log('[Explore] Card2 tapped id=' + item.id + ' name=' + item.name);
        onPress();
      }}
      style={[s.card2, { width: COL2_W }]}
    >
      {/* Image area */}
      <View style={{ height: item.imgH, borderRadius: 12, overflow: 'hidden', backgroundColor: C.border }}>
        {!!item.photo && (
          <Image
            source={{ uri: item.photo }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
        )}
        {/* pointerEvents box-none: passes touches down to parent TouchableOpacity
            EXCEPT on the heart button itself */}
        <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
          {disc > 0 && (
            <View style={s.discTag} pointerEvents="none">
              <Text style={s.discTagTxt}>{disc}%{'\n'}off</Text>
            </View>
          )}
          <HeartBtn />
        </View>
      </View>

      {/* Text info — pointerEvents none so text doesn't eat the tap */}
      <View style={s.cardBody} pointerEvents="none">
        <Text numberOfLines={2} style={s.cardName}>{item.name}</Text>
        <View style={s.priceRow}>
          <Text style={s.cardPrice}>
            {item.price > 0 ? `\u20B9${item.price.toLocaleString()}` : '—'}
          </Text>
          {item.mrp > item.price && (
            <Text style={s.cardMrp}>{`\u20B9${item.mrp.toLocaleString()}`}</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ── ProductCard3 ───────────────────────────────────────────────────────────────
function ProductCard3({ item, onPress }: { item: GridItem; onPress: () => void }) {
  const disc = item.mrp > item.price
    ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={() => {
        console.log('[Explore] Card3 tapped id=' + item.id + ' name=' + item.name);
        onPress();
      }}
      style={{ width: COL3_W }}
    >
      <View style={{ height: item.imgH, borderRadius: 10, overflow: 'hidden', backgroundColor: C.border }}>
        {!!item.photo && (
          <Image
            source={{ uri: item.photo }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
        )}
        <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
          {disc > 0 && (
            <View style={[s.discTag, { paddingHorizontal: 4, paddingVertical: 1 }]} pointerEvents="none">
              <Text style={[s.discTagTxt, { fontSize: 8 }]}>{disc}%</Text>
            </View>
          )}
          <HeartBtn small />
        </View>
      </View>
      <View style={[s.cardBody, { paddingHorizontal: 4, paddingVertical: 5 }]} pointerEvents="none">
        <Text numberOfLines={1} style={[s.cardName, { fontSize: 10, lineHeight: 13 }]}>{item.name}</Text>
        <Text style={[s.cardPrice, { fontSize: 11 }]}>
          {item.price > 0 ? `\u20B9${item.price.toLocaleString()}` : '—'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Carousel ───────────────────────────────────────────────────────────────────
function Carousel({ items, onPress }: { items: GridItem[]; onPress: (id: number) => void }) {
  const ref    = React.useRef<ScrollView>(null);
  const offset = React.useRef(0);
  const isDrag = React.useRef(false);
  const TILE   = CARD_W + 10;
  const triple = React.useMemo(() => [...items, ...items, ...items], [items]);
  const pageW  = items.length * TILE;

  React.useEffect(() => {
    if (!items.length) return;
    offset.current = pageW;
    requestAnimationFrame(() => ref.current?.scrollTo({ x: pageW, animated: false }));
    const id = setInterval(() => {
      if (isDrag.current) return;
      offset.current += 0.6;
      if (offset.current >= pageW * 2) {
        offset.current = pageW;
        ref.current?.scrollTo({ x: pageW, animated: false });
      } else {
        ref.current?.scrollTo({ x: offset.current, animated: false });
      }
    }, 16);
    return () => clearInterval(id);
  }, [items.length, pageW]);

  if (!items.length) return null;

  return (
    <View style={{ marginBottom: 24 }}>
      <View style={s.carouselHdr}>
        <Text style={s.carouselLabel}>NEW ARRIVALS</Text>
        <View style={s.carouselLine} />
      </View>
      <ScrollView
        ref={ref} horizontal showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16} decelerationRate="fast"
        onScrollBeginDrag={() => { isDrag.current = true; }}
        onScrollEndDrag={e => {
          offset.current = e.nativeEvent.contentOffset.x;
          isDrag.current = false;
          if (offset.current >= pageW * 2) offset.current -= pageW;
          else if (offset.current < pageW * 0.5) offset.current += pageW;
          ref.current?.scrollTo({ x: offset.current, animated: false });
        }}
        onMomentumScrollEnd={e => { offset.current = e.nativeEvent.contentOffset.x; }}
        contentContainerStyle={{ paddingHorizontal: H_PAD, gap: 10 }}
      >
        {triple.map((item, i) => (
          <TouchableOpacity
            key={`${item.id}-${i}`}
            activeOpacity={0.85}
            onPress={() => {
              console.log('[Explore] Carousel tapped id=' + item.id);
              onPress(item.id);
            }}
            style={s.carouselCard}
          >
            <Image source={{ uri: item.photo }} style={s.carouselImg} resizeMode="cover" />
            <View pointerEvents="none" style={{ padding: 8 }}>
              <Text numberOfLines={1} style={{ fontSize: 11, color: C.muted }}>{item.name}</Text>
              <Text style={{ fontSize: 12, fontWeight: '800', color: C.dark }}>
                {`\u20B9${item.price.toLocaleString()}`}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

// ── 2-col grid ─────────────────────────────────────────────────────────────────
function ProductGrid2({ items, onPress }: { items: GridItem[]; onPress: (id: number) => void }) {
  if (!items.length) {
    return (
      <View style={s.stateBox}>
        <Text style={{ fontSize: 32 }}>👗</Text>
        <Text style={s.stateTxt}>No products in this category</Text>
      </View>
    );
  }
  const rows: [GridItem, GridItem | null][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push([items[i], items[i + 1] ?? null]);
  return (
    <View style={{ gap: GAP }}>
      {rows.map(([left, right], ri) => (
        <View key={ri} style={s.row2}>
          <ProductCard2 item={left} onPress={() => onPress(left.id)} />
          {right
            ? <ProductCard2 item={right} onPress={() => onPress(right.id)} />
            : <View style={{ width: COL2_W }} />}
        </View>
      ))}
    </View>
  );
}

// ── 3-col search grid ──────────────────────────────────────────────────────────
function SearchGrid3({ items, onPress }: { items: GridItem[]; onPress: (id: number) => void }) {
  const rows: [GridItem, GridItem | null, GridItem | null][] = [];
  for (let i = 0; i < items.length; i += 3) rows.push([items[i], items[i + 1] ?? null, items[i + 2] ?? null]);
  return (
    <View style={{ gap: GAP }}>
      {rows.map(([a, b, c], ri) => (
        <View key={ri} style={s.row3}>
          <ProductCard3 item={a} onPress={() => onPress(a.id)} />
          {b ? <ProductCard3 item={b} onPress={() => onPress(b.id)} /> : <View style={{ width: COL3_W }} />}
          {c ? <ProductCard3 item={c} onPress={() => onPress(c.id)} /> : <View style={{ width: COL3_W }} />}
        </View>
      ))}
    </View>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────────
export default function ExploreScreen() {
  const router    = useRouter();
  const routerRef = React.useRef(router);
  React.useEffect(() => { routerRef.current = router; }, [router]);

  const navigate = React.useCallback((id: number) => {
    console.log('[Explore] navigate -> /storefront/' + id);
    try {
      routerRef.current.push(`/storefront/${id}` as never);
      console.log('[Explore] push succeeded');
    } catch (e) {
      console.log('[Explore] push FAILED:', e);
    }
  }, []);

  const [drawerOpen,    setDrawerOpen]    = React.useState(false);
  const [inputText,     setInputText]     = React.useState('');
  const [searchQuery,   setSearchQuery]   = React.useState('');
  const [searching,     setSearching]     = React.useState(false);
  const [searchResults, setSearchResults] = React.useState<GridItem[]>([]);
  const [searchError,   setSearchError]   = React.useState(false);
  const [selectedCat,   setSelectedCat]   = React.useState<number | null>(null);

  const debounce   = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestText = React.useRef('');

  const { data: rawCats  = [] } = useCategories();
  const { data: newItems = [] } = useNewItems();
  const { data: popular  = [] } = useMostPopular();

  const categories: Category[] = Array.isArray(rawCats) ? rawCats : [];

  const allProducts = React.useMemo(
    () => flattenProducts([...newItems, ...popular]),
    [newItems, popular],
  );

  const filtered = React.useMemo(() => {
    if (selectedCat === null) return allProducts;
    return allProducts.filter(p => {
      const cats = (p as any).categories;
      if (Array.isArray(cats)) return cats.some((c: any) => c.id === selectedCat);
      return ((p as any).category_id ?? (p as any).category?.id) === selectedCat;
    });
  }, [allProducts, selectedCat]);

  const gridItems     = React.useMemo(() => filtered.map(toGrid2), [filtered]);
  const carouselItems = React.useMemo(() => allProducts.slice(0, 16).map(toGrid2), [allProducts]);
  const isSearchMode  = searchQuery.length >= 2;

  const runSearch = React.useCallback(async (q: string) => {
    console.log('[Explore] runSearch:', q);
    setSearching(true); setSearchError(false);
    try {
      const res = await authenticatedClient.get(
        `api/shop/sellableproductsearch/${encodeURIComponent(q)}/`,
      );
      const results = (res.data?.results ?? []).map(toGrid3);
      console.log('[Explore] search got', results.length, 'results');
      setSearchResults(results);
    } catch (e) {
      console.log('[Explore] search error:', e);
      setSearchError(true);
    } finally {
      setSearching(false);
    }
  }, []);

  const onChangeText = React.useCallback((text: string) => {
    latestText.current = text;
    setInputText(text);
    if (debounce.current) clearTimeout(debounce.current);
    if (text.trim().length < 2) {
      setSearchQuery(''); setSearchResults([]); setSearchError(false); return;
    }
    debounce.current = setTimeout(() => {
      const q = latestText.current.trim();
      if (q.length >= 2) { setSearchQuery(q); runSearch(q); }
    }, 450);
  }, [runSearch]);

  const clearSearch = React.useCallback(() => {
    if (debounce.current) clearTimeout(debounce.current);
    latestText.current = '';
    setInputText(''); setSearchQuery(''); setSearchResults([]); setSearchError(false);
  }, []);

  const cancelSearch = React.useCallback(() => {
    clearSearch(); Keyboard.dismiss();
  }, [clearSearch]);

  return (
    <StorefrontHeaderWrapper screenName="explore" onMenuPress={() => setDrawerOpen(true)}>
      <DrawerMenu visible={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <View style={s.root}>

        {/* ── HEADER
            CRITICAL: No elevation on Android. Android elevation creates a
            native shadow layer that physically intercepts touches on everything
            rendered below it in z-order, even outside the View's visible bounds.
            Use borderBottom instead of shadow for the separator on Android.
        ── */}
        <View style={s.header}>
          <Text style={s.title}>Explore</Text>
          <Text style={s.subtitle}>Discover what's trending</Text>

          <View style={s.searchRow}>
            <View style={s.searchBox}>
              <Text style={s.searchIcon}>⌕</Text>
              <TextInput
                value={inputText}
                onChangeText={onChangeText}
                placeholder="Search products…"
                placeholderTextColor="#BBBBBB"
                style={s.searchInput}
                returnKeyType="search"
                blurOnSubmit={false}
                autoCorrect={false}
                autoCapitalize="none"
                underlineColorAndroid="transparent"
              />
              {inputText.length > 0 && (
                <TouchableOpacity
                  onPress={clearSearch}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <View style={s.clearBtn}>
                    <Text style={{ fontSize: 9, fontWeight: '900', color: C.dark }}>✕</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>

            {isSearchMode && (
              <TouchableOpacity onPress={cancelSearch} style={s.cancelBtn}>
                <Text style={s.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ── PILLS
            Own View + ScrollView section. No elevation. No zIndex.
            Lives between header and content — simple stacking order.
        ── */}
        {!isSearchMode && (
          <View style={s.pillsWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.pillsContent}
              keyboardShouldPersistTaps="always"
            >
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  console.log('[Explore] pill: All');
                  setSelectedCat(null);
                }}
                style={[s.pill, selectedCat === null && s.pillOn]}
              >
                <Text style={[s.pillTxt, selectedCat === null && s.pillTxtOn]}>All</Text>
              </TouchableOpacity>

              {categories.map(cat => {
                const on = selectedCat === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    activeOpacity={0.75}
                    onPress={() => {
                      console.log('[Explore] pill:', cat.name, cat.id);
                      setSelectedCat(cat.id);
                    }}
                    style={[s.pill, on && s.pillOn]}
                  >
                    <Text style={[s.pillTxt, on && s.pillTxtOn]}>{cat.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ── CONTENT — single ScrollView, all products rendered as plain Views ── */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="on-drag"
        >
          {!isSearchMode && (
            <>
              <Carousel items={carouselItems} onPress={navigate} />

              <View style={s.sectionHdr}>
                <Text style={s.sectionTitle}>
                  {selectedCat === null
                    ? 'All Products'
                    : (categories.find(c => c.id === selectedCat)?.name ?? 'Products')}
                </Text>
                <Text style={s.sectionCount}>{gridItems.length} items</Text>
              </View>

              <ProductGrid2 items={gridItems} onPress={navigate} />
            </>
          )}

          {isSearchMode && (
            <>
              {searching && (
                <View style={s.stateBox}>
                  <ActivityIndicator color={C.dark} size="large" />
                  <Text style={s.stateTxt}>Searching…</Text>
                </View>
              )}

              {!searching && searchError && (
                <View style={s.stateBox}>
                  <Text style={{ fontSize: 36 }}>😕</Text>
                  <Text style={s.stateTxt}>Something went wrong</Text>
                  <TouchableOpacity
                    onPress={() => runSearch(searchQuery)}
                    style={s.retryBtn}
                    activeOpacity={0.8}
                  >
                    <Text style={s.retryTxt}>Try again</Text>
                  </TouchableOpacity>
                </View>
              )}

              {!searching && !searchError && searchResults.length === 0 && (
                <View style={s.stateBox}>
                  <Text style={{ fontSize: 36 }}>🔍</Text>
                  <Text style={s.stateTxt}>No results for "{searchQuery}"</Text>
                </View>
              )}

              {!searching && !searchError && searchResults.length > 0 && (
                <>
                  <View style={s.sectionHdr}>
                    <Text style={s.sectionTitle}>{searchResults.length} results</Text>
                    <View style={s.limePill}>
                      <Text style={s.limePillTxt}>"{searchQuery}"</Text>
                    </View>
                  </View>
                  <SearchGrid3 items={searchResults} onPress={navigate} />
                </>
              )}
            </>
          )}

          <View style={{ height: 80 }} />
        </ScrollView>
      </View>
    </StorefrontHeaderWrapper>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  // CRITICAL: No elevation on Android — it blocks touches on views below.
  // Use borderBottomWidth for the visual separator instead.
  header: {
    paddingTop: 12, paddingHorizontal: H_PAD, paddingBottom: 12,
    backgroundColor: C.bg,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.border,
    // iOS shadow is fine — only Android elevation blocks touches
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
      android: { /* no elevation */ },
    }),
  },
  title:    { fontSize: 26, fontWeight: '900', color: C.dark, letterSpacing: -0.8 },
  subtitle: { fontSize: 12, color: C.muted, marginTop: 2, marginBottom: 12 },

  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchBox: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    height: 44, backgroundColor: C.surface, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#D8D8D8', paddingHorizontal: 12, gap: 8,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
      android: {},
    }),
  },
  searchIcon:  { fontSize: 16, color: C.muted, lineHeight: 20 },
  searchInput: { flex: 1, fontSize: 15, color: C.dark, paddingVertical: 0 },
  clearBtn: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: '#E2E2E2', alignItems: 'center', justifyContent: 'center',
  },
  cancelBtn: { paddingVertical: 6 },
  cancelTxt: { fontSize: 14, fontWeight: '600', color: C.dark },

  // Pills — no elevation, no zIndex
  pillsWrap: {
    backgroundColor: C.bg,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.border,
  },
  pillsContent: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: H_PAD, paddingVertical: 10, gap: 8,
  },
  pill:      { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 50,
    backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.border },
  pillOn:    { backgroundColor: C.dark, borderColor: C.dark },
  pillTxt:   { fontSize: 13, fontWeight: '600', color: C.muted },
  pillTxtOn: { color: '#fff' },

  content: { paddingTop: 16, paddingHorizontal: H_PAD },

  sectionHdr: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: C.dark, letterSpacing: -0.3 },
  sectionCount: { fontSize: 12, color: C.muted, fontWeight: '600' },

  card2: {
    borderRadius: 13, borderWidth: 1.5,
    borderColor: C.border, backgroundColor: C.surface, overflow: 'hidden',
  },
  cardBody:  { padding: 9, gap: 3 },
  cardName:  { fontSize: 12, fontWeight: '600', color: C.dark, lineHeight: 16 },
  priceRow:  { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  cardPrice: { fontSize: 13, fontWeight: '800', color: C.dark },
  cardMrp:   { fontSize: 11, color: '#CACACA', textDecorationLine: 'line-through' },

  discTag: {
    position: 'absolute', top: 6, left: 6,
    backgroundColor: C.lime, borderRadius: 5,
    paddingHorizontal: 5, paddingVertical: 2,
  },
  discTagTxt: { fontSize: 9, fontWeight: '900', color: C.dark, textAlign: 'center' },
  heart: {
    position: 'absolute', top: 6, right: 6,
    backgroundColor: 'rgba(0,0,0,0.30)', alignItems: 'center', justifyContent: 'center',
  },

  row2: { flexDirection: 'row', justifyContent: 'space-between', gap: GAP },
  row3: { flexDirection: 'row', justifyContent: 'space-between', gap: GAP },

  carouselHdr:   { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 12 },
  carouselLabel: { fontSize: 10, fontWeight: '800', color: C.dark, letterSpacing: 2.5 },
  carouselLine:  { flex: 1, height: 1, backgroundColor: C.border },
  carouselCard:  { width: CARD_W, height: CARD_H, borderRadius: 14, overflow: 'hidden',
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  carouselImg:   { width: '100%', height: '72%' },

  limePill:    { backgroundColor: C.lime, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  limePillTxt: { fontSize: 11, fontWeight: '800', color: C.dark },

  stateBox: { alignItems: 'center', paddingTop: 60, gap: 12 },
  stateTxt:  { fontSize: 14, color: C.muted, fontWeight: '500' },
  retryBtn:  { paddingHorizontal: 24, paddingVertical: 10, borderRadius: 20, backgroundColor: C.dark, marginTop: 4 },
  retryTxt:  { color: '#fff', fontWeight: '700', fontSize: 14 },
});