import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  Image,
  Pressable,
  Dimensions,
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolate,
  withSpring,
  withTiming,
  withSequence,
  FadeIn,
  FadeInDown,
  FadeInUp,
  SlideInRight,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui';
import { authenticatedClient } from '@/api/common/client';
import { useCart } from '@/lib/store/cart-store';

const { width, height } = Dimensions.get('window');
const IMAGE_HEIGHT = height * 0.55; // 55% of screen height for immersive feel
const AUTO_SCROLL_INTERVAL = 3000;

// ─── Types ───────────────────────────────────────────────────────────────────
interface Review { title: string; content: string; rating: number; images: string[] }
interface Category { id: number; name: string; slug: string }
interface Product {
  id: number;
  product_name: string;
  description: string;
  photo: string;
  images: string[];
  price: number;
  market_price: number;
  currency: { code: string; symbol: string };
  rating: string;
  sku: string;
  sellable_inventory: { quantity_remaining: number; address: string };
  attributes: {
    features: string[];
    tags: string[];
    feedback: { reviews: Review[]; summary: any };
    faqs: any[];
  };
  categories: Category[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const StarRating = ({ rating, size = 13 }: { rating: number; size?: number }) => (
  <View style={{ flexDirection: 'row', gap: 2 }}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Ionicons
        key={i}
        name={i <= Math.round(rating) ? 'star' : 'star-outline'}
        size={size}
        color={i <= Math.round(rating) ? '#F59E0B' : '#D1D5DB'}
      />
    ))}
  </View>
);

