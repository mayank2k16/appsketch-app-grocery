import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, View, ActivityIndicator, Dimensions, StyleSheet } from 'react-native';
import { Image, Text } from '@/components/ui';
import { ArrowRight, Heart } from '@/components/ui/icons';
import { authenticatedClient } from '@/api/common/client';
import { useCart } from '@/lib/store/cart-store';

const SCREEN_W = Dimensions.get('window').width;
// 2 columns: 12px padding each side + 8px gap
const CARD_W = (SCREEN_W - 24 - 8) / 2;

type FeaturedCategory = {
  name: string;
  currency: { code: string; symbol: string };
  products: any[];
};

type Props = {
  products: any;
  primaryColor?: string;
  showSeeAll?: boolean;
};

// ── Product card extracted as component so hooks are never inside a loop ──────
function ProductCard({
  product,
  currency,
  primaryColor,
}: {
  product: any;
  currency: { code: string; symbol: string };
  primaryColor: string;
}) {
  const router = useRouter();
  const { cartItems, addToCart, loadingProductId } = useCart();
  const [favourited, setFavourited] = React.useState(false);
  const [heartLoading, setHeartLoading] = React.useState(false);

  const price = parseFloat(product.price);
  const mrp = parseFloat(product.mrp);
  const hasDiscount = product.discount_percent > 0 && mrp > price;

  const item = cartItems.find((i) => Number(i.id) === Number(product.id));
  const quantity = item ? Number(item.quantity) : 0;
  const isLoading = loadingProductId === product.id;

  const handleFavourite = async () => {
    if (favourited) return;
    setFavourited(true);
    setHeartLoading(true);
    try {
      await authenticatedClient.post('api/shop/addfavourite_products/', {
        product_id: Number(product.id),
      });
    } catch {
      setFavourited(false);
    } finally {
      setHeartLoading(false);
    }
  };

  return (
    <Pressable
      onPress={() => router.push(`/storefront/${product.id}` as never)}
      style={[st.card, { width: CARD_W }]}
    >
      {/* Image */}
      <View>
        <Image
          source={{ uri: product.image_url }}
          style={{ width: CARD_W, height: CARD_W * 1.1 }}
          contentFit="cover"
        />
        <Pressable
          onPress={handleFavourite}
          style={st.heartBtn}
          hitSlop={8}
        >
          {heartLoading ? (
            <ActivityIndicator color="#EF4444" size="small" />
          ) : (
            <Heart
              color={favourited ? '#EF4444' : '#000'}
              filled={favourited}
              width={14}
              height={14}
            />
          )}
        </Pressable>
        {hasDiscount && (
          <View style={st.discBadge}>
            <Text style={st.discTxt}>{product.discount_percent}% OFF</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={st.info}>
        <Text style={st.name} numberOfLines={2}>{product.name}</Text>

        <View style={st.priceRow}>
          <Text style={st.price}>
            {currency.symbol}{price.toFixed(2)}
          </Text>
          {hasDiscount && (
            <Text style={st.mrp}>
              {currency.symbol}{mrp.toFixed(2)}
            </Text>
          )}
        </View>

        {/* Cart controls */}
        {quantity > 0 ? (
          <View style={[st.qtyRow, { backgroundColor: primaryColor }]}>
            <Pressable onPress={() => addToCart(product.id, quantity - 1)}>
              <Text style={st.qtyBtn}>−</Text>
            </Pressable>
            {isLoading ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <Text style={st.qtyVal}>{quantity}</Text>
            )}
            <Pressable onPress={() => addToCart(product.id, quantity + 1)}>
              <Text style={st.qtyBtn}>+</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            style={[st.addBtn, { backgroundColor: primaryColor }]}
            onPress={() => addToCart(product.id, 1)}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <Text style={st.addTxt}>Add to Cart</Text>
            )}
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

// ── Main rail component ───────────────────────────────────────────────────────
export function HomeProductRail({
  products,
  primaryColor = '#2563EB',
  showSeeAll = true,
}: Props) {
  const router = useRouter();

  if (!products?.data?.length) return null;

  return (
    <>
      {products.data.map((category: FeaturedCategory) => (
        <View key={category.name} style={{ marginBottom: 28 }}>
          {/* Section header */}
          <View style={st.header}>
            <Text style={st.title}>{category.name}</Text>
            {showSeeAll && (
              <Pressable
                onPress={() =>
                  router.push(`/storefront/categories/${category.name}` as never)
                }
                style={st.seeAll}
              >
                <Text style={st.seeAllTxt}>See All</Text>
                <View style={[st.arrow, { backgroundColor: primaryColor }]}>
                  <ArrowRight color="#FFF" size={14} />
                </View>
              </Pressable>
            )}
          </View>

          {/* 2-column grid */}
          <View style={st.grid}>
            {category.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currency={category.currency}
                primaryColor={primaryColor}
              />
            ))}
          </View>
        </View>
      ))}
    </>
  );
}

const st = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  title: { fontSize: 17, fontWeight: '700', color: '#111' },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  seeAllTxt: { color: '#6B7280', fontSize: 13 },
  arrow: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    gap: 8,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  discBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#DC2626',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discTxt: { color: '#fff', fontSize: 10, fontWeight: '700' },

  info: { padding: 10 },
  name: { fontSize: 12, fontWeight: '600', color: '#111', lineHeight: 17, marginBottom: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  price: { fontSize: 14, fontWeight: '800', color: '#111' },
  mrp: { fontSize: 11, color: '#9CA3AF', textDecorationLine: 'line-through' },

  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  qtyBtn: { color: '#fff', fontSize: 18, fontWeight: '700', lineHeight: 22 },
  qtyVal: { color: '#fff', fontWeight: '700', fontSize: 14 },

  addBtn: { borderRadius: 10, paddingVertical: 8, alignItems: 'center' },
  addTxt: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
