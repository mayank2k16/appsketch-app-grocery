import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Image,
  Pressable,
  StyleSheet,
  Platform,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui';
import { HomeHeader } from '@/components/home/home-header';
import { useCart } from '@/lib/store/cart-store';
import { useTenant } from '@/lib/tenant';
import { showMessage } from 'react-native-flash-message';
import {authenticatedClient } from '@/api/common/client'

const { width } = Dimensions.get('window');

export default function CartScreen() {
  const router = useRouter();
  const { tenantConfig } = useTenant();
  const primaryColor = tenantConfig?.theme?.colors?.primary ?? '#111';

  // select values from cart store
  const {
    cartItems = [],
    finalPrice = 0,
    subTotal = 0,
    totalItems = 0,
    fetchCart,
    addToCart,
    loadingProductId = null,
    address,
    cartId,
    paymentMethod,
    setAddress,
    setPaymentMethod,
  } = useCart();

  const [isLoading, setIsLoading] = useState(true);
  const [promoCode, setPromoCode] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);


  const [isAddressOpen, setIsAddressOpen] = useState(false);

  const [form, setForm] = useState({
    fullName: address?.fullName || '',
    phone: address?.phone || '',
    line1: address?.line1 || '',
    city: address?.city || '',
    state: address?.state || '',
    pincode: address?.pincode || '',
  });

  useEffect(() => {
    loadCart();
  }, []);

  // load cart (hydrate)
  const loadCart = async () => {
    setIsLoading(true);
    try {
      await fetchCart?.();
    } catch (e) {
      console.log('fetchCart error', e);
      showMessage({ message: 'Failed to load cart', type: 'danger' });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!cartItems || cartItems.length === 0) {
      showMessage({ message: 'Cart is empty', type: 'warning' });
      return;
    }
  
    if (!address) {
      showMessage({ message: 'Please add delivery address', type: 'warning' });
      return;
    }
  
    if (!paymentMethod) {
      showMessage({ message: 'Please select payment method', type: 'warning' });
      return;
    }
  
    try {
      setPlacingOrder(true);
  
      // Build order list dynamically
      const order_list = cartItems.map((item: any) => ({
        product: item?.id ?? item?.product,
        quantity: Number(item?.quantity ?? 1),
      }));
  
      const payload = {
        address: `${address.line1}, ${address.city}, ${address.state}, ${address.pincode}`,
        order_list,
        mode_of_payment:
          paymentMethod === 'CASH'
            ? 'cash_on_delivery'
            : 'online_payment',
        shipping_country: 'India',
        shipping_state: address.state,
        shipping_zipcode: address.pincode,
      };
  
      await authenticatedClient.post(
        `api/payments/checkout/${cartId}/EXPRESS_DELIVERY/`,
        payload
      );
  
      showMessage({ message: 'Order placed successfully!', type: 'success' });
  
      // Optional: refresh cart
      await fetchCart?.();
  
      // Redirect to orders screen
      router.replace('/storefront/myorders');
  
    } catch (error: any) {
      console.log('checkout error', error?.response?.data || error);
      showMessage({
        message: 'Failed to place order',
        description: error?.response?.data?.message || 'Please try again',
        type: 'danger',
      });
    } finally {
      setPlacingOrder(false);
    }
  };
  

  // handle quantity changes: call store addToCart with new quantity
  const handleQuantityChange = async (productId: number, currentQuantity: number, delta: number) => {
    const newQuantity = Math.max(0, Math.floor(currentQuantity + delta));
    // don't do anything if no change
    if (newQuantity === currentQuantity) return;

    try {
      // call addToCart(productId, newQuantity)
      await addToCart(productId, newQuantity);
      // the store should update cartItems and totals; if you want to ensure fresh data:
      await fetchCart?.();
    } catch (err) {
      console.log('update cart error', err);
      showMessage({ message: 'Failed to update cart', type: 'danger' });
    }
  };

  // delete -> set quantity 0
  const handleDelete = async (productId: number) => {
    try {
      await addToCart(productId, 0);
      await fetchCart?.();
      showMessage({ message: 'Item removed from cart', type: 'success' });
    } catch (err) {
      console.log('delete cart item error', err);
      showMessage({ message: 'Failed to remove item', type: 'danger' });
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading your cart...</Text>
      </View>
    );
  }

  const hasItems = Array.isArray(cartItems) && cartItems.length > 0;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      <HomeHeader
        primaryColor={primaryColor}
        showBackButton
        onBackPress={() => router.back()}
      />

      {!hasItems ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="cart-outline" size={80} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyText}>Add some items to get started</Text>
          <Pressable style={styles.shopBtn} onPress={() => router.push('/storefront')}>
            <Text style={styles.shopBtnText}>Start Shopping</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Cart Items */}
            {cartItems.map((item: any, index: number) => {
              // defensive values
              const id = item?.id ?? item?.product ?? index;
              const name = item?.product_name ?? 'Product';
              const photo = item?.photo ?? item?.image_url ?? null;
              const qty = Number(item?.quantity ?? 0);
              const price = Number(item?.original_price ?? item?.original_price ?? 0) * qty;
              const qtyRemaining = Number(item?.quantity_remaining ?? 9999);

              const isUpdating = loadingProductId === id;
              console.log(index, item)

              return (
                <Animated.View
                  key={id}
                  entering={FadeInDown.delay(index * 60)}
                  style={styles.cartItem}
                >
                  {/* item menu (three dots) */}
                  <Pressable style={styles.itemMenu} hitSlop={8}>
                    <Ionicons name="ellipsis-vertical" size={18} color="#111" />
                  </Pressable>

                  <View style={styles.itemContent}>
                    {/* Left: Image */}
                    <View style={[styles.itemImageWrapper, { backgroundColor: '#FFF0F0' }]}>
                      {photo ? (
                        <Image source={{ uri: photo }} style={styles.itemImage} resizeMode="cover" />
                      ) : (
                        <View style={[styles.itemImage, { backgroundColor: '#EEE' }]} />
                      )}
                    </View>

                    {/* Right: Info */}
                    <View style={styles.itemInfo}>
                      <Text style={styles.itemName} numberOfLines={2}>
                        {name}
                      </Text>

                      <Text style={styles.itemCategory} numberOfLines={1}>
                        {item?.category ?? item?.categories?.[0]?.name ?? ''}
                      </Text>

                      {/* Size/Color Badge (if available) */}
                      <View style={styles.sizeBadge}>
                        <Text style={styles.sizeBadgeText}>
                          {item?.size ?? item?.variant ?? 'Size'}
                          {item?.color ? `,₹{item.color}` : ''}
                        </Text>
                      </View>

                      {/* Price and Controls Row */}
                      <View style={styles.bottomRow}>
                        <Text style={styles.itemPrice}>
                          {Number(price).toFixed(2).startsWith('.') ? `0₹{Number(price).toFixed(2)}` : `₹${Number(price).toFixed(2)}`}
                        </Text>

                        <View style={styles.controls}>
                          {/* Delete Button */}
                          <Pressable
                            style={styles.deleteBtn}
                            onPress={() => handleDelete(id)}
                            disabled={isUpdating}
                            hitSlop={8}
                          >
                            {isUpdating ? (
                              <ActivityIndicator size="small" color="#EF4444" />
                            ) : (
                              <Ionicons name="trash-outline" size={18} color="#EF4444" />
                            )}
                          </Pressable>

                          {/* Quantity Controls */}
                          <View style={styles.qtyControls}>
                            <Pressable
                              style={[styles.qtyBtn, qty <= 1 && { opacity: 0.5 }]}
                              onPress={() => handleQuantityChange(id, qty, -1)}
                              disabled={isUpdating || qty <= 0}
                              hitSlop={6}
                            >
                              <Text style={styles.qtyBtnText}>−</Text>
                            </Pressable>

                            <View style={styles.qtyDisplay}>
                              {isUpdating ? (
                                <ActivityIndicator size="small" color="#007AFF" />
                              ) : (
                                <Text style={styles.qtyText}>{qty}</Text>
                              )}
                            </View>

                            <Pressable
                              style={[styles.qtyBtn, qty >= qtyRemaining && { opacity: 0.5 }]}
                              onPress={() => handleQuantityChange(id, qty, 1)}
                              disabled={isUpdating}
                              hitSlop={6}
                            >
                              <Text style={styles.qtyBtnText}>+</Text>
                            </Pressable>
                          </View>
                        </View>
                      </View>

                      {/* Add to Wishlist */}
                      {/* <Pressable style={styles.wishlistBtn} hitSlop={8}>
                        <Text style={styles.wishlistText}>Add To Wishlist</Text>
                      </Pressable> */}
                    </View>
                  </View>
                </Animated.View>
              );
            })}

            {/* Promo Code Section */}
            <Animated.View entering={FadeIn.delay(400)} style={styles.promoSection}>
              <Text style={styles.promoTitle}>Have A Promo Code</Text>
              <View style={styles.promoInputWrapper}>
                <TextInput
                  style={styles.promoInput}
                  placeholder="Input Here Code"
                  placeholderTextColor="#9CA3AF"
                  value={promoCode}
                  onChangeText={setPromoCode}
                />
                <Pressable
                  style={styles.applyBtn}
                  onPress={() => showMessage({ message: 'Promo not implemented', type: 'info' })}
                >
                  <Text style={styles.applyBtnText}>Apply</Text>
                </Pressable>
              </View>
            </Animated.View>

            {/* Payment Overview */}
            <Animated.View entering={FadeIn.delay(500)} style={styles.overviewSection}>
              <Text style={styles.overviewTitle}>Payment Overview</Text>

              <View style={styles.overviewRow}>
                <Text style={styles.overviewLabel}>{totalItems ?? 0} Item{(totalItems ?? 0) > 1 ? 's' : ''}</Text>
                <Text style={styles.overviewValue}>₹{(subTotal ?? 0).toFixed(2)}</Text>
              </View>

              <View style={styles.overviewRow}>
                <Text style={styles.overviewLabel}>Shipping</Text>
                <Text style={styles.overviewValue}>₹0.00</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Price</Text>
                <Text style={styles.totalValue}>₹{(finalPrice ?? 0).toFixed(2)}</Text>
              </View>
            </Animated.View>

            {/* ADDRESS ACCORDION */}
