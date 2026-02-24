import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  StatusBar,
  Image,
  Animated,
  Platform,
  UIManager,
  Dimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { authenticatedClient } from '@/api/common/client';
import { Ionicons } from '@expo/vector-icons';
import { useTenant } from '@/lib/tenant';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

const { width: SW } = Dimensions.get('window');
const CARD_IMG = 88;
const CAROUSEL_IMG = SW * 0.42;

// ── Types ──────────────────────────────────────────────────────────────────────
type OrderItem = {
  id: number;
  title: string;
  photo: string;
  quantity: string;
  final_price: string;
  brand?: string;
  size?: string;
  color?: string;
};

type Order = {
  id: number;
  items: OrderItem[];
  created_on: string;
  total_price: string;
  delivery_charge: string;
  status: string;
  delivery_address?: string;
  payment_method?: string;
  tracking_id?: string;
  estimated_delivery?: string;
};

// ── Status config ──────────────────────────────────────────────────────────────
const STATUS_META: Record<string, { label: string; color: string; icon: string; step: number }> = {
  PENDING:    { label: 'Pending',     color: '#F59E0B', icon: '🕐', step: 1 },
  CONFIRMED:  { label: 'Confirmed',   color: '#6EE7B7', icon: '✓',  step: 2 },
  PROCESSING: { label: 'Processing',  color: '#60A5FA', icon: '⚙',  step: 2 },
  SHIPPED:    { label: 'Shipped',     color: '#A78BFA', icon: '🚚', step: 3 },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', color: '#34D399', icon: '📍', step: 4 },
  DELIVERED:  { label: 'Delivered',   color: '#6EE7B7', icon: '✓',  step: 5 },
  COMPLETED:  { label: 'Completed',   color: '#6EE7B7', icon: '✓',  step: 5 },
  CANCELLED:  { label: 'Cancelled',   color: '#F87171', icon: '✕',  step: 0 },
  RETURNED:   { label: 'Returned',    color: '#FB923C', icon: '↩',  step: 0 },
};

const STEPS = ['Placed', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];

// ── Status Badge ───────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, color: '#9CA3AF', icon: '•', step: 1 };
  return (
    <View style={[st.badge, { backgroundColor: meta.color + '22', borderColor: meta.color + '55' }]}>
      <Text style={[st.badgeText, { color: meta.color }]}>{meta.icon}  {meta.label}</Text>
    </View>
  );
}

