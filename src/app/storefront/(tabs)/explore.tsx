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
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCategories, useNewItems, useMostPopular } from '@/api/home/use-home';
import { authenticatedClient } from '@/api/common/client';
import type { Category, Product } from '@/api/home/types';

const { width } = Dimensions.get('window');

const DARK       = '#111111';
const LIGHT_BG   = '#F8F8F8';
const CARD_BG    = '#FFFFFF';
const ACCENT     = '#111111'; // pill active = dark, matching reference image
const MUTED      = '#AAAAAA';
const COL_GAP    = 10;
const H_PAD      = 14;
const COL_W      = (width - H_PAD * 2 - COL_GAP) / 2;

// Variable heights pool — cycles through so adjacent cards always differ
const HEIGHT_POOL = [210, 270, 240, 290, 220, 260, 300, 230];

// ─── Search API result type ───────────────────────────────────────────────────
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

// ─── Heart / Wishlist button ──────────────────────────────────────────────────
function HeartButton({ size = 32 }: { size?: number }) {
  const [liked, setLiked] = React.useState(false);
  const scale = React.useRef(new Animated.Value(1)).current;

  const toggle = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.4, useNativeDriver: true, speed: 40 }),
      Animated.spring(scale, { toValue: 1,   useNativeDriver: true, speed: 40 }),
    ]).start();
    setLiked((v) => !v);
  };

  return (
    <TouchableOpacity onPress={toggle} style={[styles.heartBtn, { width: size, height: size, borderRadius: size / 2 }]} activeOpacity={0.85}>
      <Animated.Text style={{ transform: [{ scale }], fontSize: size * 0.45, color: liked ? '#E91E8C' : '#555' }}>
        {liked ? '♥' : '♡'}
      </Animated.Text>
    </TouchableOpacity>
  );
}

// ─── Masonry product card ─────────────────────────────────────────────────────
function MasonryCard({
  photo,
  name,
  price,
  mrp,
  imgHeight,
  onPress,
}: {
  photo: string;
  name: string;
  price: number | string;
  mrp: number | string;
  imgHeight: number;
  onPress: () => void;
}) {
  const p    = Number(price) || 0;
  const m    = Number(mrp) || 0;
  const disc = m > p ? Math.round(((m - p) / m) * 100) : 0;

  return (
    <Pressable onPress={onPress} style={[styles.masonryCard, { width: COL_W }]}>
      {/* Image */}
      <View style={{ height: imgHeight, borderRadius: 16, overflow: 'hidden', backgroundColor: '#EEE' }}>
        <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        <HeartButton size={34} />
      </View>

      {/* Info */}
      <View style={styles.cardInfo}>
        <Text numberOfLines={2} style={styles.cardName}>{name}</Text>
        <View style={styles.cardPriceRow}>
          <Text style={styles.cardPrice}>₹{p.toLocaleString()}</Text>
          {m > p && <Text style={styles.cardMrp}>₹{m.toLocaleString()}</Text>}
        </View>
        {disc > 0 && (
          <Text style={styles.cardDiscount}>{disc}% off</Text>
        )}
      </View>
    </Pressable>
  );
}

// ─── Two-column masonry layout ────────────────────────────────────────────────
type MasonryItem = {
  id: number;
  photo: string;
  name: string;
  price: number | string;
  mrp: number | string;
  imgHeight: number;
};

function MasonryGrid({ items, onPress }: { items: MasonryItem[]; onPress: (id: number) => void }) {
  const left  = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  return (
    <View style={styles.masonryWrapper}>
      {/* Left column */}
      <View style={{ width: COL_W }}>
        {left.map((item) => (
          <MasonryCard
            key={item.id}
            photo={item.photo}
            name={item.name}
            price={item.price}
            mrp={item.mrp}
            imgHeight={item.imgHeight}
            onPress={() => onPress(item.id)}
          />
        ))}
      </View>

      {/* Right column — offset top for stagger feel */}
      <View style={{ width: COL_W, marginTop: 30 }}>
        {right.map((item) => (
          <MasonryCard
            key={item.id}
            photo={item.photo}
            name={item.name}
            price={item.price}
            mrp={item.mrp}
            imgHeight={item.imgHeight}
            onPress={() => onPress(item.id)}
          />
        ))}
      </View>
    </View>
  );
}