<Animated.View entering={FadeIn.delay(600)} style={styles.addressSection}>
  
  {/* Header Row */}
  <Pressable
    style={styles.addressHeader}
    onPress={() => setIsAddressOpen(!isAddressOpen)}
  >
    <View style={{ flex: 1 }}>
      <Text style={styles.sectionTitle}>Delivery Address</Text>

      {address ? (
        <Text style={styles.addressPreview} numberOfLines={1}>
          {address.fullName} • {address.city}, {address.state}
        </Text>
      ) : (
        <Text style={styles.addressPlaceholder}>
          Add your delivery address
        </Text>
      )}
    </View>

    <Ionicons
      name={isAddressOpen ? 'chevron-up' : 'chevron-down'}
      size={22}
      color="#111"
    />
  </Pressable>

  {/* Collapsible Content */}
  {isAddressOpen && (
    <View style={styles.addressFormWrapper}>

      <TextInput
        style={styles.input}
        placeholder="Full Name"
        value={form.fullName}
        onChangeText={(text) => setForm({ ...form, fullName: text })}
      />

      <TextInput
        style={styles.input}
        placeholder="Phone Number"
        keyboardType="phone-pad"
        value={form.phone}
        onChangeText={(text) => setForm({ ...form, phone: text })}
      />

      <TextInput
        style={styles.input}
        placeholder="Address Line"
        value={form.line1}
        onChangeText={(text) => setForm({ ...form, line1: text })}
      />

      <TextInput
        style={styles.input}
        placeholder="City"
        value={form.city}
        onChangeText={(text) => setForm({ ...form, city: text })}
      />

      <TextInput
        style={styles.input}
        placeholder="State"
        value={form.state}
        onChangeText={(text) => setForm({ ...form, state: text })}
      />

      <TextInput
        style={styles.input}
        placeholder="Pincode"
        keyboardType="numeric"
        value={form.pincode}
        onChangeText={(text) => setForm({ ...form, pincode: text })}
      />

      <Pressable
        style={styles.saveAddressBtn}
        onPress={() => {
          setAddress(form);
          setIsAddressOpen(false);
          showMessage({ message: 'Address saved', type: 'success' });
        }}
      >
        <Text style={styles.saveAddressText}>
          {address ? 'Update Address' : 'Save Address'}
        </Text>
      </Pressable>
    </View>
  )}