// ── Order Progress Track ───────────────────────────────────────────────────────
function ProgressTrack({ status }: { status: string }) {
  const meta = STATUS_META[status];
  if (!meta || meta.step === 0) return null;

  return (
    <View style={st.trackWrap}>
      {STEPS.map((label, i) => {
        const stepNum  = i + 1;
        const done     = stepNum < meta.step;
        const active   = stepNum === meta.step;
        const dotColor = done || active ? meta.color : '#2A2A2A';

        return (
          <React.Fragment key={label}>
            <View style={st.trackStep}>
              <View style={[
                st.trackDot,
                { borderColor: dotColor, backgroundColor: done || active ? dotColor : 'transparent' },
                active && st.trackDotActive,
              ]}>
                {done && <Text style={st.trackDotCheck}>✓</Text>}
                {active && <View style={[st.trackDotPulse, { backgroundColor: dotColor }]} />}
              </View>
              <Text style={[
                st.trackLabel,
                (done || active) && { color: '#111111', fontWeight: '600' },
              ]} numberOfLines={1}>{label}</Text>
            </View>
            {i < STEPS.length - 1 && (
              <View style={[st.trackLine, { backgroundColor: stepNum < meta.step ? meta.color : '#E0DDD8' }]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
}

// ── Image Carousel ─────────────────────────────────────────────────────────────
function ImageCarousel({ items }: { items: OrderItem[] }) {
  const [active, setActive] = React.useState(0);

  if (items.length === 0) return null;

  if (items.length === 1) {
    return (
      <View style={st.soloImgWrap}>
        <Image source={{ uri: items[0].photo }} style={st.soloImg} resizeMode="cover" />
        <View style={st.soloImgOverlay}>
          <Text style={st.soloImgTitle} numberOfLines={2}>{items[0].title}</Text>
          <Text style={st.soloImgQty}>Qty: {items[0].quantity}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={st.carouselWrap}>
      <FlatList
        data={items}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        snapToInterval={CAROUSEL_IMG + 12}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: 4, gap: 12 }}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / (CAROUSEL_IMG + 12));
          setActive(Math.min(idx, items.length - 1));
        }}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={st.carouselCard}>
            <Image source={{ uri: item.photo }} style={st.carouselImg} resizeMode="cover" />
            <View style={st.carouselInfo}>
              <Text style={st.carouselTitle} numberOfLines={2}>{item.title}</Text>
              <Text style={st.carouselQty}>Qty {item.quantity}</Text>
              <Text style={st.carouselPrice}>₹{Number(item.final_price).toFixed(0)}</Text>
            </View>
          </View>
        )}
      />
      {/* Dot indicators */}
      <View style={st.dots}>
        {items.map((_, i) => (
          <View key={i} style={[st.dot, active === i && st.dotActive]} />
        ))}
      </View>
    </View>
  );
}

// ── Order Card ─────────────────────────────────────────────────────────────────
function OrderCard({
  order,
  isOpen,
  onToggle,
  primaryColor,
  index,
}: {
  order: Order;
  isOpen: boolean;
  onToggle: () => void;
  primaryColor: string;
  index: number;
}) {
  const anim     = useRef(new Animated.Value(isOpen ? 1 : 0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(cardAnim, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 380, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  React.useEffect(() => {
    Animated.spring(anim, {
      toValue: isOpen ? 1 : 0,
      tension: 60, friction: 10,
      useNativeDriver: true,
    }).start();
  }, [isOpen]);

  const date    = new Date(order.created_on);
  const meta    = STATUS_META[order.status] ?? { label: order.status, color: '#9CA3AF', icon: '•', step: 1 };
  const isCancelled = order.status === 'CANCELLED' || order.status === 'RETURNED';
  const totalItems  = order.items.reduce((s, i) => s + Number(i.quantity || 1), 0);

  const chevronRotate = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <Animated.View style={[
      st.card,
      { opacity: cardAnim, transform: [{ translateY: slideAnim }] },
      isOpen && st.cardOpen,
    ]}>
      {/* ── Collapsed header ── */}
      <Pressable onPress={onToggle} style={st.cardHeader}>
        {/* Left image strip — thumbnail stack */}
        <View style={st.thumbStack}>
          {order.items.slice(0, 3).map((item, i) => (
            <Image
              key={item.id}
              source={{ uri: item.photo }}
              style={[st.thumb, { left: i * 20, zIndex: 3 - i }]}
              resizeMode="cover"
            />
          ))}
          {order.items.length > 3 && (
            <View style={[st.thumb, st.thumbMore, { left: 3 * 20, zIndex: 0 }]}>
              <Text style={st.thumbMoreText}>+{order.items.length - 3}</Text>
            </View>
          )}
        </View>

        {/* Order info */}
        <View style={st.cardMeta}>
          <View style={st.cardTopRow}>
            <Text style={st.cardOrderNum}>#{order.id}</Text>
            <StatusBadge status={order.status} />
          </View>
          <Text style={st.cardDate}>
            {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            {'  ·  '}
            {totalItems} {totalItems === 1 ? 'item' : 'items'}
          </Text>
          <Text style={st.cardTotal}>₹{Number(order.total_price).toFixed(2)}</Text>
        </View>

        {/* Chevron */}
        <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
          <Ionicons name="chevron-down" size={18} color="#6B6B6B" />
        </Animated.View>
      </Pressable>

      {/* ── Expanded content ── */}
      {isOpen && (
        <View style={st.expanded}>
          {/* Divider */}
          <View style={st.expandDivider} />

          {/* Progress track */}
          {!isCancelled && (
            <View style={st.section}>
              <Text style={st.sectionLabel}>ORDER STATUS</Text>
              <ProgressTrack status={order.status} />
            </View>
          )}

          {/* Image carousel */}
          <View style={st.section}>
            <Text style={st.sectionLabel}>ITEMS IN THIS ORDER</Text>
            <ImageCarousel items={order.items} />
          </View>

          {/* Item list (detailed) */}
          <View style={st.section}>
            {order.items.map((item, i) => (
              <View key={item.id} style={[st.itemRow, i > 0 && st.itemRowBorder]}>
                <Image source={{ uri: item.photo }} style={st.itemImg} resizeMode="cover" />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={st.itemTitle} numberOfLines={2}>{item.title}</Text>
                  {item.brand ? <Text style={st.itemSub}>{item.brand}</Text> : null}
                  <View style={st.itemTagRow}>
                    <View style={st.itemTag}><Text style={st.itemTagTxt}>Qty {item.quantity}</Text></View>
                    {item.size  ? <View style={st.itemTag}><Text style={st.itemTagTxt}>{item.size}</Text></View> : null}
                    {item.color ? <View style={st.itemTag}><Text style={st.itemTagTxt}>{item.color}</Text></View> : null}
                  </View>
                </View>
                <Text style={st.itemPrice}>₹{Number(item.final_price).toFixed(0)}</Text>
              </View>
            ))}
          </View>

          {/* Order summary */}
          <View style={[st.section, st.summaryBox]}>
            <Text style={st.sectionLabel}>PAYMENT SUMMARY</Text>
            <View style={st.summaryRow}>
              <Text style={st.summaryKey}>Items subtotal</Text>
              <Text style={st.summaryVal}>
                ₹{(Number(order.total_price) - Number(order.delivery_charge || 0)).toFixed(2)}
              </Text>
            </View>
            <View style={st.summaryRow}>
              <Text style={st.summaryKey}>Delivery charge</Text>
              <Text style={st.summaryVal}>₹{Number(order.delivery_charge || 0).toFixed(2)}</Text>
            </View>
            {order.payment_method ? (
              <View style={st.summaryRow}>
                <Text style={st.summaryKey}>Payment</Text>
                <Text style={st.summaryVal}>{order.payment_method}</Text>
              </View>
            ) : null}
            <View style={[st.summaryRow, st.summaryTotalRow]}>
              <Text style={st.summaryTotalKey}>Total Paid</Text>
              <Text style={st.summaryTotalVal}>₹{Number(order.total_price).toFixed(2)}</Text>
            </View>
          </View>

          {/* Delivery address */}
          {order.delivery_address ? (
            <View style={st.section}>
              <Text style={st.sectionLabel}>DELIVERY TO</Text>
              <View style={st.addressBox}>
                <Ionicons name="location-outline" size={14} color="#6B6B6B" />
                <Text style={st.addressText}>{order.delivery_address}</Text>
              </View>
            </View>
          ) : null}

          {/* Tracking ID */}
          {order.tracking_id ? (
            <View style={st.section}>
              <Text style={st.sectionLabel}>TRACKING ID</Text>
              <Text style={st.trackingId}>{order.tracking_id}</Text>
            </View>
          ) : null}

          {/* Actions */}
          {/* <View style={st.actions}>
            {!isCancelled && (
              <Pressable style={st.actionBtn}>
                <Ionicons name="chatbubble-outline" size={14} color="#E8E0D0" />
                <Text style={st.actionBtnTxt}>Help</Text>
              </Pressable>
            )}
            <Pressable style={[st.actionBtn, st.actionBtnPrimary, { backgroundColor: primaryColor }]}>
              <Ionicons name="refresh-outline" size={14} color="#000" />
              <Text style={[st.actionBtnTxt, { color: '#000', fontWeight: '700' }]}>Reorder</Text>
            </Pressable>
          </View>  */}
        </View>
      )}
    </Animated.View>
  );
}

// ── Empty state ────────────────────────────────────────────────────────────────
function EmptyState({ tab }: { tab: string }) {
  return (
    <View style={st.emptyWrap}>
      <Text style={st.emptyIcon}>
        {tab === 'CANCELLED' ? '✕' : tab === 'COMPLETED' ? '✓' : '🛍'}
      </Text>
      <Text style={st.emptyTitle}>
        {tab === 'CANCELLED' ? 'No cancelled orders' :
         tab === 'COMPLETED' ? 'No completed orders yet' :
         'No orders yet'}
      </Text>
      <Text style={st.emptyDesc}>
        {tab === 'RECENT' ? 'Your orders will appear here once placed.' :
         'Check back after your orders are processed.'}
      </Text>
    </View>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'RECENT',    label: 'All Orders' },
  { id: 'COMPLETED', label: 'Completed'  },
  { id: 'CANCELLED', label: 'Cancelled'  },
] as const;

export default function MyOrdersScreen() {
  const { tenantConfig }  = useTenant();
  const primaryColor      = tenantConfig?.theme?.colors?.primary ?? '#C8FF00';
  const [orders, setOrders]         = useState<Order[]>([]);
  const [loading, setLoading]       = useState(true);
  const [activeTab, setActiveTab]   = useState<'RECENT' | 'COMPLETED' | 'CANCELLED'>('RECENT');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const headerAnim = useRef(new Animated.Value(0)).current;

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await authenticatedClient.get('api/shop/recent_order/?page=1');
      const data: Order[] = res?.data?.data || [];
      setOrders(data);
      // Auto-open the latest order
      if (data.length > 0) setExpandedId(data[0].id);
    } catch (e) {
      console.log('orders error', e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      Animated.timing(headerAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
      fetchOrders();
      return () => headerAnim.setValue(0);
    }, [])
  );

  const filteredOrders = orders.filter((o) => {
    if (activeTab === 'COMPLETED') return o.status === 'COMPLETED' || o.status === 'DELIVERED';
    if (activeTab === 'CANCELLED') return o.status === 'CANCELLED' || o.status === 'RETURNED';
    return true;
  });

  const toggle = (id: number) => setExpandedId(prev => prev === id ? null : id);

  return (
    <View style={st.root}>
      <StatusBar barStyle="dark-content" />

      {/* ── Header ── */}
      <Animated.View style={[st.header, {
        opacity: headerAnim,
        transform: [{ translateY: headerAnim.interpolate({ inputRange: [0,1], outputRange: [-10, 0] }) }],
      }]}>
        <View>
          <Text style={st.headerEyebrow}>YOUR ACCOUNT</Text>
          <Text style={st.headerTitle}>My Orders</Text>
        </View>
        <View style={st.headerCount}>
          <Text style={[st.headerCountNum, { color: primaryColor }]}>{orders.length}</Text>
          <Text style={st.headerCountLabel}>orders</Text>
        </View>
      </Animated.View>

      {/* ── Tabs ── */}
      <View style={st.tabRow}>
        {TABS.map(({ id, label }) => (
          <Pressable
            key={id}
            onPress={() => setActiveTab(id)}
            style={[st.tab, activeTab === id && { borderBottomColor: primaryColor }]}
          >
            <Text style={[st.tabTxt, activeTab === id && { color: primaryColor, fontWeight: '700' }]}>
              {label}
            </Text>
            {activeTab === id && (
              <View style={[st.tabUnderline, { backgroundColor: primaryColor }]} />
            )}
          </Pressable>
        ))}
      </View>

      {/* ── Content ── */}
      {loading ? (
        <View style={st.loader}>
          <ActivityIndicator color={primaryColor} size="large" />
          <Text style={st.loaderTxt}>Loading your orders…</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={st.list}
        >
          {filteredOrders.length === 0 ? (
            <EmptyState tab={activeTab} />
          ) : (
            filteredOrders.map((order, index) => (
              <OrderCard
                key={order.id}
                order={order}
                isOpen={expandedId === order.id}
                onToggle={() => toggle(order.id)}
                primaryColor={primaryColor}
                index={index}
              />
            ))
          )}
          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F7F5F2',
    paddingTop: Platform.OS === 'ios' ? 56 : 32,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerEyebrow: {
    fontSize: 10,
    letterSpacing: 2.5,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#111111',
    letterSpacing: -0.8,
  },
  headerCount: { alignItems: 'flex-end' },
  headerCountNum: { fontSize: 36, fontWeight: '900', letterSpacing: -1 },
  headerCountLabel: { fontSize: 11, color: '#6B7280', fontWeight: '600', letterSpacing: 1, marginTop: -4 },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EEECE8',
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    position: 'relative',
  },
  tabTxt: { fontSize: 13, color: '#6B7280', fontWeight: '600', letterSpacing: 0.2 },
  tabUnderline: { position: 'absolute', bottom: -1, left: '10%', right: '10%', height: 2, borderRadius: 1 },

  // List
  list: { paddingHorizontal: 16, paddingBottom: 20 },

  // Card
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EEECE8',
  },
  cardOpen: {
    borderColor: '#E0DDD8',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },

  // Thumbnail stack
  thumbStack: { width: CARD_IMG, height: CARD_IMG, position: 'relative' },
  thumb: {
    position: 'absolute',
    width: CARD_IMG * 0.65,
    height: CARD_IMG * 0.65,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    top: 0,
  },
  thumbMore: {
    backgroundColor: '#E0DDD8',
    justifyContent: 'center',
    alignItems: 'center',
    top: CARD_IMG * 0.35,
  },
  thumbMoreText: { color: '#6B7280', fontSize: 10, fontWeight: '700' },

  // Card meta
  cardMeta: { flex: 1, gap: 4 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  cardOrderNum: { fontSize: 15, fontWeight: '800', color: '#111111', letterSpacing: -0.3 },
  cardDate: { fontSize: 12, color: '#6B7280', fontWeight: '500' },
  cardTotal: { fontSize: 17, fontWeight: '900', color: '#111111', letterSpacing: -0.4 },

  // Badge
  badge: {
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 20, borderWidth: 1,
  },
  badgeText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },

  // Expanded
  expanded: { paddingBottom: 4 },
  expandDivider: { height: 1, backgroundColor: '#EEECE8', marginHorizontal: 16, marginBottom: 4 },

  // Section
  section: { paddingHorizontal: 16, paddingVertical: 12 },
  sectionLabel: {
    fontSize: 9, letterSpacing: 2.5, color: '#BBBBBB',
    fontWeight: '700', marginBottom: 12,
  },

  // Progress track
  trackWrap: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  trackStep: { alignItems: 'center', gap: 6, flex: 1 },
  trackDot: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, justifyContent: 'center', alignItems: 'center',
  },
  trackDotActive: { shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, elevation: 4 },
  trackDotCheck: { fontSize: 10, color: '#FFFFFF', fontWeight: '900' },
  trackDotPulse: { width: 8, height: 8, borderRadius: 4 },
  trackLine: { flex: 1, height: 2, marginTop: 10, marginHorizontal: -4 },
  trackLabel: { fontSize: 9, color: '#9CA3AF', fontWeight: '600', letterSpacing: 0.3, textAlign: 'center' },

  // Carousel
  carouselWrap: { marginLeft: -4 },
  carouselCard: {
    width: CAROUSEL_IMG,
    backgroundColor: '#F5F3F0',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0DDD8',
  },
  carouselImg: { width: CAROUSEL_IMG, height: CAROUSEL_IMG * 1.1, backgroundColor: '#EEECE8' },
  carouselInfo: { padding: 10, gap: 2 },
  carouselTitle: { fontSize: 12, color: '#111111', fontWeight: '600', lineHeight: 16 },
  carouselQty: { fontSize: 11, color: '#6B7280' },
  carouselPrice: { fontSize: 13, color: '#111111', fontWeight: '800' },
  dots: { flexDirection: 'row', gap: 4, justifyContent: 'center', marginTop: 10 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#E0DDD8' },
  dotActive: { width: 16, backgroundColor: '#BBBBBB' },

  // Solo image
  soloImgWrap: {
    borderRadius: 16, overflow: 'hidden',
    height: 180, backgroundColor: '#F5F3F0',
  },
  soloImg: { width: '100%', height: '100%' },
  soloImgOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    padding: 14,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  soloImgTitle: { fontSize: 14, fontWeight: '700', color: '#fff', lineHeight: 18 },
  soloImgQty: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },

  // Item list
  itemRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 12 },
  itemRowBorder: { borderTopWidth: 1, borderTopColor: '#F0EDE8' },
  itemImg: { width: 56, height: 56, borderRadius: 10, backgroundColor: '#EEECE8' },
  itemTitle: { fontSize: 13, fontWeight: '600', color: '#111111', lineHeight: 18 },
  itemSub: { fontSize: 11, color: '#6B7280' },
  itemTagRow: { flexDirection: 'row', gap: 5, marginTop: 4, flexWrap: 'wrap' },
  itemTag: { backgroundColor: '#EEECE8', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  itemTagTxt: { fontSize: 10, color: '#9CA3AF', fontWeight: '600' },
  itemPrice: { fontSize: 14, fontWeight: '800', color: '#111111', marginLeft: 'auto' },

  // Summary
  summaryBox: {
    backgroundColor: '#F5F3F0',
    marginHorizontal: 16,
    marginBottom: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EEECE8',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryKey: { fontSize: 13, color: '#6B7280', fontWeight: '500' },
  summaryVal: { fontSize: 13, color: '#9CA3AF', fontWeight: '600' },
  summaryTotalRow: { borderTopWidth: 1, borderTopColor: '#EEECE8', paddingTop: 10, marginTop: 4, marginBottom: 0 },
  summaryTotalKey: { fontSize: 14, color: '#111111', fontWeight: '700' },
  summaryTotalVal: { fontSize: 16, color: '#111111', fontWeight: '900' },

  // Address
  addressBox: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  addressText: { flex: 1, fontSize: 12, color: '#9CA3AF', lineHeight: 18 },

  // Tracking
  trackingId: { 
    fontSize: 12, color: '#9CA3AF', fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    backgroundColor: '#F5F3F0', padding: 10, borderRadius: 8, letterSpacing: 1,
  },

  // Actions
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 16 },
  actionBtn: {
    flex: 1, flexDirection: 'row', gap: 6,
    paddingVertical: 12, borderRadius: 50, borderWidth: 1,
    borderColor: '#E0DDD8', alignItems: 'center', justifyContent: 'center',
  },
  actionBtnPrimary: { borderWidth: 0 },
  actionBtnTxt: { fontSize: 13, color: '#111111', fontWeight: '600' },

  // Loader
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loaderTxt: { color: '#9CA3AF', fontSize: 13, fontWeight: '500' },

  // Empty
  emptyWrap: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#111111' },
  emptyDesc: { fontSize: 13, color: '#9CA3AF', textAlign: 'center', lineHeight: 20 },
});