const SizeChip = ({ size, selected, onPress }: { size: string; selected: boolean; onPress: () => void }) => {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable onPress={() => {
      scale.value = withSequence(withTiming(0.85, { duration: 70 }), withSpring(1));
      onPress();
    }}>
      <Animated.View style={[styles.sizeChip, selected && styles.sizeChipSelected, animStyle]}>
        <Text style={[styles.sizeChipText, selected && styles.sizeChipTextSelected]}>{size}</Text>
      </Animated.View>
    </Pressable>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const addToCart = useCart((s) => s.addToCart);
  const loadingProductId = useCart((s) => s.loadingProductId);

  const [product, setProduct] = useState<Product | null>(null);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedPulse, setAddedPulse] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const scrollY = useSharedValue(0);
  const cartBtnScale = useSharedValue(1);
  const heartScale = useSharedValue(1);
  const imageListRef = useRef<FlatList>(null);
  const autoScrollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const imagesRef = useRef<string[]>([]);

  // ── Fetch product ──
  useEffect(() => {
    if (!id) return;
  
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      // console.log(id)
      const res = await authenticatedClient.get(`api/shop/get_product/${id}/`);
      const data: Product = res.data.data;
      setProduct(data);
      fetchSimilar(data.id);
    } catch (e) {
      console.error('Product fetch error', e);
    }
  };

  const fetchSimilar = async (productId: number) => {
    try {
      const res = await authenticatedClient.get(`api/shop/products/${productId}/similar/`);
      setSimilar(res.data || []);
    } catch (e) {
      console.error('Similar fetch error', e);
    }
  };

  // ── Auto-rotate images ──
  useEffect(() => {
    if (!product) return;
    const imgs = [product.photo, ...(product.images || [])];
    imagesRef.current = imgs;
    if (imgs.length <= 1) return;

    autoScrollRef.current = setInterval(() => {
      setActiveImageIndex((prev) => {
        const next = (prev + 1) % imagesRef.current.length;
        try { imageListRef.current?.scrollToIndex({ index: next, animated: true }); } catch (_) {}
        return next;
      });
    }, AUTO_SCROLL_INTERVAL);

    return () => { if (autoScrollRef.current) clearInterval(autoScrollRef.current); };
  }, [product]);

  const stopAutoScroll = () => {
    if (autoScrollRef.current) { clearInterval(autoScrollRef.current); autoScrollRef.current = null; }
  };

  // ── Animated scroll ──
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { scrollY.value = e.contentOffset.y; } });

  const imageAnimStyle = useAnimatedStyle(() => ({
    transform: [{
      translateY: interpolate(scrollY.value, [0, IMAGE_HEIGHT], [0, -IMAGE_HEIGHT * 0.3], Extrapolate.CLAMP),
    }],
  }));

  const headerBgStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [IMAGE_HEIGHT - 100, IMAGE_HEIGHT - 10], [0, 1], Extrapolate.CLAMP),
  }));

  const heartAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));
  const cartAnimStyle = useAnimatedStyle(() => ({ transform: [{ scale: cartBtnScale.value }] }));

  const handleAddToCart = useCallback(async () => {
    if (!product) return;
    cartBtnScale.value = withSequence(withTiming(0.92, { duration: 90 }), withSpring(1.04), withSpring(1));
    setAddedPulse(true);
    setTimeout(() => setAddedPulse(false), 1400);
    await addToCart(product.id, quantity);
  }, [product, quantity]);

  const handleWishlist = () => {
    heartScale.value = withSequence(withTiming(1.45, { duration: 140 }), withSpring(1));
    setIsWishlisted((w) => !w);
  };

  const handleSimilarProductPress = useCallback((productId: number) => {
    // Reset state before navigation
    setActiveImageIndex(0);
    setSelectedSize(null);
    setQuantity(1);
    setAddedPulse(false);
    
    // Navigate to the product
    router.push(`/storefront/${productId}`);
  }, [router]);

  // ── Loading ──
  if (!product) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#111" />
        <Text style={styles.loadingText}>Loading…</Text>
      </View>
    );
  }

  const images = [product.photo, ...(product.images || [])];
  const inventory = product.sellable_inventory?.quantity_remaining ?? 0;
  const onlyFewLeft = inventory > 0 && inventory <= 10;
  const isLoading = loadingProductId === product.id;
  const discount = product.market_price > product.price
    ? Math.round(((product.market_price - product.price) / product.market_price) * 100) : 0;
  const reviews = product.attributes?.feedback?.reviews?.filter((r) => r.content) || [];
  const features = product.attributes?.features || [];
  const tags = product.attributes?.tags || [];
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const ratingNum = parseFloat(product.rating || '0');

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />

      {/* ── Floating Back Button (only over image) ── */}
      <View style={styles.floatingBackBtn} pointerEvents="box-none">
        <Pressable onPress={() => router.back()} style={styles.floatBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </Pressable>
      </View>

      {/* ── Animated Sticky Header (appears on scroll) ── */}
      <View style={styles.stickyHeader} pointerEvents="box-none">
        <Animated.View style={[StyleSheet.absoluteFill, styles.stickyHeaderBg, headerBgStyle]} />
        <Pressable onPress={() => router.back()} style={styles.headerBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color="#111" />
        </Pressable>
        <Animated.Text style={[styles.stickyTitle, headerBgStyle]} numberOfLines={1}>
          {product.product_name}
        </Animated.Text>
        <Animated.View style={[heartAnimStyle, headerBgStyle]}>
          <Pressable onPress={handleWishlist} style={styles.headerBtn} hitSlop={8}>
            <Ionicons name={isWishlisted ? 'heart' : 'heart-outline'} size={22} color={isWishlisted ? '#EF4444' : '#111'} />
          </Pressable>
        </Animated.View>
      </View>

      {/* ── Main Scroll ── */}
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 130 }}
      >
        {/* ── Hero Image Carousel (Full Bleed) ── */}
        <Animated.View style={[{ height: IMAGE_HEIGHT, backgroundColor: '#000' }, imageAnimStyle]}>
          <FlatList
            ref={imageListRef}
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => `img-${i}`}
            onScrollBeginDrag={stopAutoScroll}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImageIndex(idx);
            }}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            renderItem={({ item }) => (
              <Image source={{ uri: item }} style={{ width, height: IMAGE_HEIGHT }} resizeMode="cover" />
            )}
          />

          {/* Subtle gradient at bottom for text readability */}
          <View style={styles.imageOverlayBottom} />

          {/* Floating wishlist button (top right over image) */}
          <Animated.View style={[styles.floatingWishlist, heartAnimStyle]}>
            <Pressable onPress={handleWishlist} style={styles.floatBtn} hitSlop={8}>
              <Ionicons name={isWishlisted ? 'heart' : 'heart-outline'} size={24} color={isWishlisted ? '#EF4444' : '#fff'} />
            </Pressable>
          </Animated.View>

          {/* Badges - repositioned to not overlap with buttons */}
          {onlyFewLeft && (
            <Animated.View entering={FadeIn} style={styles.inventoryBadge}>
              <Ionicons name="flame" size={13} color="#fff" />
              <Text style={styles.badgeText}>Only {inventory} left</Text>
            </Animated.View>
          )}
          {discount > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.badgeText}>{discount}% OFF</Text>
            </View>
          )}

          {/* Rating pill */}
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={13} color="#F59E0B" />
            <Text style={styles.ratingPillText}>{ratingNum.toFixed(1)}</Text>
          </View>

          {/* Image counter */}
          <View style={styles.imageCounter}>
            <Text style={styles.imageCounterText}>{activeImageIndex + 1}/{images.length}</Text>
          </View>

          {/* Dots */}
          <View style={styles.dotsRow}>
            {images.map((_, i) => (
              <Pressable key={i} onPress={() => {
                imageListRef.current?.scrollToIndex({ index: i, animated: true });
                setActiveImageIndex(i);
              }}>
                <View style={[styles.dot, i === activeImageIndex && styles.dotActive]} />
              </Pressable>
            ))}
          </View>
        </Animated.View>

        {/* ── Info Card ── */}
        <Animated.View entering={FadeInUp.delay(80)} style={styles.infoCard}>

          {/* Categories */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {product.categories.map((c) => (
              <View key={c.id} style={styles.categoryChip}>
                <Text style={styles.categoryChipText}>{c.name}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Name */}
          <Text style={styles.productName}>{product.product_name}</Text>
          <Text style={styles.sku}>SKU: {product.sku}</Text>

          {/* Rating row */}
          <View style={styles.metaRow}>
            <StarRating rating={ratingNum} />
            <Text style={styles.metaText}>{ratingNum.toFixed(1)}</Text>
            {reviews.length > 0 && <Text style={styles.metaDim}>({reviews.length} reviews)</Text>}
            <View style={styles.metaDivider} />
            <Ionicons name="location-outline" size={13} color="#6B7280" />
            <Text style={styles.metaDim}>{product.sellable_inventory?.address || 'In Stock'}</Text>
          </View>

          {/* Delivery note */}
          <View style={styles.deliveryRow}>
            <Ionicons name="bicycle-outline" size={16} color="#10B981" />
            <Text style={styles.deliveryText}>
              Free delivery on orders over {product.currency.symbol}500 · {product.currency.symbol}50 otherwise
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Description */}
          <Text style={styles.sectionLabel}>DESCRIPTION</Text>
          <Text style={styles.description}>{product.description}</Text>

          {/* Tags */}
          {tags.length > 0 && (
            <View style={styles.tagsRow}>
              {tags.map((t) => (
                <View key={t} style={styles.tag}>
                  <Text style={styles.tagText}>#{t}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.divider} />

          {/* Size */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>SELECT SIZE</Text>
            {selectedSize && <Text style={styles.selectedSizeLabel}>{selectedSize}</Text>}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {sizes.map((s) => (
              <SizeChip key={s} size={s} selected={selectedSize === s} onPress={() => setSelectedSize(s)} />
            ))}
          </ScrollView>
          {!selectedSize && <Text style={styles.sizeHint}>↑ Please select a size</Text>}

          <View style={styles.divider} />

          {/* Quantity + Stock */}
          <View style={styles.qtyStockRow}>
            <View>
              <Text style={styles.sectionLabel}>QUANTITY</Text>
              <View style={styles.qtyRow}>
                <Pressable
                  onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}
                >
                  <Ionicons name="remove" size={18} color={quantity <= 1 ? '#D1D5DB' : '#111'} />
                </Pressable>
                <Animated.Text key={quantity} entering={FadeIn.duration(150)} style={styles.qtyText}>
                  {quantity}
                </Animated.Text>
                <Pressable
                  onPress={() => setQuantity((q) => Math.min(q + 1, Math.floor(inventory)))}
                  style={[styles.qtyBtn, quantity >= Math.floor(inventory) && styles.qtyBtnDisabled]}
                >
                  <Ionicons name="add" size={18} color={quantity >= Math.floor(inventory) ? '#D1D5DB' : '#111'} />
                </Pressable>
              </View>
            </View>
            <View style={styles.stockBox}>
              <View style={[styles.stockDot, {
                backgroundColor: inventory > 10 ? '#10B981' : inventory > 0 ? '#F59E0B' : '#EF4444'
              }]} />
              <View>
                <Text style={styles.stockLabel}>In Stock</Text>
                <Text style={styles.stockQty}>{Math.floor(inventory)} units</Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Features */}
          {features.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>FEATURES</Text>
              <View style={styles.featuresGrid}>
                {features.map((f, i) => (
                  <Animated.View key={i} entering={FadeInDown.delay(i * 70)} style={styles.featureItem}>
                    <View style={styles.featureIcon}>
                      <Ionicons name="checkmark" size={14} color="#10B981" />
                    </View>
                    <Text style={styles.featureText}>{f}</Text>
                  </Animated.View>
                ))}
              </View>
              <View style={styles.divider} />
            </>
          )}

          {/* Reviews */}
          {reviews.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>CUSTOMER REVIEWS</Text>
              {reviews.map((r, i) => (
                <Animated.View key={i} entering={SlideInRight.delay(i * 60)} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{(r.title || 'U')[0].toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.reviewName}>{r.title || 'Anonymous'}</Text>
                      <StarRating rating={r.rating || 5} size={12} />
                    </View>
                  </View>
                  <Text style={styles.reviewContent}>{r.content}</Text>
                </Animated.View>
              ))}
              <View style={styles.divider} />
            </>
          )}

          {/* ── Similar Products ── */}
          {similar.length > 0 && (
            <>
              <Text style={styles.sectionLabel}>SIMILAR PRODUCTS</Text>
              <FlatList
                horizontal
                data={similar}
                keyExtractor={(item, i) => `sim-${item.id}-${i}`}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 4 }}
                renderItem={({ item, index }) => {
                  const simDiscount = item.market_price > item.price
                    ? Math.round(((item.market_price - item.price) / item.market_price) * 100) : 0;
                  const simRating = parseFloat(item.rating || '0');
                  return (
                    <Animated.View entering={FadeInDown.delay(index * 80)}>
                      <Pressable
                        style={styles.simCard}
                        onPress={() => handleSimilarProductPress(item.id)}
                      >
                        {/* Image */}
                        <View style={styles.simImageWrap}>
                          <Image source={{ uri: item.photo }} style={styles.simImage} resizeMode="cover" />
                          {simDiscount > 0 && (
                            <View style={styles.simDiscountBadge}>
                              <Text style={styles.simDiscountText}>{simDiscount}% OFF</Text>
                            </View>
                          )}
                        </View>

                        {/* Info */}
                        <View style={styles.simInfo}>
                          <Text style={styles.simName} numberOfLines={2}>{item.product_name}</Text>

                          <View style={styles.simRatingRow}>
                            <StarRating rating={simRating} size={11} />
                            <Text style={styles.simRatingText}>{simRating.toFixed(1)}</Text>
                          </View>

                          <Text style={styles.simDesc} numberOfLines={2}>{item.description}</Text>

                          <View style={styles.simPriceRow}>
                            <Text style={styles.simPrice}>{item.currency.symbol}{item.price.toFixed(0)}</Text>
                            {simDiscount > 0 && (
                              <Text style={styles.simMarketPrice}>
                                {item.currency.symbol}{item.market_price.toFixed(0)}
                              </Text>
                            )}
                          </View>

                          {item.categories?.[0] && (
                            <Text style={styles.simCategory} numberOfLines={1}>
                              {item.categories[0].name}
                            </Text>
                          )}
                        </View>
                      </Pressable>
                    </Animated.View>
                  );
                }}
              />
            </>
          )}
        </Animated.View>
      </Animated.ScrollView>

      {/* ── Sticky CTA ── */}
      <View style={styles.ctaBar}>
        <View style={styles.ctaBarBg} />
        <View style={styles.ctaInner}>
          <View style={styles.ctaTotalWrap}>
            <Text style={styles.ctaTotalLabel}>TOTAL</Text>
            <View style={styles.ctaPriceRow}>
              <Text style={styles.ctaTotalValue}>
                {product.currency.symbol}{(product.price * quantity).toFixed(2)}
              </Text>
              {discount > 0 && (
                <View style={styles.ctaDiscountBadge}>
                  <Text style={styles.ctaDiscountText}>{discount}%</Text>
                </View>
              )}
            </View>
            {discount > 0 && (
              <Text style={styles.ctaMrp}>
                MRP {product.currency.symbol}{(product.market_price * quantity).toFixed(0)}
              </Text>
            )}
            {quantity > 1 && (
              <Text style={styles.ctaQtyHint}>{quantity} × {product.currency.symbol}{product.price}</Text>
            )}
          </View>

          <Animated.View style={[styles.ctaBtnWrap, cartAnimStyle]}>
            <Pressable
              onPress={handleAddToCart}
              style={[styles.cartBtn, addedPulse && styles.cartBtnSuccess]}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : addedPulse ? (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.cartBtnText}>Added to Cart!</Text>
                </>
              ) : (
                <>
                  <Ionicons name="bag-add-outline" size={20} color="#fff" />
                  <Text style={styles.cartBtnText}>Add to Cart · {quantity}</Text>
                </>
              )}
            </Pressable>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const TOP_INSET = Platform.OS === 'ios' ? 52 : (StatusBar.currentHeight ?? 24) + 8;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F3F4F6' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB' },
  loadingText: { 
    marginTop: 12, 
    color: '#6B7280', 
    fontSize: 15,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.3,
  },

  // Header (sticky, appears on scroll)
  stickyHeader: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100,
    flexDirection: 'row', alignItems: 'center',
    paddingTop: TOP_INSET, paddingHorizontal: 16, paddingBottom: 12,
  },
  stickyHeaderBg: {
    backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#F3F4F6',
  },
  stickyTitle: { 
    flex: 1, 
    marginHorizontal: 10, 
    fontWeight: '700', 
    fontSize: 17, 
    color: '#111',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: -0.3,
  },
  headerBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(243,244,246,0.95)',
    justifyContent: 'center', alignItems: 'center',
  },

  // Floating back button (only over image)
  floatingBackBtn: {
    position: 'absolute', 
    top: TOP_INSET, 
    left: 16,
    zIndex: 101,
  },
  floatingWishlist: {
    position: 'absolute', 
    top: TOP_INSET, 
    right: 16,
    zIndex: 101,
  },
  floatBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },

  // Image overlays
  imageOverlayBottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 100,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },

  inventoryBadge: {
    position: 'absolute', top: TOP_INSET + 60, right: 16,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#EF4444', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20,
  },
  discountBadge: {
    position: 'absolute', top: TOP_INSET + 60, left: 16,
    backgroundColor: '#10B981', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20,
  },
  badgeText: { 
    color: '#fff', 
    fontSize: 13, 
    fontWeight: '700',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.2,
  },

  ratingPill: {
    position: 'absolute', bottom: 56, right: 16,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  ratingPillText: { 
    color: '#fff', 
    fontSize: 13, 
    fontWeight: '700',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.2,
  },

  imageCounter: {
    position: 'absolute', bottom: 56, left: 16,
    backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  imageCounterText: { 
    color: '#fff', 
    fontSize: 13, 
    fontWeight: '600',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.3,
  },

  dotsRow: {
    position: 'absolute', bottom: 22, alignSelf: 'center',
    flexDirection: 'row', alignItems: 'center',
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)', marginHorizontal: 3 },
  dotActive: { width: 20, backgroundColor: '#fff' },

  // Info Card
  infoCard: {
    backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    marginTop: -30, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 16,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, elevation: 6,
  },

  categoryChip: {
    backgroundColor: '#EFF6FF', borderRadius: 20,
    paddingHorizontal: 13, paddingVertical: 6, marginRight: 8,
  },
  categoryChipText: { 
    color: '#3B82F6', 
    fontSize: 12, 
    fontWeight: '600',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.3,
  },

  productName: { 
    fontSize: 24, 
    fontWeight: '800', 
    color: '#111', 
    letterSpacing: -0.6, 
    marginBottom: 3,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  sku: { 
    fontSize: 12, 
    color: '#9CA3AF', 
    marginBottom: 12,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.5,
  },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
  metaText: { 
    fontSize: 13, 
    fontWeight: '700', 
    color: '#374151',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  metaDim: { 
    fontSize: 13, 
    color: '#6B7280',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  metaDivider: { width: 1, height: 12, backgroundColor: '#E5E7EB' },

  deliveryRow: {
    flexDirection: 'row', alignItems: 'center', gap: 9,
    backgroundColor: '#F0FDF4', borderRadius: 12, padding: 11, marginBottom: 4,
  },
  deliveryText: { 
    fontSize: 13, 
    color: '#065F46', 
    flex: 1,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.1,
  },

  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 20 },
  sectionLabel: {
    fontSize: 12, 
    fontWeight: '800', 
    color: '#9CA3AF',
    textTransform: 'uppercase', 
    letterSpacing: 1.2, 
    marginBottom: 12,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  selectedSizeLabel: {
    fontSize: 14, 
    fontWeight: '700', 
    color: '#111',
    backgroundColor: '#F3F4F6', 
    paddingHorizontal: 13, 
    paddingVertical: 5, 
    borderRadius: 10,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.3,
  },

  description: { 
    fontSize: 15, 
    color: '#4B5563', 
    lineHeight: 24,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.1,
  },

  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: { backgroundColor: '#F3F4F6', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 6 },
  tagText: { 
    fontSize: 13, 
    color: '#374151', 
    fontWeight: '500',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.2,
  },

  // Size
  sizeChip: {
    borderWidth: 1.5, borderColor: '#E5E7EB', borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 12, marginRight: 10, backgroundColor: '#fff',
  },
  sizeChipSelected: { borderColor: '#111', backgroundColor: '#111' },
  sizeChipText: { 
    fontSize: 15, 
    fontWeight: '700', 
    color: '#374151',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.3,
  },
  sizeChipTextSelected: { color: '#fff' },
  sizeHint: { 
    fontSize: 12, 
    color: '#EF4444', 
    marginTop: 7,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },

  // Qty
  qtyStockRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  qtyBtn: {
    width: 40, height: 40, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E5E7EB',
    justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB',
  },
  qtyBtnDisabled: { borderColor: '#F3F4F6', backgroundColor: '#FAFAFA' },
  qtyText: { 
    width: 46, 
    textAlign: 'center', 
    fontSize: 19, 
    fontWeight: '800', 
    color: '#111',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },

  stockBox: {
    flexDirection: 'row', alignItems: 'center', gap: 11,
    backgroundColor: '#F9FAFB', borderRadius: 14,
    paddingHorizontal: 15, paddingVertical: 11,
    borderWidth: 1, borderColor: '#F3F4F6',
  },
  stockDot: { width: 10, height: 10, borderRadius: 5 },
  stockLabel: { 
    fontSize: 12, 
    color: '#6B7280', 
    fontWeight: '600',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.3,
  },
  stockQty: { 
    fontSize: 15, 
    fontWeight: '800', 
    color: '#111',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },

  // Features
  featuresGrid: { gap: 11 },
  featureItem: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  featureIcon: {
    width: 28, height: 28, borderRadius: 9,
    backgroundColor: '#ECFDF5', justifyContent: 'center', alignItems: 'center',
  },
  featureText: { 
    fontSize: 15, 
    color: '#374151', 
    fontWeight: '500',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.1,
  },

  // Reviews
  reviewCard: {
    backgroundColor: '#F9FAFB', borderRadius: 16, padding: 15,
    marginBottom: 11, borderWidth: 1, borderColor: '#F3F4F6',
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 9 },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' },
  avatarText: { 
    color: '#fff', 
    fontWeight: '800', 
    fontSize: 16,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  reviewName: { 
    fontWeight: '700', 
    color: '#111', 
    marginBottom: 4, 
    fontSize: 14,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.1,
  },
  reviewContent: { 
    fontSize: 14, 
    color: '#4B5563', 
    lineHeight: 21,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.1,
  },

  // Similar Products
  simCard: {
    width: 175, marginRight: 15,
    backgroundColor: '#fff', borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1, borderColor: '#F3F4F6',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  simImageWrap: { width: 175, height: 165, backgroundColor: '#F3F4F6' },
  simImage: { width: 175, height: 165 },
  simDiscountBadge: {
    position: 'absolute', top: 9, right: 9,
    backgroundColor: '#10B981', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3,
  },
  simDiscountText: { 
    color: '#fff', 
    fontSize: 11, 
    fontWeight: '800',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.2,
  },
  simInfo: { padding: 11, gap: 5 },
  simName: { 
    fontSize: 14, 
    fontWeight: '700', 
    color: '#111', 
    lineHeight: 19,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: -0.2,
  },
  simRatingRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  simRatingText: { 
    fontSize: 12, 
    color: '#6B7280', 
    fontWeight: '600',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  simDesc: { 
    fontSize: 12, 
    color: '#6B7280', 
    lineHeight: 16,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  simPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 },
  simPrice: { 
    fontSize: 16, 
    fontWeight: '800', 
    color: '#111',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  simMarketPrice: { 
    fontSize: 13, 
    color: '#9CA3AF', 
    textDecorationLine: 'line-through',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  simCategory: { 
    fontSize: 11, 
    color: '#3B82F6', 
    fontWeight: '600', 
    marginTop: 3,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.3,
  },

  // CTA
  ctaBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopWidth: 1, borderTopColor: '#F3F4F6',
  },
  ctaBarBg: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.97)' },
  ctaInner: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 14,
    paddingBottom: Platform.OS === 'ios' ? 38 : 18,
    gap: 17,
  },
  ctaTotalWrap: { minWidth: 105 },
  ctaTotalLabel: { 
    fontSize: 11, 
    color: '#9CA3AF', 
    fontWeight: '800', 
    textTransform: 'uppercase', 
    letterSpacing: 1,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  ctaPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  ctaTotalValue: { 
    fontSize: 23, 
    fontWeight: '800', 
    color: '#111',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: -0.5,
  },
  ctaDiscountBadge: { backgroundColor: '#ECFDF5', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 7 },
  ctaDiscountText: { 
    fontSize: 12, 
    fontWeight: '800', 
    color: '#10B981',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  ctaMrp: { 
    fontSize: 12, 
    color: '#9CA3AF', 
    textDecorationLine: 'line-through', 
    marginTop: 2,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  ctaQtyHint: { 
    fontSize: 11, 
    color: '#9CA3AF', 
    marginTop: 2,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },
  ctaBtnWrap: { flex: 1 },
  cartBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
    backgroundColor: '#111', borderRadius: 18, paddingVertical: 18,
  },
  cartBtnSuccess: { backgroundColor: '#10B981' },
  cartBtnText: { 
    color: '#fff', 
    fontWeight: '700', 
    fontSize: 17,
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
    letterSpacing: 0.2,
  },
});