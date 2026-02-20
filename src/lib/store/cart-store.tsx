import { create } from 'zustand';
import { authenticatedClient } from '@/api/common/client';
import { showMessage } from 'react-native-flash-message';

type CartItem = {
  id: number;
  product_name: string;
  quantity: number;
  original_price: number;
  final_price: number;
  photo: string;
  quantity_remaining: number;
};

type CartState = {
  cartItems: CartItem[];
  subTotal: number;
  finalPrice: number;
  totalItems: number;
  shippingAmount: number;
  discountAmount: number;
  loadingProductId: number | null;
  address: {
    fullName: string;
    phone: string;
    line1: string;
    city: string;
    state: string;
    pincode: string;
  } | null;
  paymentMethod: 'CASH' | 'ONLINE';
  cartId: null;
  setAddress: (data: CartState['address']) => void;
  setPaymentMethod: (method: 'CASH' | 'ONLINE') => void;

  fetchCart: () => Promise<void>;
  addToCart: (productId: number, quantity: number) => Promise<void>;
  updateQuantity: (productId: number, newQuantity: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
};

const calculateCartTotals = (
  items: CartItem[],
  shipping: number,
  discount: number
) => {
  const subTotal = items.reduce(
    (sum, item) => sum + Number(item.original_price) * item.quantity,
    0
  );

  const totalItems = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const finalPrice = subTotal - discount + shipping;

  return { subTotal, totalItems, finalPrice };
};

export const useCart = create<CartState>((set, get) => ({
  cartItems: [],
  subTotal: 0,
  finalPrice: 0,
  totalItems: 0,
  shippingAmount: 0,
  discountAmount: 0,
  loadingProductId: null,
  cartId: null,
  address: null,
  paymentMethod: 'CASH',

  setAddress: (data) => set({ address: data }),

  setPaymentMethod: (method) => set({ paymentMethod: method }),
  

  fetchCart: async () => {
    try {
      const response = await authenticatedClient.get('api/shop/get_cart/');
      
      const cart =
        response?.data?.get_cart ??
        response?.data;

      if (cart) {
        const rawItems =
          cart.cartitem ?? cart.cartItem ?? cart.items ?? [];
        const items = rawItems.map((it: Record<string, unknown>) => ({
          ...it,
          id: (it.product as number) ?? (it.id as number),
        })) as CartItem[];
        const shipping = cart.shipping_amount ?? 0;
        const discount = cart.discount_amount ?? 0;
        const cartId = cart.id ?? null
        const totals = calculateCartTotals(items, shipping, discount);

        set({
          cartItems: items,
          shippingAmount: shipping,
          discountAmount: discount,
          cartId: cartId,
          ...totals,
        });
      }
    } catch (error) {
      console.log('Fetch cart error:', error);
    }
  },

  addToCart: async (productId: number, quantity: number) => {
    try {
      set({ loadingProductId: productId });

      const response = await authenticatedClient.post(
        'api/shop/add_to_cart/',
        {
          items: [
            {
              product: productId,
              quantity: quantity,
            },
          ],
        }
      );

      const data = response?.data;

      if (data?.add_to_cart?.status === 201) {
        const cart = data.get_cart ?? data;
        const rawItems = cart?.cartitem ?? cart?.cartItem ?? cart?.items ?? [];
        const items = rawItems.map((it: Record<string, unknown>) => ({
          ...it,
          id: (it.product as number) ?? (it.id as number),
        })) as CartItem[];
        const shipping = cart?.shipping_amount ?? 0;
        const discount = cart?.discount_amount ?? 0;

        const totals = calculateCartTotals(items, shipping, discount);

        set({
          cartItems: items,
          shippingAmount: shipping,
          discountAmount: discount,
          ...totals,
        });

        showMessage({
          message: data.add_to_cart.message || 'Cart updated',
          type: 'success',
          duration: 1500,
        });
      } else {
        showMessage({
          message: 'Something went wrong.',
          type: 'danger',
        });
      }
    } catch (error) {
      showMessage({
        message: 'Failed to update cart.',
        type: 'danger',
      });
    } finally {
      set({ loadingProductId: null });
    }
  },

  updateQuantity: async (productId: number, newQuantity: number) => {
    if (newQuantity < 0) return;

    if (newQuantity === 0) {
      return get().removeFromCart(productId);
    }

    return get().addToCart(productId, newQuantity);
  },

  removeFromCart: async (productId: number) => {
    try {
      set({ loadingProductId: productId });

      const response = await authenticatedClient.post(
        'api/shop/add_to_cart/',
        {
          items: [
            {
              product: productId,
              quantity: 0,
            },
          ],
        }
      );

      const data = response?.data;

      if (data?.add_to_cart?.status === 201) {
        const cart = data.get_cart ?? data;
        const rawItems = cart?.cartitem ?? cart?.cartItem ?? cart?.items ?? [];
        const items = rawItems.map((it: Record<string, unknown>) => ({
          ...it,
          id: (it.product as number) ?? (it.id as number),
        })) as CartItem[];
        const shipping = cart?.shipping_amount ?? 0;
        const discount = cart?.discount_amount ?? 0;

        const totals = calculateCartTotals(items, shipping, discount);

        set({
          cartItems: items,
          shippingAmount: shipping,
          discountAmount: discount,
          ...totals,
        });

        showMessage({
          message: 'Item removed from cart',
          type: 'success',
          duration: 1500,
        });
      } else {
        showMessage({
          message: 'Failed to remove item.',
          type: 'danger',
        });
      }
    } catch (error) {
      showMessage({
        message: 'Failed to remove item.',
        type: 'danger',
      });
    } finally {
      set({ loadingProductId: null });
    }
  },
}));
