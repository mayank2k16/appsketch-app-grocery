import * as React from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useCategories } from '@/api/home/use-home';
import { authenticatedClient } from '@/api/common/client';

const { width, height } = Dimensions.get('window');

const SIDEBAR_W = 72;
const GRID_W    = width - SIDEBAR_W;
const CARD_W    = (GRID_W - 24) / 2; // 8px padding each side + 8px gap

const PINK      = '#E91E8C';
const PINK_LIGHT = '#FFF0F7';
const DARK      = '#0F0F0F';

// ─── Types ────────────────────────────────────────────────────────────────────
type Category = { id: number; name: string; emoji?: string; image?: string; icon?: string };
type Product = {
  id: number;
  product_name: string;
  photo: string;
  photos?: string[];
  price: number;
  mrp: number;
  rating: number;
  review_count: number;
  brand?: string;
};

type FilterState = {
  priceRange: [number, number];
  colors: string[];
  brands: string[];
  sizes: string[];
  ratings: number[];
  discount: string[];
};
const DEFAULT_FILTERS: FilterState = {
  priceRange: [0, 5000],
  colors: [],
  brands: [],
  sizes: [],
  ratings: [],
  discount: [],
};
type SortOption = 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'discount';

const COLOR_OPTIONS = [
  { label: 'Black',  hex: '#000000' },
  { label: 'White',  hex: '#FFFFFF' },
  { label: 'Red',    hex: '#E53935' },
  { label: 'Blue',   hex: '#1E88E5' },
  { label: 'Green',  hex: '#43A047' },
  { label: 'Pink',   hex: '#EC407A' },
  { label: 'Yellow', hex: '#FDD835' },
  { label: 'Brown',  hex: '#6D4C41' },
];
const SIZE_OPTIONS     = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
const BRAND_OPTIONS    = ['Zara', 'H&M', 'Mango', 'Only', 'Vero Moda', 'AND', 'W', 'Global Desi'];
const DISCOUNT_OPTIONS = ['10% and above', '20% and above', '30% and above', '50% and above', '70% and above'];
const SORT_OPTIONS: { key: SortOption; label: string; desc: string }[] = [
  { key: 'relevance',  label: 'Relevance',           desc: 'Best match for you'      },
  { key: 'newest',     label: 'New Arrivals',         desc: 'Latest additions first'  },
  { key: 'price_asc',  label: 'Price: Low to High',  desc: 'Budget-friendly first'   },
  { key: 'price_desc', label: 'Price: High to Low',  desc: 'Premium first'           },
  { key: 'rating',     label: 'Customer Rating',      desc: 'Highest rated first'     },
  { key: 'discount',   label: 'Discount',             desc: 'Best deals first'        },
];

// ─── Star Rating ──────────────────────────────────────────────────────────────
function StarRating({ rating }: { rating: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Text key={s} style={{ fontSize: 9, color: s <= Math.floor(rating) ? '#F59E0B' : '#E0E0E0' }}>★</Text>
      ))}
      {rating > 0 && (
        <Text style={{ fontSize: 9, color: '#AAA', marginLeft: 2 }}>{rating.toFixed(1)}</Text>
      )}
    </View>
  );
}

