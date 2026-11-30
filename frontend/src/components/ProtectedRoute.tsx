import {Navigate, Outlet, useLocation} from 'react-router-dom';
import {homePathFor, useAuthStore} from '../stores/authStore';
import type {UserType} from '../lib/types';
import {Spinner} from './Spinner';

export function ProtectedRoute({role}: {role: UserType}) {
  const {user, status} = useAuthStore();
  const location = useLocation();

  if (status !== 'ready') return <Spinner />;
  if (!user) return <Navigate to="/sign-in" replace state={{from: location.pathname}} />;
  if (user.type !== role) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}
