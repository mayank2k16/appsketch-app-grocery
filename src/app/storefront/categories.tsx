import * as React from 'react';
import {
  View, Text, FlatList, Pressable, Image, ActivityIndicator,
  Dimensions, ScrollView, Modal, TouchableOpacity,
  TouchableWithoutFeedback, StyleSheet, Animated, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useCategories } from '@/api/home/use-home';
import { authenticatedClient } from '@/api/common/client';

const { width, height } = Dimensions.get('window');

// ── Layout ─────────────────────────────────────────────────────────────────────
const SIDEBAR_W = 68;                          // slim sidebar
const GRID_W    = width - SIDEBAR_W;
const CARD_W    = (GRID_W - 26) / 2;          // 8px outer + 10px gap

// ── Tokens — BLACK theme ───────────────────────────────────────────────────────
const BLACK   = '#0A0A0A';
const BG      = '#F4F4F4';
const SURFACE = '#FFFFFF';
const MUTED   = '#AAAAAA';
const BORDER  = '#E5E5E5';

// ── Types ──────────────────────────────────────────────────────────────────────
type Category = { id: number; name: string; image?: string; icon?: string; emoji?: string };
type Product  = {
  id: number; product_name: string; photo: string; photos?: string[];
  price: number; mrp: number; market_price?: number;
  rating: number; review_count: number; brand?: string;
};
type FilterState = {
  priceRange: [number, number];
  colors: string[]; brands: string[]; sizes: string[];
  ratings: number[]; discount: string[];
};
type SortOption = 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'discount';

const DEFAULT_FILTERS: FilterState = {
  priceRange: [0, 99999], colors: [], brands: [], sizes: [], ratings: [], discount: [],
};

const COLOR_OPTIONS = [
  { label: 'Black', hex: '#000' }, { label: 'White',  hex: '#FFF' },
  { label: 'Red',   hex: '#E53935' }, { label: 'Blue', hex: '#1E88E5' },
  { label: 'Green', hex: '#43A047' }, { label: 'Pink', hex: '#EC407A' },
  { label: 'Yellow',hex: '#FDD835' }, { label: 'Brown',hex: '#6D4C41' },
];
const SIZE_OPTIONS     = ['XS','S','M','L','XL','XXL','3XL'];
const BRAND_OPTIONS    = ['Zara','H&M','Mango','Only','Vero Moda','AND','W','Global Desi'];
const DISCOUNT_OPTIONS = ['10% and above','20% and above','30% and above','50% and above','70% and above'];
const SORT_OPTIONS: { key: SortOption; label: string; sub: string }[] = [
  { key: 'relevance',  label: 'Relevance',         sub: 'Best match first'    },
  { key: 'newest',     label: 'New Arrivals',       sub: 'Latest first'        },
  { key: 'price_asc',  label: 'Price: Low → High',  sub: 'Budget-friendly'     },
  { key: 'price_desc', label: 'Price: High → Low',  sub: 'Premium first'       },
  { key: 'rating',     label: 'Top Rated',          sub: 'Highest rated first' },
  { key: 'discount',   label: 'Best Discount',      sub: 'Biggest deals first' },
];

// ── Client-side sort & filter ──────────────────────────────────────────────────
function sortProducts(list: Product[], sort: SortOption): Product[] {
  const a = [...list];
  if (sort === 'price_asc')  return a.sort((x, y) => Number(x.price) - Number(y.price));
  if (sort === 'price_desc') return a.sort((x, y) => Number(y.price) - Number(x.price));
  if (sort === 'rating')     return a.sort((x, y) => Number(y.rating) - Number(x.rating));
  if (sort === 'discount')   return a.sort((x, y) => {
    const da = Number(x.mrp || x.market_price || x.price) - Number(x.price);
    const db = Number(y.mrp || y.market_price || y.price) - Number(y.price);
    return db - da;
  });
  return a;
}

function filterProducts(list: Product[], f: FilterState): Product[] {
  return list.filter(p => {
    const price = Number(p.price);
    const mrp   = Number(p.mrp || p.market_price || p.price);
    if (price < f.priceRange[0] || price > f.priceRange[1]) return false;
    if (f.ratings.length) {
      const min = Math.min(...f.ratings);
      if (Number(p.rating) < min) return false;
    }
    if (f.discount.length) {
      const pct = mrp > price ? ((mrp - price) / mrp) * 100 : 0;
      const min = Math.min(...f.discount.map(d => parseInt(d)));
      if (pct < min) return false;
    }
    return true;
  });
}

