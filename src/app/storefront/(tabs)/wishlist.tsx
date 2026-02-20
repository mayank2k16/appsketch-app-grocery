import * as React from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { authenticatedClient } from '@/api/common/client';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');

const DARK      = '#111111';
const LIGHT_BG  = '#F8F8F8';
const MUTED     = '#AAAAAA';
const PINK      = '#E91E8C';
const COL_GAP   = 10;
const H_PAD     = 14;
const COL_W     = (width - H_PAD * 2 - COL_GAP) / 2;
const HEIGHT_POOL = [210, 280, 245, 295, 225, 265, 305, 235];

// ─── Types ────────────────────────────────────────────────────────────────────
type FavProduct = {
  id: number;               // FavouriteProduct.id
  product_id: {
    id: number;
    product_name: string;
    photo: string;
    images: string[];
    market_price: number;
    price: number;
    description: string;
    rating: string;
    categories: { name: string; id: number }[];
  };
};

type MasonryItem = {
  favId: number;
  productId: number;
  photo: string;
  name: string;
  price: number;
  mrp: number;
  imgHeight: number;
};

// ─── Heart / Remove button ────────────────────────────────────────────────────
function HeartButton({ onRemove, size = 34, disabled = false }: { onRemove: () => void; size?: number; disabled?: boolean }) {
  const scale = React.useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    if (disabled) return;
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.4, useNativeDriver: true, speed: 40 }),
      Animated.spring(scale, { toValue: 1,   useNativeDriver: true, speed: 40 }),
    ]).start(() => onRemove());
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[styles.heartBtn, { width: size, height: size, borderRadius: size / 2 }]}
      activeOpacity={0.85}
    >
      <Animated.Text style={{ transform: [{ scale }], fontSize: size * 0.42, color: PINK }}>
        ♥
      </Animated.Text>
    </TouchableOpacity>
  );
}

// ─── Masonry Card ─────────────────────────────────────────────────────────────
function WishlistCard({
  item,
  onPress,
  onRemove,
  removing,
}: {
  item: MasonryItem;
  onPress: () => void;
  onRemove: () => void;
  removing: boolean;
}) {
  const disc = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;

  return (
    <Pressable onPress={onPress} style={[styles.card, { width: COL_W }]} android_ripple={{ color: '#eee' }}>
      <View style={{ height: item.imgHeight, borderRadius: 14, overflow: 'hidden', backgroundColor: '#EEE' }}>
        <Image source={{ uri: item.photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />

        {/* left-top heart */}
        <HeartButton onRemove={onRemove} size={34} disabled={removing} />

        {/* right-top delete */}
        <Pressable
          onPress={() => {
            // also trigger remove with confirmation
            Alert.alert(
              'Remove from Wishlist',
              'Remove this item from your wishlist?',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: onRemove },
              ]
            );
          }}
          style={styles.deleteBtn}
          hitSlop={8}
        >
          {removing ? (
            <ActivityIndicator size="small" color="#EF4444" />
          ) : (
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
          )}
        </Pressable>
      </View>
      <View style={styles.cardInfo}>
        <Text numberOfLines={2} style={styles.cardName}>{item.name}</Text>
        <View style={styles.cardPriceRow}>
          <Text style={styles.cardPrice}>₹{Number(item.price).toLocaleString()}</Text>
          {item.mrp > item.price && (
            <Text style={styles.cardMrp}>₹{Number(item.mrp).toLocaleString()}</Text>
          )}
        </View>
        {disc > 0 && <Text style={styles.cardDiscount}>{disc}% off</Text>}
      </View>
    </Pressable>
  );
}

// ─── Two-column staggered masonry ─────────────────────────────────────────────
function MasonryGrid({
  items,
  onPress,
  onRemove,
  removingSet,
}: {
  items: MasonryItem[];
  onPress: (productId: number) => void;
  onRemove: (favId: number, productId: number) => void;
  removingSet: Set<number>;
}) {
  const left  = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  return (
    <View style={styles.masonryWrapper}>
      <View style={{ width: COL_W }}>
        {left.map((item) => (
          <WishlistCard
            key={item.favId}
            item={item}
            onPress={() => onPress(item.productId)}
            onRemove={() => onRemove(item.favId, item.productId)}
            removing={removingSet.has(item.favId)}
          />
        ))}
      </View>
      <View style={{ width: COL_W, marginTop: 32 }}>
        {right.map((item) => (
          <WishlistCard
            key={item.favId}
            item={item}
            onPress={() => onPress(item.productId)}
            onRemove={() => onRemove(item.favId, item.productId)}
            removing={removingSet.has(item.favId)}
          />
        ))}
      </View>
    </View>
  );
}

