import { createSlice } from '@reduxjs/toolkit';

const initialDark = localStorage.getItem('cravely_dark_mode') === 'true';
if (initialDark) {
  document.documentElement.classList.add('dark');
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: { darkMode: initialDark },
  reducers: {
    toggleDarkMode: (state) => {
      state.darkMode = !state.darkMode;
      localStorage.setItem('cravely_dark_mode', String(state.darkMode));
      if (state.darkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    },
  },
});

export const { toggleDarkMode } = themeSlice.actions;
export default themeSlice.reducer;
