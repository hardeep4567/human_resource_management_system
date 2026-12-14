import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { login as loginRequest } from '../services/api';
import { clearSession, getSession, saveSession } from '../utils/session';

const pick = (...values) => values.find((value) => value !== undefined && value !== null && value !== '');
const errorMessage = (error) => error?.response?.data?.detail
  || error?.response?.data?.message
  || error?.message
  || 'Something went wrong. Please try again.';

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await loginRequest(credentials);
    const payload = response?.data || response;
    const token = pick(payload?.access_token, payload?.token, payload?.accessToken, payload?.extra?.token, response?.access_token, response?.token);
    const rawUser = payload?.user || payload?.account || payload?.employee || payload?.profile || payload?.data || payload;

    if (!token) {
      return rejectWithValue('The server response did not include an access token. Please check your API response format.');
    }

    const user = {
      ...rawUser,
      id: pick(rawUser?.id, rawUser?._id),
      name: pick(rawUser?.name, rawUser?.full_name, rawUser?.fullName, rawUser?.first_name, credentials.email?.split('@')[0], 'Team member'),
      email: pick(rawUser?.email, credentials.email),
      role: String(pick(rawUser?.role, rawUser?.user_type, credentials.portal, 'employee')).toLowerCase(),
    };

    saveSession({ token, user });
    return user;
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: getSession()?.user || null,
    status: 'idle',
  },
  reducers: {
    loggedOut(state) {
      state.user = null;
      state.status = 'idle';
    },
    profileUpdated(state, action) {
      state.user = action.payload;
    },
  },
  extraReducers(builder) {
    builder
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.status = 'succeeded';
      })
      .addCase(loginUser.rejected, (state) => {
        state.status = 'failed';
      });
  },
});

const { loggedOut } = authSlice.actions;
const { profileUpdated } = authSlice.actions;

export const logout = () => (dispatch) => {
  clearSession();
  dispatch(loggedOut());
};

export const updateCurrentUser = (updates) => (dispatch, getState) => {
  const session = getSession();
  const currentUser = getState().auth.user;
  if (!session?.token || !currentUser) {
    throw new Error('You must be signed in to update your profile.');
  }

  const user = { ...currentUser, ...updates };
  saveSession({ ...session, user });
  dispatch(profileUpdated(user));
  return user;
};

export default authSlice.reducer;