// ── Stars ──────────────────────────────────────────────────────────────────────
function Stars({ rating }: { rating: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {[1,2,3,4,5].map(s => (
        <Text key={s} style={{ fontSize: 8, color: s <= Math.round(Number(rating)) ? '#F59E0B' : '#E5E5E5' }}>★</Text>
      ))}
    </View>
  );
}

// ── Auto-carousel ──────────────────────────────────────────────────────────────
function Carousel({ images, w }: { images: string[]; w: number }) {
  const [idx, setIdx] = React.useState(0);
  const ref = React.useRef<ScrollView>(null);
  const h = w * 1.32;
  React.useEffect(() => {
    if (images.length <= 1) return;
    const t = setInterval(() => {
      setIdx(prev => {
        const next = (prev + 1) % images.length;
        ref.current?.scrollTo({ x: next * w, animated: true });
        return next;
      });
    }, 2500);
    return () => clearInterval(t);
  }, [images.length, w]);
  return (
    <View style={{ width: w, height: h }}>
      <ScrollView ref={ref} horizontal pagingEnabled scrollEnabled={false}
        showsHorizontalScrollIndicator={false} style={{ width: w, height: h }}>
        {images.map((uri, i) => (
          <Image key={i} source={{ uri }} style={{ width: w, height: h }} resizeMode="cover" />
        ))}
      </ScrollView>
      {images.length > 1 && (
        <View style={st.dots}>
          {images.map((_, i) => <View key={i} style={[st.dot, i === idx && st.dotOn]} />)}
        </View>
      )}
    </View>
  );
}

// ── Product card ───────────────────────────────────────────────────────────────
function PCard({ item, onPress }: { item: Product; onPress: () => void }) {
  const price = Number(item.price) || 0;
  const mrp   = Number(item.mrp || item.market_price) || price;
  const disc  = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const imgs  = React.useMemo(() => {
    const arr = Array.isArray(item.photos) ? item.photos.filter(p => typeof p === 'string') : [];
    return arr.length ? arr : (item.photo ? [item.photo] : []);
  }, [item.photos, item.photo]);
  return (
    <Pressable onPress={onPress} style={[st.card, { width: CARD_W }]}>
      <View style={{ borderTopLeftRadius: 14, borderTopRightRadius: 14, overflow: 'hidden' }}>
        <Carousel images={imgs} w={CARD_W} />
        {disc > 0 && (
          <View style={st.discBadge}><Text style={st.discTxt}>{disc}%{'\n'}OFF</Text></View>
        )}
      </View>
      <View style={st.cardBody}>
        {!!item.brand && (
          <Text style={st.brand} numberOfLines={1}>
            {(typeof item.brand === 'object' ? (item.brand as any)?.name : String(item.brand) || '')}
          </Text>
        )}
        <Text numberOfLines={2} style={st.pname}>{item.product_name}</Text>
        {Number(item.rating) > 0 && (
          <View style={{ flexDirection:'row', alignItems:'center', gap:4, marginTop:2 }}>
            <Stars rating={item.rating} />
            {Number(item.review_count) > 0 && (
              <Text style={{ fontSize:9, color:MUTED }}>({item.review_count})</Text>
            )}
          </View>
        )}
        <View style={st.priceRow}>
          <Text style={st.price}>₹{price.toLocaleString()}</Text>
          {mrp > price && <Text style={st.mrp}>₹{mrp.toLocaleString()}</Text>}
        </View>
        {disc > 0 && <Text style={st.saving}>{disc}% off</Text>}
      </View>
    </Pressable>
  );
}

// ── Sort bottom sheet ──────────────────────────────────────────────────────────
function SortSheet({ visible, selected, onSelect, onClose }: {
  visible: boolean; selected: SortOption;
  onSelect:(s:SortOption)=>void; onClose:()=>void;
}) {
  const anim = React.useRef(new Animated.Value(400)).current;
  React.useEffect(() => {
    Animated.spring(anim, { toValue: visible ? 0 : 400, useNativeDriver: true, tension: 70, friction: 12 }).start();
  }, [visible]);
  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}><View style={st.scrim} /></TouchableWithoutFeedback>
      <Animated.View style={[st.sheet, { transform:[{ translateY: anim }] }]}>
        <View style={st.handle} />
        <Text style={st.sheetTitle}>Sort By</Text>
        {SORT_OPTIONS.map(opt => {
          const on = selected === opt.key;
          return (
            <TouchableOpacity key={opt.key} onPress={() => { onSelect(opt.key); onClose(); }}
              style={[st.sortRow, on && st.sortRowOn]}>
              <View style={{ flex:1 }}>
                <Text style={[st.sortLabel, on && { color: BLACK, fontWeight:'800' }]}>{opt.label}</Text>
                <Text style={st.sortSub}>{opt.sub}</Text>
              </View>
              <View style={[st.radio, on && st.radioOn]}>
                {on && <View style={st.radioDot} />}
              </View>
            </TouchableOpacity>
          );
        })}
        <View style={{ height: Platform.OS==='ios'?28:8 }} />
      </Animated.View>
    </Modal>
  );
}