// ─── Map Product (home type) → MasonryItem ───────────────────────────────────
function productToMasonry(p: Product, idx: number): MasonryItem {
  return {
    id: p.id,
    photo: p.image_url || (p.images?.[0] ?? ''),
    name: p.name,
    price: p.price,
    mrp: p.mrp,
    imgHeight: HEIGHT_POOL[idx % HEIGHT_POOL.length],
  };
}

// ─── Map SearchResult → MasonryItem ──────────────────────────────────────────
function searchToMasonry(r: SearchResult, idx: number): MasonryItem {
  return {
    id: r.id,
    photo: r.photo || r.images?.[0] || '',
    name: r.product_name,
    price: r.price,
    mrp: r.market_price,
    imgHeight: HEIGHT_POOL[idx % HEIGHT_POOL.length],
  };
}

// ─── Category pill tabs ───────────────────────────────────────────────────────
function CategoryTabs({
  categories,
  selected,
  onSelect,
}: {
  categories: Category[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}) {
  const ALL = { id: -1, name: 'Trending', image: '', description: '', slug: '', products: [], home_page: true };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.tabsRow}
    >
      {[ALL, ...categories].map((cat) => {
        const active = selected === cat.id || (cat.id === -1 && selected === null);
        return (
          <TouchableOpacity
            key={cat.id}
            onPress={() => onSelect(cat.id === -1 ? null : cat.id)}
            style={[styles.pill, active && styles.pillActive]}
            activeOpacity={0.8}
          >
            <Text style={[styles.pillText, active && styles.pillTextActive]}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ─── Search Bar ───────────────────────────────────────────────────────────────
function SearchBar({
  value,
  onChange,
  onClear,
}: {
  value: string;
  onChange: (v: string) => void;
  onClear: () => void;
}) {
  return (
    <View style={styles.searchContainer}>
      <Text style={styles.searchIcon}>🔍</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Search Product"
        placeholderTextColor="#BBBBBB"
        style={styles.searchInput}
        returnKeyType="search"
        clearButtonMode="never"
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={onClear} style={styles.searchClear}>
          <Text style={{ color: '#999', fontSize: 16 }}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ExploreScreen() {
  const router = useRouter();

  // Home data for default display
  const { data: categories = [] }  = useCategories();
  const { data: newItems    = [] } = useNewItems();
  const { data: popular     = [] } = useMostPopular();

  // UI state
  const [query, setQuery]               = React.useState('');
  const [selectedCat, setSelectedCat]   = React.useState<number | null>(null);
  const [searching, setSearching]       = React.useState(false);
  const [searchResults, setSearchResults] = React.useState<SearchResult[]>([]);
  const [searchError, setSearchError]   = React.useState(false);

  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced search
  React.useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setSearchResults([]);
      setSearchError(false);
      return;
    }
    debounceRef.current = setTimeout(() => { doSearch(query.trim()); }, 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const doSearch = async (key: string) => {
    try {
      setSearching(true);
      setSearchError(false);
      const res = await authenticatedClient.get(`api/shop/sellableproductsearch/${encodeURIComponent(key)}/`);
      setSearchResults(res.data?.results || []);
    } catch {
      setSearchError(true);
    } finally {
      setSearching(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    setSearchResults([]);
    Keyboard.dismiss();
  };

  // The API returns category-grouped objects: [{ name, products: Product[], currency, ... }]
  // We need to flatten all products out of each group.
  const flattenProducts = (data: any[]): Product[] => {
    const seen = new Set<number>();
    const out: Product[] = [];
    for (const item of data) {
      // If item has a products array it's a category group — flatten it
      const prods: Product[] = Array.isArray(item.products) ? item.products : [item];
      for (const p of prods) {
        if (p?.id && !seen.has(p.id)) {
          seen.add(p.id);
          out.push(p);
        }
      }
    }
    return out;
  };

  // Merge new + popular as default pool, deduplicated
  const defaultPool: Product[] = React.useMemo(() => {
    return flattenProducts([...newItems, ...popular]);
  }, [newItems, popular]);

  const filteredDefault: MasonryItem[] = React.useMemo(() => {
    return defaultPool.map((p, i) => productToMasonry(p, i));
  }, [defaultPool, selectedCat]);

  const searchMasonry: MasonryItem[] = React.useMemo(
    () => searchResults.map((r, i) => searchToMasonry(r, i)),
    [searchResults],
  );

  const isSearchMode = query.trim().length >= 2;
  const masonryData  = isSearchMode ? searchMasonry : filteredDefault;

  const handleProductPress = (id: number) => {
    router.push(`/product/${id}` as never);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Search ── */}
        <View style={styles.searchWrap}>
          <SearchBar value={query} onChange={setQuery} onClear={handleClear} />
        </View>

        {/* ── Category Pills ── */}
        {!isSearchMode && (
          <CategoryTabs
            categories={categories}
            selected={selectedCat}
            onSelect={setSelectedCat}
          />
        )}

        {/* ── Search loading / error ── */}
        {isSearchMode && searching && (
          <View style={styles.centeredMsg}>
            <ActivityIndicator color={DARK} />
            <Text style={styles.msgText}>Searching…</Text>
          </View>
        )}
        {isSearchMode && !searching && searchError && (
          <View style={styles.centeredMsg}>
            <Text style={{ fontSize: 32 }}>😕</Text>
            <Text style={styles.msgText}>Something went wrong</Text>
          </View>
        )}
        {isSearchMode && !searching && !searchError && searchResults.length === 0 && (
          <View style={styles.centeredMsg}>
            <Text style={{ fontSize: 32 }}>🔍</Text>
            <Text style={styles.msgText}>No results for "{query}"</Text>
          </View>
        )}

        {/* ── Section title ── */}
        {!isSearchMode && masonryData.length > 0 && (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {selectedCat === null ? 'Trending Now' : (categories.find((c) => c.id === selectedCat)?.name ?? 'Products')}
            </Text>
            <TouchableOpacity>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
        )}

        {isSearchMode && !searching && searchResults.length > 0 && (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{searchResults.length} results</Text>
          </View>
        )}

        {/* ── Masonry Grid ── */}
        {masonryData.length > 0 && !searching && (
          <MasonryGrid items={masonryData} onPress={handleProductPress} />
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: LIGHT_BG,
  },
  scrollContent: {
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 40,
  },

  // Search
  searchWrap: {
    paddingHorizontal: H_PAD,
    marginBottom: 14,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFEFEF',
    borderRadius: 50,
    paddingHorizontal: 16,
    height: 46,
    gap: 8,
  },
  searchIcon: { fontSize: 15, color: MUTED },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: DARK,
    paddingVertical: 0,
  },
  searchClear: { paddingLeft: 4 },

  // Pills
  tabsRow: {
    paddingHorizontal: H_PAD,
    gap: 8,
    marginBottom: 18,
  },
  pill: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 50,
    backgroundColor: '#EBEBEB',
  },
  pillActive: {
    backgroundColor: DARK,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#777',
  },
  pillTextActive: {
    color: '#FFFFFF',
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: H_PAD,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: DARK,
    letterSpacing: -0.3,
  },
  seeAll: {
    fontSize: 13,
    color: MUTED,
    fontWeight: '600',
  },

  // Masonry
  masonryWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: H_PAD,
    gap: COL_GAP,
  },
  masonryCard: {
    marginBottom: 14,
  },

  // Card
  heartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  cardInfo: {
    paddingTop: 8,
    paddingHorizontal: 2,
    gap: 2,
  },
  cardName: {
    fontSize: 13,
    fontWeight: '600',
    color: DARK,
    lineHeight: 17,
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  cardPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: DARK,
  },
  cardMrp: {
    fontSize: 12,
    color: '#C0C0C0',
    textDecorationLine: 'line-through',
  },
  cardDiscount: {
    fontSize: 11,
    color: '#22C55E',
    fontWeight: '700',
  },

  // States
  centeredMsg: {
    alignItems: 'center',
    paddingTop: 60,
    gap: 10,
  },
  msgText: {
    fontSize: 14,
    color: MUTED,
    fontWeight: '500',
  },
});