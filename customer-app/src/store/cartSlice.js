import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/client';

export const fetchCart = createAsyncThunk('cart/fetch', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/cart');
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const addCartItem = createAsyncThunk('cart/addItem', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post('/cart/items', payload);
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue({ ...err, pendingPayload: payload });
  }
});

export const updateCartItemQty = createAsyncThunk('cart/updateQty', async ({ itemId, quantity }, { rejectWithValue }) => {
  try {
    const res = await api.patch(`/cart/items/${itemId}`, { quantity });
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const applyCartCoupon = createAsyncThunk('cart/applyCoupon', async (code, { rejectWithValue }) => {
  try {
    const res = await api.post('/cart/coupon', { code });
    return res.data.data.cart;
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const clearServerCart = createAsyncThunk('cart/clear', async (_, { rejectWithValue }) => {
  try {
    await api.delete('/cart');
    return null;
  } catch (err) {
    return rejectWithValue(err);
  }
});

const emptyCart = {
  restaurant: null,
  items: [],
  couponCode: '',
  pricing: { subtotal: 0, discount: 0, deliveryFee: 0, packagingFee: 0, tax: 0, total: 0 },
};

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    cart: emptyCart,
    loading: false,
    conflictPayload: null,
    error: null,
  },
  reducers: {
    resetCartState: (state) => {
      state.cart = emptyCart;
      state.conflictPayload = null;
    },
    dismissConflict: (state) => {
      state.conflictPayload = null;
    },
    clearCartError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.cart = action.payload || emptyCart;
      })
      .addCase(addCartItem.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addCartItem.fulfilled, (state, action) => {
        state.loading = false;
        state.cart = action.payload;
        state.conflictPayload = null;
      })
      .addCase(addCartItem.rejected, (state, action) => {
        state.loading = false;
        if (action.payload?.code === 'CART_RESTAURANT_CONFLICT') {
          state.conflictPayload = action.payload.pendingPayload;
        } else {
          state.error = action.payload?.message || 'Could not add item';
        }
      })
      .addCase(updateCartItemQty.fulfilled, (state, action) => {
        state.cart = action.payload || emptyCart;
      })
      .addCase(applyCartCoupon.fulfilled, (state, action) => {
        state.cart = action.payload;
        state.error = null;
      })
      .addCase(applyCartCoupon.rejected, (state, action) => {
        state.error = action.payload?.message || 'Invalid coupon';
      })
      .addCase(clearServerCart.fulfilled, (state) => {
        state.cart = emptyCart;
      });
  },
});

export const { resetCartState, dismissConflict, clearCartError } = cartSlice.actions;
export default cartSlice.reducer;