// ── Filter bottom sheet ────────────────────────────────────────────────────────
function FilterSheet({ visible, filters, onChange, onApply, onClose, onReset }: {
  visible: boolean; filters: FilterState;
  onChange:(f:FilterState)=>void; onApply:()=>void;
  onClose:()=>void; onReset:()=>void;
}) {
  const anim = React.useRef(new Animated.Value(height)).current;
  const [sec, setSec] = React.useState('price');
  React.useEffect(() => {
    Animated.spring(anim, { toValue: visible ? 0 : height, useNativeDriver: true, tension: 70, friction: 12 }).start();
  }, [visible]);

  const toggleArr = (key: 'colors'|'brands'|'sizes'|'discount', val: string) => {
    const arr = filters[key];
    onChange({ ...filters, [key]: arr.includes(val) ? arr.filter(v=>v!==val) : [...arr, val] });
  };

  const SECTIONS = [
    { key:'price',    label:'Price',    icon:'₹'  },
    { key:'color',    label:'Color',    icon:'🎨' },
    { key:'size',     label:'Size',     icon:'📐' },
    { key:'brand',    label:'Brand',    icon:'🏷' },
    { key:'rating',   label:'Rating',   icon:'⭐' },
    { key:'discount', label:'Discount', icon:'%'  },
  ];

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}><View style={st.scrim} /></TouchableWithoutFeedback>
      <Animated.View style={[st.fSheet, { transform:[{ translateY: anim }] }]}>
        <View style={st.handle} />

        {/* Header */}
        <View style={st.fHeader}>
          <Text style={st.sheetTitle}>Filters</Text>
          <TouchableOpacity onPress={onReset} style={st.resetBtn}>
            <Text style={st.resetTxt}>Reset All</Text>
          </TouchableOpacity>
        </View>

        {/* Two-column body */}
        <View style={{ flex:1, flexDirection:'row' }}>

          {/* LEFT TABS — fixed 68px */}
          <View style={st.fSidebar}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {SECTIONS.map((s, idx) => {
                const on = sec === s.key;
                return (
                  <TouchableOpacity key={s.key} onPress={() => setSec(s.key)}
                    // ── no paddingTop on first item to avoid gap ──
                    style={[st.fTab, on && st.fTabOn, idx === 0 && { paddingTop: 12 }]}>
                    {on && <View style={st.fTabBar} />}
                    <Text style={{ fontSize:16 }}>{s.icon}</Text>
                    <Text style={[st.fTabTxt, on && st.fTabTxtOn]} numberOfLines={1}>{s.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* RIGHT CONTENT */}
          <ScrollView style={{ flex:1, paddingHorizontal:14, paddingTop:12 }} showsVerticalScrollIndicator={false}>

            {sec === 'price' && (
              <>
                <Text style={st.fSecTitle}>Price Range</Text>
                {([
                  ['Under ₹500',      0,    500  ],
                  ['₹500 – ₹1,000',   500,  1000 ],
                  ['₹1,000 – ₹2,000', 1000, 2000 ],
                  ['₹2,000 – ₹3,500', 2000, 3500 ],
                  ['Above ₹3,500',    3500, 99999],
                ] as [string,number,number][]).map(([lbl,mn,mx]) => {
                  const on = filters.priceRange[0]===mn && filters.priceRange[1]===mx;
                  return (
                    <TouchableOpacity key={lbl} onPress={() => onChange({...filters, priceRange:[mn,mx]})}
                      style={[st.chip, on && st.chipOn]}>
                      <Text style={[st.chipTxt, on && st.chipTxtOn]}>{lbl}</Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {sec === 'color' && (
              <>
                <Text style={st.fSecTitle}>Color</Text>
                <View style={{ flexDirection:'row', flexWrap:'wrap', gap:14 }}>
                  {COLOR_OPTIONS.map(c => {
                    const on = filters.colors.includes(c.label);
                    return (
                      <TouchableOpacity key={c.label} onPress={() => toggleArr('colors', c.label)}
                        style={{ alignItems:'center', gap:4 }}>
                        <View style={[st.colorDot, { backgroundColor: c.hex },
                          on && st.colorDotOn,
                          c.hex==='#FFF' && { borderWidth:1, borderColor:'#DDD' }]}>
                          {on && <Text style={{ color:['#FFF','#FDD835'].includes(c.hex)?'#000':'#fff', fontSize:11 }}>✓</Text>}
                        </View>
                        <Text style={{ fontSize:9, color:'#777' }}>{c.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {sec === 'size' && (
              <>
                <Text style={st.fSecTitle}>Size</Text>
                <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8 }}>
                  {SIZE_OPTIONS.map(sz => {
                    const on = filters.sizes.includes(sz);
                    return (
                      <TouchableOpacity key={sz} onPress={() => toggleArr('sizes', sz)}
                        style={[st.sizeChip, on && st.sizeChipOn]}>
                        <Text style={[st.sizeChipTxt, on && st.sizeChipTxtOn]}>{sz}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            {sec === 'brand' && (
              <>
                <Text style={st.fSecTitle}>Brand</Text>
                {BRAND_OPTIONS.map(b => {
                  const on = filters.brands.includes(b);
                  return (
                    <TouchableOpacity key={b} onPress={() => toggleArr('brands', b)} style={st.checkRow}>
                      <View style={[st.box, on && st.boxOn]}>
                        {on && <Text style={{ color:'#fff', fontSize:10 }}>✓</Text>}
                      </View>
                      <Text style={st.checkTxt}>{b}</Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {sec === 'rating' && (
              <>
                <Text style={st.fSecTitle}>Minimum Rating</Text>
                {[4,3,2].map(r => {
                  const on = filters.ratings.includes(r);
                  return (
                    <TouchableOpacity key={r} onPress={() =>
                      onChange({...filters, ratings: on ? filters.ratings.filter(v=>v!==r) : [...filters.ratings,r]})}
                      style={st.checkRow}>
                      <View style={[st.box, on && st.boxOn]}>
                        {on && <Text style={{ color:'#fff', fontSize:10 }}>✓</Text>}
                      </View>
                      <Text style={{ color:'#F59E0B', fontSize:14 }}>{'★'.repeat(r)}</Text>
                      <Text style={{ color:'#E5E5E5', fontSize:14 }}>{'★'.repeat(5-r)}</Text>
                      <Text style={st.checkTxt}> & above</Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            {sec === 'discount' && (
              <>
                <Text style={st.fSecTitle}>Discount</Text>
                {DISCOUNT_OPTIONS.map(d => {
                  const on = filters.discount.includes(d);
                  return (
                    <TouchableOpacity key={d} onPress={() => toggleArr('discount', d)} style={st.checkRow}>
                      <View style={[st.box, on && st.boxOn]}>
                        {on && <Text style={{ color:'#fff', fontSize:10 }}>✓</Text>}
                      </View>
                      <Text style={st.checkTxt}>{d}</Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

            <View style={{ height:24 }} />
          </ScrollView>
        </View>

        {/* Footer */}
        <View style={st.fFooter}>
          <TouchableOpacity style={st.applyBtn} onPress={() => { onApply(); onClose(); }}>
            <Text style={st.applyTxt}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

// ── Main screen ────────────────────────────────────────────────────────────────
export default function CategoriesScreen() {
  const router = useRouter();
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();
  const { data: categories = [], isLoading: catsLoading } = useCategories();

  const [selectedCat,    setSelectedCat]    = React.useState<Category|null>(null);
  const [rawProducts,    setRawProducts]    = React.useState<Product[]>([]);  // ← unfiltered
  const [page,           setPage]           = React.useState(1);
  const [loading,        setLoading]        = React.useState(false);
  const [hasMore,        setHasMore]        = React.useState(true);
  const [sortVisible,    setSortVisible]    = React.useState(false);
  const [filterVisible,  setFilterVisible]  = React.useState(false);
  const [sortBy,         setSortBy]         = React.useState<SortOption>('relevance');
  const [pendingFilters, setPending]        = React.useState<FilterState>(DEFAULT_FILTERS);
  const [appliedFilters, setApplied]        = React.useState<FilterState>(DEFAULT_FILTERS);

  // ── Client-side derived list (this is what actually renders) ──
  const displayProducts = React.useMemo(() => {
    const filtered = filterProducts(rawProducts, appliedFilters);
    return sortProducts(filtered, sortBy);
  }, [rawProducts, appliedFilters, sortBy]);

  const filterCount = React.useMemo(() => [
    appliedFilters.colors.length, appliedFilters.brands.length,
    appliedFilters.sizes.length,  appliedFilters.ratings.length,
    appliedFilters.discount.length,
    (appliedFilters.priceRange[0] > 0 || appliedFilters.priceRange[1] < 99999) ? 1 : 0,
  ].reduce((a,b)=>a+b,0), [appliedFilters]);

  React.useEffect(() => {
    if (!categories.length) return;
    if (selectedCat) return;
    if (categoryId) {
      const match = categories.find((c) => String(c.id) === String(categoryId));
      setSelectedCat(match ?? categories[0]);
    } else {
      setSelectedCat(categories[0]);
    }
  }, [categories, categoryId]);

  // Only re-fetch when category changes (NOT when sort/filter changes — those are client-side)
  React.useEffect(() => {
    if (!selectedCat) return;
    setRawProducts([]); setPage(1); setHasMore(true);
    fetchPage(1, true);
  }, [selectedCat]);

  const fetchPage = async (pg: number, reset = false) => {
    if (loading || (!hasMore && !reset)) return;
    try {
      setLoading(true);
      const res = await authenticatedClient.post('api/shop/products/Pagination/', {
        page: pg,
        subCategoryId: selectedCat?.id,
        subCategoryName: selectedCat?.name,
      });
      const data: Product[] = res.data?.data || [];
      if (!data.length) { setHasMore(false); }
      else { setRawProducts(prev => reset ? data : [...prev, ...data]); setPage(pg); }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  return (
    <View style={st.screen}>
      <View style={{ flex:1, flexDirection:'row' }}>

        {/* ── Sidebar: 68px, no paddingTop on first item ── */}
        <View style={st.sidebar}>
          <ScrollView showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 8 }}>   {/* ← no paddingTop here */}
            {catsLoading
              ? Array.from({length:8}).map((_,i) => (
                  <View key={i} style={{ height:56, backgroundColor:'#E8E8E8', margin:6, borderRadius:10 }} />
                ))
              : categories.map((cat, idx) => {
                  const on = selectedCat?.id === cat.id;
                  return (
                    <TouchableOpacity key={cat.id} onPress={() => setSelectedCat(cat)}
                      style={[
                        st.sbItem,
                        on && st.sbItemOn,
                        idx === 0 && { paddingTop: 10 },  // ← tighter first item = no gap below header line
                      ]}>
                      {on && <View style={st.sbBar} />}
                      {(cat.image || cat.icon)
                        ? <View style={[st.thumb, on && st.thumbOn]}>
                            <Image source={{ uri:(cat.image||cat.icon) as string }} style={st.thumbImg} resizeMode="cover" />
                          </View>
                        : <View style={[st.thumb, on && st.thumbOn,
                            { justifyContent:'center', alignItems:'center',
                              backgroundColor: on ? BLACK : '#E0E0E0' }]}>
                            <Text style={{ fontSize:13, color: on?'#fff':'#888', fontWeight:'800' }}>
                              {cat.name?.charAt(0)?.toUpperCase()}
                            </Text>
                          </View>
                      }
                      <Text style={[st.sbTxt, on && st.sbTxtOn]} numberOfLines={2}>{cat.name}</Text>
                    </TouchableOpacity>
                  );
                })}
          </ScrollView>
        </View>

        {/* ── Grid area ── */}
        <View style={{ flex:1, backgroundColor: BG }}>
          {/* Sub-header */}
          <View style={st.gHeader}>
            <View>
              <Text style={st.gTitle} numberOfLines={1}>{selectedCat?.name}</Text>
              <Text style={st.gCount}>{displayProducts.length} products</Text>
            </View>
            <TouchableOpacity><Text style={st.viewAll}>View All ›</Text></TouchableOpacity>
          </View>

          {/* Active chips - fixed height row */}
          {(sortBy !== 'relevance' || filterCount > 0) && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              style={{ maxHeight: 38 }}
              contentContainerStyle={{ paddingHorizontal:10, gap:6, alignItems:'center', paddingVertical:4 }}>
              {sortBy !== 'relevance' && (
                <View style={st.activeChip}>
                  <Text style={st.activeChipTxt}>↕ {SORT_OPTIONS.find(o=>o.key===sortBy)?.label}</Text>
                  <TouchableOpacity onPress={() => setSortBy('relevance')} hitSlop={{ top:8, bottom:8, left:8, right:8 }}>
                    <Text style={{ color:'rgba(255,255,255,0.7)', fontSize:10, marginLeft:5 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              )}
              {filterCount > 0 && (
                <View style={st.activeChip}>
                  <Text style={st.activeChipTxt}>⊟ {filterCount} filter{filterCount>1?'s':''}</Text>
                  <TouchableOpacity onPress={() => { setPending(DEFAULT_FILTERS); setApplied(DEFAULT_FILTERS); }} hitSlop={{ top:8, bottom:8, left:8, right:8 }}>
                    <Text style={{ color:'rgba(255,255,255,0.7)', fontSize:10, marginLeft:5 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          )}

          <FlatList
            data={displayProducts}
            keyExtractor={item => item.id.toString()}
            numColumns={2}
            columnWrapperStyle={{ justifyContent:'space-between', paddingHorizontal:8 }}
            contentContainerStyle={{ paddingTop:6, paddingBottom:110 }}
            renderItem={({ item }) => (
              <PCard item={item} onPress={() => router.push(`/storefront/${item.id}` as never)} />
            )}
            onEndReached={() => { if (!loading && hasMore) fetchPage(page+1); }}
            onEndReachedThreshold={0.4}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              !loading ? (
                <View style={{ alignItems:'center', paddingTop:60 }}>
                  <Text style={{ fontSize:38 }}>🛍</Text>
                  <Text style={{ color:MUTED, marginTop:10, fontSize:13, fontWeight:'600' }}>
                    {filterCount > 0 ? 'No products match filters' : 'No products found'}
                  </Text>
                  {filterCount > 0 && (
                    <TouchableOpacity onPress={() => { setPending(DEFAULT_FILTERS); setApplied(DEFAULT_FILTERS); }}
                      style={{ marginTop:12, paddingHorizontal:20, paddingVertical:10,
                        backgroundColor:BLACK, borderRadius:10 }}>
                      <Text style={{ color:'#fff', fontWeight:'700', fontSize:13 }}>Clear Filters</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : null
            }
            ListFooterComponent={loading ? <ActivityIndicator color={BLACK} style={{ marginVertical:24 }} /> : null}
          />
        </View>
      </View>

      {/* ── Bottom bar ── */}
      <View style={st.bar}>
        <TouchableOpacity style={st.barBtn} onPress={() => setSortVisible(true)}>
          <View style={[st.barIconWrap, sortBy !== 'relevance' && st.barIconWrapOn]}>
            <Text style={[st.barIconGlyph, sortBy !== 'relevance' && { color: '#fff' }]}>
              {'⇅'}
            </Text>
          </View>
          <Text style={[st.barTxt, sortBy !== 'relevance' && { color: BLACK, fontWeight: '800' }]}>
            {sortBy !== 'relevance' ? SORT_OPTIONS.find(o => o.key === sortBy)?.label?.split(':')[0] ?? 'Sort' : 'Sort'}
          </Text>
        </TouchableOpacity>
        <View style={st.barDiv} />
        <TouchableOpacity style={st.barBtn} onPress={() => setFilterVisible(true)}>
          <View style={[st.barIconWrap, filterCount > 0 && st.barIconWrapOn]}>
            <Text style={[st.barIconGlyph, filterCount > 0 && { color: '#fff' }]}>
              {'≡'}
            </Text>
            {filterCount > 0 && (
              <View style={st.badgeDot}>
                <Text style={{ color: '#fff', fontSize: 8, fontWeight: '800' }}>{filterCount}</Text>
              </View>
            )}
          </View>
          <Text style={[st.barTxt, filterCount > 0 && { color: BLACK, fontWeight: '800' }]}>
            {filterCount > 0 ? `Filter (${filterCount})` : 'Filter'}
          </Text>
        </TouchableOpacity>
      </View>

      <SortSheet visible={sortVisible} selected={sortBy} onSelect={setSortBy} onClose={() => setSortVisible(false)} />
      <FilterSheet
        visible={filterVisible} filters={pendingFilters} onChange={setPending}
        onApply={() => setApplied({ ...pendingFilters })}
        onClose={() => setFilterVisible(false)}
        onReset={() => { setPending(DEFAULT_FILTERS); setApplied(DEFAULT_FILTERS); }}
      />
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  screen: { flex:1, backgroundColor: BG },

  // Sidebar — 68px
  sidebar: { width: SIDEBAR_W, backgroundColor:'#EFEFEF', borderRightWidth: StyleSheet.hairlineWidth, borderColor: BORDER },
  sbItem:  { paddingVertical:14, paddingHorizontal:6, alignItems:'center', position:'relative', minHeight:74, justifyContent:'center' },
  sbItemOn:{ backgroundColor: SURFACE },
  sbBar:   { position:'absolute', left:0, top:14, bottom:14, width:3, backgroundColor:BLACK, borderTopRightRadius:3, borderBottomRightRadius:3 },
  thumb:   { width:40, height:40, borderRadius:10, overflow:'hidden', marginBottom:5, backgroundColor:'#E0E0E0', borderWidth:1.5, borderColor:'transparent' },
  thumbOn: { borderColor: BLACK },
  thumbImg:{ width:'100%', height:'100%' },
  sbTxt:   { fontSize:10, color:'#999', textAlign:'center', fontWeight:'500', lineHeight:13 },
  sbTxtOn: { color: BLACK, fontWeight:'800' },

  // Grid header
  gHeader: { flexDirection:'row', alignItems:'center', justifyContent:'space-between',
    paddingHorizontal:10, paddingVertical:9, backgroundColor: SURFACE,
    borderBottomWidth: StyleSheet.hairlineWidth, borderColor: BORDER },
  gTitle:  { fontSize:13, fontWeight:'800', color:BLACK, letterSpacing:-0.2 },
  gCount:  { fontSize:10, color:MUTED, marginTop:1 },
  viewAll: { fontSize:12, color:BLACK, fontWeight:'700' },

  activeChip:    { flexDirection:'row', alignItems:'center', backgroundColor:BLACK, borderRadius:20,
    paddingHorizontal:10, paddingVertical:4, height:26 },
  activeChipTxt: { color:'#fff', fontSize:11, fontWeight:'700', lineHeight:14 },

  // Card
  card: { marginBottom:10, backgroundColor:SURFACE, borderRadius:14, overflow:'hidden',
    borderWidth:1, borderColor:BORDER,
    shadowColor:'#000', shadowOpacity:0.05, shadowRadius:8, shadowOffset:{width:0,height:2}, elevation:2 },
  discBadge:{ position:'absolute', top:8, left:8, backgroundColor:BLACK, paddingHorizontal:6, paddingVertical:3, borderRadius:6 },
  discTxt:  { color:'#fff', fontSize:8, fontWeight:'800', letterSpacing:0.3, textAlign:'center' },
  cardBody: { padding:8, gap:2 },
  brand:    { fontSize:8, color:'#C0C0C0', fontWeight:'700', letterSpacing:0.8 },
  pname:    { fontSize:12, color:'#1A1A1A', fontWeight:'600', lineHeight:16, marginTop:1 },
  priceRow: { flexDirection:'row', alignItems:'center', gap:4, marginTop:3, flexWrap:'wrap' },
  price:    { fontSize:14, fontWeight:'900', color:BLACK },
  mrp:      { fontSize:11, color:'#CCCCCC', textDecorationLine:'line-through' },
  saving:   { fontSize:10, color:'#22C55E', fontWeight:'700', marginTop:1 },

  dots:  { position:'absolute', bottom:5, left:0, right:0, flexDirection:'row', justifyContent:'center', gap:4 },
  dot:   { width:4, height:4, borderRadius:2, backgroundColor:'rgba(255,255,255,0.5)' },
  dotOn: { width:12, backgroundColor:'#fff' },

  // Bottom bar
  bar:    { position:'absolute', bottom:0, left:0, right:0, height: Platform.OS==='ios'?78:56,
    paddingBottom: Platform.OS==='ios'?24:0, backgroundColor:SURFACE, flexDirection:'row',
    borderTopWidth:StyleSheet.hairlineWidth, borderColor:BORDER,
    shadowColor:'#000', shadowOpacity:0.08, shadowRadius:12, shadowOffset:{width:0,height:-4}, elevation:12 },
  barBtn: { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:8 },
  barIconWrap: {
    width: 30, height: 30, borderRadius: 8,
    backgroundColor: '#F0F0F0',
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  barIconWrapOn: { backgroundColor: BLACK },
  barIconGlyph: { fontSize: 16, color: '#444', fontWeight: '600', lineHeight: 20 },
  badgeDot: {
    position: 'absolute', top: -4, right: -4,
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: '#E91E8C',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: SURFACE,
  },
  barTxt: { fontSize: 12, fontWeight: '600', color: '#555', letterSpacing: 0.2 },
  barDiv: { width:StyleSheet.hairlineWidth, backgroundColor:BORDER, marginVertical:14 },

  scrim:  { ...StyleSheet.absoluteFillObject, backgroundColor:'rgba(0,0,0,0.42)' },

  // Sort sheet
  sheet:      { position:'absolute', bottom:0, left:0, right:0, backgroundColor:SURFACE,
    borderTopLeftRadius:24, borderTopRightRadius:24, paddingHorizontal:20, paddingTop:14 },
  handle:     { width:36, height:4, backgroundColor:'#E0E0E0', borderRadius:2, alignSelf:'center', marginBottom:18 },
  sheetTitle: { fontSize:17, fontWeight:'900', color:BLACK, letterSpacing:-0.3, marginBottom:8 },
  sortRow:    { flexDirection:'row', alignItems:'center', paddingVertical:13,
    borderBottomWidth:StyleSheet.hairlineWidth, borderColor:'#F5F5F5' },
  sortRowOn:  { backgroundColor:'#F5F5F5', borderRadius:10, paddingHorizontal:10, marginHorizontal:-10 },
  sortLabel:  { fontSize:14, fontWeight:'600', color:'#444' },
  sortSub:    { fontSize:11, color:MUTED, marginTop:1 },
  radio:      { width:20, height:20, borderRadius:10, borderWidth:2, borderColor:'#DDD', alignItems:'center', justifyContent:'center' },
  radioOn:    { borderColor: BLACK },
  radioDot:   { width:10, height:10, borderRadius:5, backgroundColor:BLACK },

  // Filter sheet
  fSheet:  { position:'absolute', bottom:0, left:0, right:0, backgroundColor:SURFACE,
    borderTopLeftRadius:24, borderTopRightRadius:24, height:height*0.78, paddingTop:14 },
  fHeader: { flexDirection:'row', justifyContent:'space-between', alignItems:'center', paddingHorizontal:20, marginBottom:8 },
  resetBtn:{ borderWidth:1.5, borderColor:BLACK, borderRadius:20, paddingHorizontal:12, paddingVertical:5 },
  resetTxt:{ color:BLACK, fontWeight:'700', fontSize:12 },

  // Filter sidebar — FIXED 68px
  fSidebar:{ width:68, backgroundColor:'#F7F7F7', borderRightWidth:StyleSheet.hairlineWidth, borderColor:BORDER },
  fTab:    { paddingVertical:14, paddingHorizontal:8, alignItems:'center', gap:4, position:'relative' },
  fTabOn:  { backgroundColor: SURFACE },
  fTabBar: { position:'absolute', left:0, top:12, bottom:12, width:3, backgroundColor:BLACK, borderRadius:2 },
  fTabTxt: { fontSize:9, color:'#999', fontWeight:'500', textAlign:'center' },
  fTabTxtOn:{ color:BLACK, fontWeight:'800' },
  fSecTitle:{ fontSize:10, fontWeight:'800', color:BLACK, letterSpacing:0.5, marginBottom:12, textTransform:'uppercase' },

  fFooter: { padding:16, borderTopWidth:StyleSheet.hairlineWidth, borderColor:BORDER,
    paddingBottom: Platform.OS==='ios'?32:16 },
  applyBtn:{ backgroundColor:BLACK, borderRadius:14, paddingVertical:16, alignItems:'center' },
  applyTxt:{ color:'#fff', fontSize:14, fontWeight:'800', letterSpacing:0.5 },

  chip:     { borderWidth:1.5, borderColor:BORDER, borderRadius:10, paddingVertical:10, paddingHorizontal:14, marginBottom:8 },
  chipOn:   { borderColor:BLACK, backgroundColor:'#F0F0F0' },
  chipTxt:  { fontSize:13, color:'#666', fontWeight:'500' },
  chipTxtOn:{ color:BLACK, fontWeight:'700' },

  colorDot:  { width:34, height:34, borderRadius:17, justifyContent:'center', alignItems:'center' },
  colorDotOn:{ borderWidth:2.5, borderColor:BLACK },

  sizeChip:    { borderWidth:1.5, borderColor:BORDER, borderRadius:8, paddingVertical:8, paddingHorizontal:14, alignItems:'center' },
  sizeChipOn:  { borderColor:BLACK, backgroundColor:'#F0F0F0' },
  sizeChipTxt: { fontSize:12, color:'#555', fontWeight:'600' },
  sizeChipTxtOn:{ color:BLACK },

  checkRow:{ flexDirection:'row', alignItems:'center', paddingVertical:10, gap:10 },
  box:     { width:20, height:20, borderRadius:5, borderWidth:1.5, borderColor:'#DDD', justifyContent:'center', alignItems:'center' },
  boxOn:   { backgroundColor:BLACK, borderColor:BLACK },
  checkTxt:{ fontSize:13, color:'#333', fontWeight:'500' },
});