</Animated.View>


            {/* Payment Method */}
            <Animated.View entering={FadeIn.delay(700)} style={styles.paymentSection}>
              <Text style={styles.sectionTitle}>Payment Method</Text>

              <View style={styles.paymentOptions}>
                <Pressable
                  style={[
                    styles.paymentOption,
                    paymentMethod === 'CASH' && styles.paymentSelected,
                  ]}
                  onPress={() => setPaymentMethod('CASH')}
                >
                  <Text style={[styles.paymentText, paymentMethod === 'CASH' && styles.paymentSelected]}>Cash on Delivery</Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.paymentOption,
                    paymentMethod === 'ONLINE' && styles.paymentSelected,
                  ]}
                  onPress={() => setPaymentMethod('ONLINE')}
                >
                  <Text style={[styles.paymentText, paymentMethod === 'ONLINE' && styles.paymentSelected]}>Online Payment</Text>
                </Pressable>
              </View>
            </Animated.View>
          </ScrollView>


          {/* Bottom Checkout Button */}
          <View style={styles.bottomBar}>
            <View style={styles.bottomBarBg} />
            <View style={styles.bottomContent}>
            <Pressable
              style={[styles.checkoutBtn, placingOrder && { opacity: 0.7 }]}
              onPress={handlePlaceOrder}
              disabled={placingOrder}
            >
              {placingOrder ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.checkoutBtnText}>Place Order</Text>
              )}
            </Pressable>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F7',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#6B7280',
    fontFamily: Platform.select({ ios: 'System', android: 'Roboto' }),
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 56 : (StatusBar.currentHeight ?? 24) + 10,
    paddingBottom: 12,
    backgroundColor: '#F5F5F7',
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111',
    marginRight: 10,
  },
  menuBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadge: {
    marginLeft: 8,
    backgroundColor: '#111',
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    color: '#fff',
    fontWeight: '700',
  },

  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111',
    marginTop: 20,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#6B7280',
    marginBottom: 32,
  },
  shopBtn: {
    backgroundColor: '#111',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
  },
  shopBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Scroll
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 140,
  },

  // Cart Item
  cartItem: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingVertical: 8,   // reduced
    paddingHorizontal: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  
  itemMenu: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  itemImageWrapper: {
    width: 78,
    height: 78,
    borderRadius: 18,
    overflow: 'hidden',
    marginRight: 12,
    padding: 6,
    backgroundColor: '#F8F8F8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  itemInfo: {
    flex: 1,
    paddingTop: 2,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '400',
    color: '#111',
    marginBottom: -15,
  },  
  itemCategory: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 0,
  },
  sizeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#111',
    paddingHorizontal: 10,
    paddingVertical: 0,
    borderRadius: 10,
    marginBottom: 2,
  },
  sizeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F6F8',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#007AFF',
  },
  qtyDisplay: {
    width: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  wishlistBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  wishlistText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111',
  },

  // Promo Code
  promoSection: {
    marginTop: 6,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  promoTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 10,
  },
  promoInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoInput: {
    flex: 1,
    backgroundColor: '#111',
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 15,
    color: '#fff',
  },
  applyBtn: {
    marginLeft: 10,
    backgroundColor: '#C3F53C',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 22,
  },
  applyBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111',
  },

  // Payment Overview
  overviewSection: {
    marginTop: 6,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
  },
  overviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
    marginBottom: 10,
  },
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  overviewLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  overviewValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
  },
  divider: {
    height: 1,
    backgroundColor: '#EDEEF0',
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111',
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomBarBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#fff',
  },
  bottomContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 34 : 18,
  },
  checkoutBtn: {
    backgroundColor: '#111',
    paddingVertical: 16,
    borderRadius: 28,
    alignItems: 'center',
  },
  checkoutBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  //address
  addressSection: {
    marginTop: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  
  addressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  
  addressPlaceholder: {
    marginTop: 4,
    fontSize: 13,
    color: '#6B7280',
  },
  
  addressPreview: {
    marginTop: 4,
    fontSize: 13,
    color: '#111',
    fontWeight: '600',
  },
  
  addressFormWrapper: {
    marginTop: 14,
  },
  
  input: {
    backgroundColor: '#F4F6F8',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 14,
    color: '#111',
  },
  
  saveAddressBtn: {
    marginTop: 6,
    backgroundColor: '#111',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  
  saveAddressText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  
  // Payment
  paymentSection: {
    marginTop: 10,
    backgroundColor: '#fff',
    borderRadius: 6,
    padding: 14,
  },

  paymentOptions: {
    flexDirection: 'row',
    gap: 10,
  },

  paymentOption: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 5,
    backgroundColor: '#F4F6F8',
    alignItems: 'center',
  },

  paymentSelected: {
    backgroundColor: '#111',
    color: '#fff'
  },

  paymentText: {
    fontWeight: '700',
    color: '#111',
  },
});
