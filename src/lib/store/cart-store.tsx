import { create } from 'zustand';
import axios from 'axios';
import { useAuth } from '@/lib/auth';
import { client, authenticatedClient } from '@/api/common/client';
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
  items: CartItem[];
  totalPrice: number;
  totalItems: number;
  isLoading: boolean;
  addToCart: (productId: number) => Promise<void>;
  setCartFromResponse: (cart: any) => void;
};

export const useCart = create<CartState>((set, get) => ({
  items: [],
  totalPrice: 0,
  totalItems: 0,
  isLoading: false,

  setCartFromResponse: (cartResponse) => {
    const cartItems = cartResponse?.cartitem ?? [];

    set({
      items: cartItems,
      totalItems: cartResponse?.final_item ?? 0,
      totalPrice: cartResponse?.final_price ?? 0,
    });
  },

  addToCart: async (productId: number) => {
    try {
      set({ isLoading: true });
  
      const response = await authenticatedClient.post('api/shop/add_to_cart/', {
        items: [
          {
            product: productId,
            quantity: 1,
          },
        ],
      });

      console.log(response.data)

      if (response?.data?.add_to_cart?.status === 201) {
        // update cart state
        console.log(response.data.add_to_cart.message)
        showMessage({
          message: response.data.add_to_cart.message || "Item added to cart!",
          type: 'success',
        });
        set((state) => ({
          cartItems: response.data.get_cart.cartitem,
          isLoading: false,
        }));
  
        return {
          success: true,
          message: response.data.add_to_cart.message || "Item added to cart!",
        };
      }
  
      set({ isLoading: false });
  
      return {
        success: false,
        message: "Something went wrong.",
      };
    } catch (error) {
      set({ isLoading: false });
  
      return {
        success: false,
        message: "Failed to add item. Please try again.",
      };
    }
  },
}));
