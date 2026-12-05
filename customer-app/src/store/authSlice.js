import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../api/client';
import { resetSocket } from '../api/socket';

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/auth/me');
    return res.data.data.user;
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/login', credentials);
    localStorage.setItem('cravely_customer_token', res.data.data.token);
    resetSocket();
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const registerUser = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/register', { ...payload, role: 'customer' });
    localStorage.setItem('cravely_customer_token', res.data.data.token);
    resetSocket();
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err);
  }
});

export const toggleWishlistItem = createAsyncThunk('auth/toggleWishlist', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/wishlist', payload);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err);
  }
});

const savedLocation = (() => {
  try {
    return JSON.parse(localStorage.getItem('cravely_location')) || {
      label: 'Koramangala 4th Block, Bengaluru',
      city: 'Bengaluru',
      lat: 12.9352,
      lng: 77.6245,
    };
  } catch {
    return { label: 'Koramangala 4th Block, Bengaluru', city: 'Bengaluru', lat: 12.9352, lng: 77.6245 };
  }
})();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    token: localStorage.getItem('cravely_customer_token') || null,
    loading: false,
    location: savedLocation,
    error: null,
  },
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      localStorage.removeItem('cravely_customer_token');
      resetSocket();
    },
    setLocation: (state, action) => {
      state.location = action.payload;
      localStorage.setItem('cravely_location', JSON.stringify(action.payload));
    },
    setUser: (state, action) => {
      state.user = action.payload;
    },
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.pending, (state) => { state.loading = true; })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(fetchMe.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        localStorage.removeItem('cravely_customer_token');
      })
      .addCase(loginUser.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Login failed';
      })
      .addCase(registerUser.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Registration failed';
      })
      .addCase(toggleWishlistItem.fulfilled, (state, action) => {
        if (state.user) {
          state.user.wishlistRestaurants = action.payload.wishlistRestaurants;
          state.user.wishlistFoods = action.payload.wishlistFoods;
        }
      });
  },
});

export const { logout, setLocation, setUser, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