// ─── Image Carousel ───────────────────────────────────────────────────────────
function ImageCarousel({ images, cardWidth }: { images: string[]; cardWidth: number }) {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const scrollRef                 = React.useRef<ScrollView>(null);
  const imgH                      = cardWidth * 1.35;

  React.useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => {
        const next = (prev + 1) % images.length;
        scrollRef.current?.scrollTo({ x: next * cardWidth, animated: true });
        return next;
      });
    }, 2500);
    return () => clearInterval(timer);
  }, [images.length, cardWidth]);

  return (
    <View style={{ width: cardWidth, height: imgH }}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        style={{ width: cardWidth, height: imgH }}
      >
        {images.map((uri, i) => (
          <Image key={i} source={{ uri }} style={{ width: cardWidth, height: imgH }} resizeMode="cover" />
        ))}
      </ScrollView>
      {images.length > 1 && (
        <View style={styles.dotsRow}>
          {images.map((_, i) => (
            <View key={i} style={[styles.dot, i === activeIdx && styles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

// ─── Product Card ─────────────────────────────────────────────────────────────
function ProductCard({ item, onPress }: { item: Product; onPress: () => void }) {
  const price    = Number(item.price) || 0;
  const mrp      = Number(item.mrp) || 0;
  const rating   = Number(item.rating) || 0;
  const reviews  = Number(item.review_count) || 0;
  const brand    = typeof item.brand === 'string' ? item.brand : '';
  const name     = typeof item.product_name === 'string' ? item.product_name : '';
  const mainPhoto = typeof item.photo === 'string' ? item.photo : '';
  const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const images: string[] = React.useMemo(() => {
    const arr = Array.isArray(item.photos) ? item.photos.filter((p) => typeof p === 'string') : [];
    if (arr.length === 0 && mainPhoto) return [mainPhoto];
    return arr;
  }, [item.photos, mainPhoto]);

  return (
    <Pressable onPress={onPress} style={[styles.card, { width: CARD_W }]}>
      <View style={{ overflow: 'hidden', borderTopLeftRadius: 16, borderTopRightRadius: 16 }}>
        <ImageCarousel images={images} cardWidth={CARD_W} />
        {discount > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{discount}% OFF</Text>
          </View>
        )}
      </View>
      <View style={styles.cardBody}>
        {!!brand && <Text style={styles.brandText} numberOfLines={1}>{brand.toUpperCase()}</Text>}
        <Text numberOfLines={2} style={styles.productName}>{name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
          <StarRating rating={rating} />
          {reviews > 0 && <Text style={styles.reviewCount}>({reviews})</Text>}
        </View>
        <View style={styles.priceRow}>
          <Text style={styles.price}>₹{price.toLocaleString()}</Text>
          {mrp > price && <Text style={styles.mrp}>₹{mrp.toLocaleString()}</Text>}
          {discount > 0 && <Text style={styles.savingsText}>{discount}% off</Text>}
        </View>
      </View>
    </Pressable>
  );
}

// ─── Sort Sheet ───────────────────────────────────────────────────────────────
function SortSheet({
  visible, selected, onSelect, onClose,
}: {
  visible: boolean; selected: SortOption;
  onSelect: (s: SortOption) => void; onClose: () => void;
}) {
  const anim = React.useRef(new Animated.Value(height)).current;
  React.useEffect(() => {
    Animated.spring(anim, { toValue: visible ? 0 : height, useNativeDriver: true, tension: 70, friction: 12 }).start();
  }, [visible]);

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay} />
      </TouchableWithoutFeedback>
      <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: anim }] }]}>
        <View style={styles.sheetHandle} />
        <Text style={styles.sheetTitle}>Sort By</Text>
        {SORT_OPTIONS.map((opt) => {
          const active = selected === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              onPress={() => { onSelect(opt.key); onClose(); }}
              style={[
                styles.sortRow,
                active && { backgroundColor: PINK_LIGHT, borderRadius: 12, marginHorizontal: -4, paddingHorizontal: 12 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.sortLabel, active && { color: PINK }]}>{opt.label}</Text>
                <Text style={styles.sortDesc}>{opt.desc}</Text>
              </View>
              <View style={[styles.radioOuter, active && { borderColor: PINK }]}>
                {active && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </Animated.View>
    </Modal>
  );
}

// ─── Filter Sheet ─────────────────────────────────────────────────────────────
function FilterSheet({
  visible, filters, onChange, onApply, onClose, onReset,
}: {
  visible: boolean; filters: FilterState;
  onChange: (f: FilterState) => void; onApply: () => void;
  onClose: () => void; onReset: () => void;
}) {
  const anim = React.useRef(new Animated.Value(height)).current;
  const [activeSection, setActiveSection] = React.useState('price');

  React.useEffect(() => {
    Animated.spring(anim, { toValue: visible ? 0 : height, useNativeDriver: true, tension: 70, friction: 12 }).start();
  }, [visible]);

  const toggle = (key: keyof FilterState, value: string) => {
    const arr = filters[key] as string[];
    onChange({ ...filters, [key]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value] });
  };

  const SECTIONS = [
    { key: 'price',    label: 'Price',    icon: '₹'  },
    { key: 'color',    label: 'Color',    icon: '🎨' },
    { key: 'size',     label: 'Size',     icon: '📐' },
    { key: 'brand',    label: 'Brand',    icon: '🏷' },
    { key: 'rating',   label: 'Rating',   icon: '⭐' },
    { key: 'discount', label: 'Discount', icon: '%'  },
  ];

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay} />
      </TouchableWithoutFeedback>
      <Animated.View style={[styles.filterSheet, { transform: [{ translateY: anim }] }]}>
        <View style={styles.sheetHandle} />
        <View style={styles.filterHeader}>
          <Text style={styles.sheetTitle}>Filters</Text>
          <TouchableOpacity onPress={onReset} style={styles.resetBtn}>
            <Text style={{ color: PINK, fontWeight: '700', fontSize: 13 }}>Reset All</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', flex: 1 }}>
          {/* Left tabs */}
          <ScrollView style={styles.filterSidebar} showsVerticalScrollIndicator={false}>
            {SECTIONS.map((s) => {
              const active = activeSection === s.key;
              return (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => setActiveSection(s.key)}
                  style={[styles.filterTab, active && styles.filterTabActive]}
                >
                  {active && <View style={styles.filterTabBar} />}
                  <Text style={{ fontSize: 16 }}>{s.icon}</Text>
                  <Text style={[styles.filterTabText, active && styles.filterTabTextActive]} numberOfLines={1}>
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Right content */}
          <ScrollView style={{ flex: 1, paddingHorizontal: 14, paddingTop: 10 }} showsVerticalScrollIndicator={false}>
            {activeSection === 'price' && (
              <>
                <Text style={styles.filterSectionTitle}>Price Range</Text>
                {([ ['Under ₹500', 0, 500], ['₹500 – ₹1,000', 500, 1000],
                    ['₹1,000 – ₹2,000', 1000, 2000], ['₹2,000 – ₹3,500', 2000, 3500],
                    ['Above ₹3,500', 3500, 99999] ] as [string, number, number][])
                  .map(([label, min, max]) => {
                    const active = filters.priceRange[0] === min && filters.priceRange[1] === max;
                    return (
                      <TouchableOpacity key={label} onPress={() => onChange({ ...filters, priceRange: [min, max] })}
                        style={[styles.chipOutline, active && styles.chipFilled]}>
                        <Text style={[styles.chipText, active && styles.chipTextFilled]}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
              </>
            )}

            {activeSection === 'color' && (
              <>
                <Text style={styles.filterSectionTitle}>Color</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  {COLOR_OPTIONS.map((c) => {
                    const active = filters.colors.includes(c.label);
                    return (
                      <TouchableOpacity key={c.label} onPress={() => toggle('colors', c.label)} style={{ alignItems: 'center', gap: 5 }}>
                        <View style={[styles.colorDot, { backgroundColor: c.hex }, active && styles.colorDotActive,
                          c.hex === '#FFFFFF' && { borderWidth: 1, borderColor: '#DDD' }]}>
                          {active && <Text style={{ color: ['#FFFFFF', '#FDD835'].includes(c.hex) ? '#000' : '#fff', fontSize: 11 }}>✓</Text>}
                        </View>
                        <Text style={{ fontSize: 9, color: '#666' }}>{c.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {activeSection === 'size' && (
              <>
                <Text style={styles.filterSectionTitle}>Size</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {SIZE_OPTIONS.map((s) => {
                    const active = filters.sizes.includes(s);
                    return (
                      <TouchableOpacity key={s} onPress={() => toggle('sizes', s)}
                        style={[styles.sizeChip, active && styles.sizeChipActive]}>
                        <Text style={[styles.sizeChipText, active && styles.sizeChipTextActive]}>{s}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {activeSection === 'brand' && (
              <>
                <Text style={styles.filterSectionTitle}>Brand</Text>
                {BRAND_OPTIONS.map((b) => {
                  const active = filters.brands.includes(b);
                  return (
                    <TouchableOpacity key={b} onPress={() => toggle('brands', b)} style={styles.checkRow}>
                      <View style={[styles.checkbox, active && styles.checkboxActive]}>
                        {active && <Text style={{ color: '#fff', fontSize: 10 }}>✓</Text>}
                      </View>
                      <Text style={styles.checkLabel}>{b}</Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {activeSection === 'rating' && (
              <>
                <Text style={styles.filterSectionTitle}>Customer Rating</Text>
                {[4, 3, 2].map((r) => {
                  const active = filters.ratings.includes(r);
                  return (
                    <TouchableOpacity key={r}
                      onPress={() => onChange({ ...filters, ratings: active ? filters.ratings.filter((v) => v !== r) : [...filters.ratings, r] })}
                      style={styles.checkRow}>
                      <View style={[styles.checkbox, active && styles.checkboxActive]}>
                        {active && <Text style={{ color: '#fff', fontSize: 10 }}>✓</Text>}
                      </View>
                      <Text style={{ color: '#F59E0B', fontSize: 14 }}>{'★'.repeat(r)}</Text>
                      <Text style={{ color: '#D1D5DB', fontSize: 14 }}>{'★'.repeat(5 - r)}</Text>
                      <Text style={styles.checkLabel}> & above</Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {activeSection === 'discount' && (
              <>
                <Text style={styles.filterSectionTitle}>Discount</Text>
                {DISCOUNT_OPTIONS.map((d) => {
                  const active = filters.discount.includes(d);
                  return (
                    <TouchableOpacity key={d} onPress={() => toggle('discount', d)} style={styles.checkRow}>
                      <View style={[styles.checkbox, active && styles.checkboxActive]}>
                        {active && <Text style={{ color: '#fff', fontSize: 10 }}>✓</Text>}
                      </View>
                      <Text style={styles.checkLabel}>{d}</Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}
            <View style={{ height: 24 }} />
          </ScrollView>
        </View>

        <View style={styles.filterFooter}>
          <TouchableOpacity style={styles.applyBtn} onPress={() => { onApply(); onClose(); }}>
            <Text style={styles.applyBtnText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function CategoriesScreen() {
  const router = useRouter();

  const { data: categories = [], isLoading: catsLoading } = useCategories();
  const [selectedCat, setSelectedCat]         = React.useState<Category | null>(null);
  const [products, setProducts]               = React.useState<Product[]>([]);
  const [page, setPage]                       = React.useState(1);
  const [loading, setLoading]                 = React.useState(false);
  const [hasMore, setHasMore]                 = React.useState(true);
  const [sortVisible, setSortVisible]         = React.useState(false);
  const [filterVisible, setFilterVisible]     = React.useState(false);
  const [sortBy, setSortBy]                   = React.useState<SortOption>('relevance');
  const [filters, setFilters]                 = React.useState<FilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters]   = React.useState<FilterState>(DEFAULT_FILTERS);

  const activeFilterCount = [
    appliedFilters.colors.length,
    appliedFilters.brands.length,
    appliedFilters.sizes.length,
    appliedFilters.ratings.length,
    appliedFilters.discount.length,
    appliedFilters.priceRange[0] > 0 || appliedFilters.priceRange[1] < 5000 ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  React.useEffect(() => {
    if (categories.length > 0 && !selectedCat) setSelectedCat(categories[0]);
  }, [categories]);

  React.useEffect(() => {
    if (!selectedCat) return;
    setProducts([]);
    setPage(1);
    setHasMore(true);
    fetchProducts(1, true);
  }, [selectedCat, sortBy, appliedFilters]);

  const fetchProducts = async (pageNumber: number, reset = false) => {
    if (loading || (!hasMore && !reset)) return;
    try {
      setLoading(true);
      const res = await authenticatedClient.post('api/shop/products/Pagination/', {
        page: pageNumber,
        subCategoryId: selectedCat?.id,
        subCategoryName: selectedCat?.name,
        sort: sortBy,
        filters: appliedFilters,
      });
      const data: Product[] = res.data?.data || [];
      if (data.length === 0) { setHasMore(false); }
      else { setProducts((prev) => reset ? data : [...prev, ...data]); setPage(pageNumber); }
    } catch (e) { console.error('Pagination error:', e); }
    finally { setLoading(false); }
  };

  return (
    <View style={styles.screen}>
      <View style={{ flex: 1, flexDirection: 'row' }}>

        {/* ── Slim Sidebar ── */}
        <View style={styles.sidebar}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 6 }}>
            {catsLoading
              ? Array.from({ length: 7 }).map((_, i) => (
                  <View key={i} style={{ height: 12, borderRadius: 6, backgroundColor: '#E5E5E5', marginHorizontal: 10, marginVertical: 10 }} />
                ))
              : categories.map((cat) => {
                  const active = selectedCat?.id === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedCat(cat)}
                      style={[styles.sidebarItem, active && styles.sidebarItemActive]}
                    >
                      {active && <View style={styles.sidebarIndicator} />}
                      {/* Category image — rounded square */}
                      {(cat.image || cat.icon) ? (
                        <View style={[styles.catThumb, active && styles.catThumbActive]}>
                          <Image
                            source={{ uri: (cat.image || cat.icon) as string }}
                            style={styles.catThumbImg}
                            resizeMode="cover"
                          />
                        </View>
                      ) : cat.emoji ? (
                        <View style={[styles.catThumb, active && styles.catThumbActive, { justifyContent: 'center', alignItems: 'center' }]}>
                          <Text style={{ fontSize: 20 }}>{cat.emoji}</Text>
                        </View>
                      ) : (
                        <View style={[styles.catThumb, active && styles.catThumbActive, { justifyContent: 'center', alignItems: 'center', backgroundColor: active ? '#FFE8F4' : '#E8E8E8' }]}>
                          <Text style={{ fontSize: 11, color: active ? PINK : '#AAA', fontWeight: '800' }}>
                            {cat.name?.charAt(0)?.toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <Text style={[styles.sidebarText, active && styles.sidebarTextActive]} numberOfLines={2}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
          </ScrollView>
        </View>

        {/* ── Product Grid ── */}
        <View style={{ flex: 1, backgroundColor: '#F7F7F7' }}>
          <View style={styles.gridHeader}>
            <Text style={styles.gridHeaderLabel} numberOfLines={1}>
              {selectedCat?.name?.toUpperCase()}
            </Text>
            <TouchableOpacity>
              <Text style={styles.viewAll}>View All ›</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={products}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 8 }}
            contentContainerStyle={{ paddingTop: 8, paddingBottom: 110 }}
            renderItem={({ item }) => (
              <ProductCard item={item} onPress={() => router.push(`/product/${item.id}` as never)} />
            )}
            onEndReached={() => { if (!loading && hasMore) fetchProducts(page + 1); }}
            onEndReachedThreshold={0.4}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              !loading ? (
                <View style={{ alignItems: 'center', paddingTop: 60 }}>
                  <Text style={{ fontSize: 38 }}>🛍️</Text>
                  <Text style={{ color: '#bbb', marginTop: 10, fontSize: 13 }}>No products found</Text>
                </View>
              ) : null
            }
            ListFooterComponent={
              loading ? <ActivityIndicator color={PINK} style={{ marginVertical: 24 }} /> : null
            }
          />
        </View>
      </View>

      {/* ── Bottom Bar ── */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.bottomBarBtn} onPress={() => setSortVisible(true)}>
          <Text style={styles.bottomBarIcon}>↕</Text>
          <Text style={[styles.bottomBarLabel, sortBy !== 'relevance' && { color: PINK }]}>
            SORT{sortBy !== 'relevance' ? ' ·' : ''}
          </Text>
        </TouchableOpacity>
        <View style={styles.bottomBarDivider} />
        <TouchableOpacity style={styles.bottomBarBtn} onPress={() => setFilterVisible(true)}>
          <Text style={styles.bottomBarIcon}>⊟</Text>
          <Text style={[styles.bottomBarLabel, activeFilterCount > 0 && { color: PINK }]}>
            FILTER{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
          {activeFilterCount > 0 && <View style={styles.filterDot} />}
        </TouchableOpacity>
      </View>

      <SortSheet visible={sortVisible} selected={sortBy} onSelect={setSortBy} onClose={() => setSortVisible(false)} />
      <FilterSheet
        visible={filterVisible}
        filters={filters}
        onChange={setFilters}
        onApply={() => setAppliedFilters(filters)}
        onClose={() => setFilterVisible(false)}
        onReset={() => { setFilters(DEFAULT_FILTERS); setAppliedFilters(DEFAULT_FILTERS); }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F7F7F7' },

  // Sidebar
  sidebar: {
    width: SIDEBAR_W,
    backgroundColor: '#F0F0F0',
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: '#DCDCDC',
  },
  sidebarItem: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    minHeight: 78,
  },
  sidebarItemActive: { backgroundColor: '#FFFFFF' },
  sidebarIndicator: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3,
    backgroundColor: PINK,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  sidebarText: { fontSize: 11, color: '#999', textAlign: 'center', fontWeight: '500', lineHeight: 14 },
  sidebarTextActive: { color: PINK, fontWeight: '700' },

  // Category thumbnail
  catThumb: {
    width: 44,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 5,
    backgroundColor: '#E8E8E8',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  catThumbActive: {
    borderColor: PINK,
  },
  catThumbImg: {
    width: '100%',
    height: '100%',
  },

  // Grid header
  gridHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#E8E8E8',
  },
  gridHeaderLabel: { fontSize: 10, fontWeight: '800', color: '#BBBBBB', letterSpacing: 1.2, flex: 1 },
  viewAll: { fontSize: 12, color: PINK, fontWeight: '700' },

  // Card
  card: {
    marginBottom: 10,
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: PINK,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountText: { color: '#fff', fontSize: 9, fontWeight: '800', letterSpacing: 0.4 },
  cardBody: { padding: 9, gap: 2 },
  brandText: { fontSize: 9, color: '#C0C0C0', fontWeight: '700', letterSpacing: 0.8 },
  productName: { fontSize: 12, color: '#1A1A1A', fontWeight: '600', lineHeight: 16, marginTop: 1 },
  reviewCount: { fontSize: 9, color: '#BBBBBB' },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 3 },
  price: { fontSize: 14, fontWeight: '800', color: DARK },
  mrp: { fontSize: 11, color: '#CCCCCC', textDecorationLine: 'line-through' },
  savingsText: { fontSize: 10, color: '#22C55E', fontWeight: '700' },

  // Carousel
  dotsRow: {
    position: 'absolute',
    bottom: 6,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { width: 12, backgroundColor: '#fff' },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 78 : 56,
    paddingBottom: Platform.OS === 'ios' ? 24 : 0,
    backgroundColor: '#fff',
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: '#E5E5E5',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  bottomBarBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, position: 'relative' },
  bottomBarIcon: { fontSize: 15, color: '#555' },
  bottomBarLabel: { fontSize: 12, fontWeight: '800', color: '#333', letterSpacing: 0.8 },
  bottomBarDivider: { width: StyleSheet.hairlineWidth, backgroundColor: '#E8E8E8', marginVertical: 12 },
  filterDot: {
    position: 'absolute',
    top: 10,
    right: 28,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: PINK,
  },

  // Overlay
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },

  // Sort sheet
  bottomSheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    paddingTop: 14,
    maxHeight: height * 0.65,
  },
  sheetHandle: { width: 36, height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, alignSelf: 'center', marginBottom: 18 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: DARK, marginBottom: 12, letterSpacing: -0.3 },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#F5F5F5',
  },
  sortLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
  sortDesc: { fontSize: 11, color: '#AAA', marginTop: 2 },
  radioOuter: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#CCC', alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: PINK },

  // Filter sheet
  filterSheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    height: height * 0.78,
    paddingTop: 14,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 6,
  },
  resetBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: PINK },
  filterSidebar: { width: 84, backgroundColor: '#F7F7F7' },
  filterTab: { paddingVertical: 14, paddingHorizontal: 10, alignItems: 'center', gap: 3, position: 'relative' },
  filterTabActive: { backgroundColor: '#fff' },
  filterTabBar: { position: 'absolute', left: 0, top: 12, bottom: 12, width: 3, backgroundColor: PINK, borderRadius: 2 },
  filterTabText: { fontSize: 10, color: '#999', fontWeight: '500', textAlign: 'center' },
  filterTabTextActive: { color: PINK, fontWeight: '700' },
  filterSectionTitle: { fontSize: 12, fontWeight: '800', color: '#333', marginBottom: 12, letterSpacing: 0.5 },
  filterFooter: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: '#F0F0F0',
    paddingBottom: Platform.OS === 'ios' ? 32 : 16,
  },
  applyBtn: {
    backgroundColor: PINK,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: PINK,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  applyBtnText: { color: '#fff', fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },

  chipOutline: { borderWidth: 1.5, borderColor: '#E5E5E5', borderRadius: 10, paddingVertical: 9, paddingHorizontal: 12, marginBottom: 8 },
  chipFilled: { borderColor: PINK, backgroundColor: PINK_LIGHT },
  chipText: { fontSize: 12, color: '#666', fontWeight: '500' },
  chipTextFilled: { color: PINK, fontWeight: '700' },

  colorDot: { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center' },
  colorDotActive: { borderWidth: 2.5, borderColor: PINK },

  sizeChip: { borderWidth: 1.5, borderColor: '#E5E5E5', borderRadius: 8, paddingVertical: 7, paddingHorizontal: 13, minWidth: 44, alignItems: 'center' },
  sizeChipActive: { borderColor: PINK, backgroundColor: PINK_LIGHT },
  sizeChipText: { fontSize: 12, color: '#555', fontWeight: '600' },
  sizeChipTextActive: { color: PINK },

  checkRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: '#CCC', justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: PINK, borderColor: PINK },
  checkLabel: { fontSize: 13, color: '#333', fontWeight: '500' },
});