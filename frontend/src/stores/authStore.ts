import {create} from 'zustand';
import * as authApi from '../api/authApi';
import type {Me} from '../lib/types';

type AuthState = {
  user: Me | null;
  status: 'idle' | 'loading' | 'ready';
  loadMe: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<Me>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>(set => ({
  user: null,
  status: 'idle',

  async loadMe() {
    set({status: 'loading'});
    try {
      set({user: await authApi.getMe(), status: 'ready'});
    } catch {
      set({user: null, status: 'ready'});
    }
  },

  async signIn(email, password) {
    await authApi.login({email, password});
    const user = await authApi.getMe();
    set({user, status: 'ready'});
    return user;
  },

  async signOut() {
    try {
      await authApi.logout();
    } finally {
      set({user: null, status: 'ready'});
    }
  }
}));

export function homePathFor(user: Me | null) {
  if (!user) return '/sign-in';
  return user.type === 'admin' ? '/faculty' : '/student';
}
