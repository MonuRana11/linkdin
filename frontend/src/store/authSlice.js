import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { authApi, userApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { connectSocket, disconnectSocket } from "../socket/socket";

export const fetchMe = createAsyncThunk("auth/me", async (_, { rejectWithValue }) => {
  try { return (await authApi.me()).user; } catch (e) { return rejectWithValue(e?.response?.status === 401 ? null : getErrorMessage(e)); }
});
export const login = createAsyncThunk("auth/login", async (body, { rejectWithValue }) => {
  try { return (await authApi.login(body)).user; } catch (e) { return rejectWithValue(e); }
});
export const register = createAsyncThunk("auth/register", async (body, { rejectWithValue }) => {
  try { return (await authApi.register(body)).user; } catch (e) { return rejectWithValue(e); }
});
export const logout = createAsyncThunk("auth/logout", async () => {
  try { await authApi.logout(); } finally { disconnectSocket(); }
});

const slice = createSlice({
  name: "auth",
  initialState: { user: null, initializing: true, serverError: null },
  reducers: {
    setUser: (s, a) => { s.user = a.payload; },
    clearUser: (s) => { s.user = null; },
  },
  extraReducers: (b) => {
    b.addCase(fetchMe.fulfilled, (s, a) => { s.user = a.payload; s.initializing = false; })
      .addCase(fetchMe.rejected, (s, a) => { s.user = null; s.initializing = false; s.serverError = a.payload || null; })
      .addCase(login.fulfilled, (s, a) => { s.user = a.payload; })
      .addCase(register.fulfilled, (s, a) => { s.user = a.payload; })
      .addCase(logout.fulfilled, (s) => { s.user = null; })
      .addCase(logout.rejected, (s) => { s.user = null; });
  },
});

export const { setUser, clearUser } = slice.actions;
export const selectUser = (s) => s.auth.user;
export default slice.reducer;

// Convenience thunk used by profile pages after any profile mutation.
export const refreshUser = () => async (dispatch) => {
  const { user } = await authApi.me();
  dispatch(setUser(user));
  return user;
};
export { userApi, connectSocket };