// ─── Map API response → MasonryItem ──────────────────────────────────────────
function favToMasonry(fav: FavProduct, idx: number): MasonryItem {
  const p = fav.product_id;
  return {
    favId:     fav.id,
    productId: p.id,
    photo:     p.photo || p.images?.[0] || '',
    name:      p.product_name || '',
    price:     Number(p.price) || 0,
    mrp:       Number(p.market_price) || 0,
    imgHeight: HEIGHT_POOL[idx % HEIGHT_POOL.length],
  };
}

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyState({ isSearch }: { isSearch: boolean }) {
  return (
    <View style={styles.emptyWrap}>
      <Text style={{ fontSize: 52 }}>{isSearch ? '🔍' : '🤍'}</Text>
      <Text style={styles.emptyTitle}>{isSearch ? 'No matches found' : 'Your wishlist is empty'}</Text>
      <Text style={styles.emptySubtitle}>
        {isSearch ? 'Try a different search term' : 'Tap ♥ on any product to save it here'}
      </Text>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function WishlistScreen() {
  const router = useRouter();

  const [allItems, setAllItems]   = React.useState<MasonryItem[]>([]);
  const [loading, setLoading]     = React.useState(true);
  const [error, setError]         = React.useState(false);
  const [query, setQuery]         = React.useState('');
  const [removing, setRemoving]   = React.useState<Set<number>>(new Set());

  // Fetch wishlist
  const fetchWishlist = async () => {
    try {
      setLoading(true);
      setError(false);
      const res = await authenticatedClient.get('api/shop/favourite_products/');
      const data: FavProduct[] = res.data?.data || [];
      setAllItems(data.map((f, i) => favToMasonry(f, i)));
    } catch (e) {
      console.log('fetch wishlist error', e);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  // Fetch on mount and every time screen is focused
  React.useEffect(() => { fetchWishlist(); }, []);
  useFocusEffect(
    React.useCallback(() => {
      // when screen gains focus, refresh wishlist
      fetchWishlist();
      // no cleanup required
      return () => {};
    }, [])
  );

  // Delete a favourite
  const handleRemove = async (favId: number, productId: number) => {
    setRemoving((prev) => new Set(prev).add(favId));
    try {
      await authenticatedClient.delete('api/shop/favourite_products/', {
        data: { product_id: productId },
      });
      setAllItems((prev) => prev.filter((item) => item.favId !== favId));
    } catch (e) {
      console.log('remove favourite error', e);
      Alert.alert('Error', 'Could not remove item. Please try again.');
    } finally {
      setRemoving((prev) => { const s = new Set(prev); s.delete(favId); return s; });
    }
  };

  // Frontend search — filters by name or description match
  const filtered: MasonryItem[] = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter((item) => item.name.toLowerCase().includes(q));
  }, [allItems, query]);

  const handleProductPress = (productId: number) => {
    router.push(`/storefront/${productId}` as never)
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── Search bar (moved slightly lower) ── */}
        <View style={[styles.searchWrap, { marginTop: 45 }]}>
          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search"
              placeholderTextColor="#BBBBBB"
              style={styles.searchInput}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Text style={{ color: '#999', fontSize: 16 }}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* ── Count label ── */}
        {!loading && !error && allItems.length > 0 && (
          <View style={styles.countRow}>
            <Text style={styles.countText}>
              {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            </Text>
          </View>
        )}

        {/* ── Loading ── */}
        {loading && (
          <View style={styles.centeredMsg}>
            <ActivityIndicator color={DARK} size="large" />
            <Text style={styles.msgText}>Loading your wishlist…</Text>
          </View>
        )}

        {/* ── Error ── */}
        {!loading && error && (
          <View style={styles.centeredMsg}>
            <Text style={{ fontSize: 40 }}>😕</Text>
            <Text style={styles.msgText}>Couldn't load wishlist</Text>
            <TouchableOpacity onPress={fetchWishlist} style={styles.retryBtn}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Empty ── */}
        {!loading && !error && filtered.length === 0 && (
          <EmptyState isSearch={query.length > 0} />
        )}

        {/* ── Masonry grid ── */}
        {!loading && !error && filtered.length > 0 && (
          <MasonryGrid
            items={filtered}
            onPress={handleProductPress}
            onRemove={handleRemove}
            removingSet={removing}
          />
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: LIGHT_BG },
  scrollContent: {
    paddingTop: Platform.OS === 'ios' ? 12 : 12,
    paddingBottom: 40,
  },

  // Search
  searchWrap: { paddingHorizontal: H_PAD, marginBottom: 16 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFEFEF',
    borderRadius: 50,
    paddingHorizontal: 16,
    height: 46,
    gap: 8,
  },
  searchIcon: { fontSize: 15 },
  searchInput: { flex: 1, fontSize: 15, color: DARK, paddingVertical: 0 },

  // Count
  countRow: { paddingHorizontal: H_PAD, marginBottom: 12 },
  countText: { fontSize: 13, color: MUTED, fontWeight: '600' },

  // Masonry
  masonryWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: H_PAD,
    gap: COL_GAP,
  },
  card: { marginBottom: 14 },

  // Delete button (top-right)
  deleteBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.94)',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },

  // Heart
  heartBtn: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },

  // Card info
  cardInfo: { paddingTop: 8, paddingHorizontal: 2, gap: 2 },
  cardName: { fontSize: 13, fontWeight: '600', color: DARK, lineHeight: 17 },
  cardPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  cardPrice: { fontSize: 14, fontWeight: '800', color: DARK },
  cardMrp: { fontSize: 12, color: '#C0C0C0', textDecorationLine: 'line-through' },
  cardDiscount: { fontSize: 11, color: '#22C55E', fontWeight: '700' },

  // States
  centeredMsg: { alignItems: 'center', paddingTop: 80, gap: 12 },
  msgText: { fontSize: 14, color: MUTED, fontWeight: '500' },
  retryBtn: {
    marginTop: 4,
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: DARK,
    borderRadius: 50,
  },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 13 },

  // Empty
  emptyWrap: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: DARK, letterSpacing: -0.3, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: MUTED, textAlign: 'center', lineHeight: 19 },
});
