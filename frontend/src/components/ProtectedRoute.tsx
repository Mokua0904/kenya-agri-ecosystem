import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** If specified, only this single role can access the route. */
  role?: UserRole;
  /** If specified, any of these roles can access the route (overrides `role`). */
  allowedRoles?: UserRole[];
}

/**
 * ProtectedRoute — auth + role guard.
 *
 * Behaviour matrix:
 *   Not logged in           → /auth?redirect=<current path>
 *   Logged in, correct role → render children
 *   Logged in, wrong role   → redirect to their correct dashboard
 */
export default function ProtectedRoute({ children, role, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, role: userRole, loading } = useAuth();
  const location = useLocation();

  // Don't flash redirect while rehydrating from localStorage
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-terracotta/20 border-t-terracotta rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  // Role Authorization Check
  if (userRole) {
    let isAuthorized = true;

    // If `allowedRoles` is provided, check against the array
    if (allowedRoles && allowedRoles.length > 0) {
      isAuthorized = allowedRoles.includes(userRole);
    } 
    // Otherwise, fallback to checking the single `role` prop
    else if (role) {
      isAuthorized = userRole === role;
    }

    if (!isAuthorized) {
      // Redirect to the user's correct dashboard if they try to access the wrong area
      const dashboardMap: Record<UserRole, string> = {
        farmer: '/dashboard/farmer',
        buyer: '/dashboard/buyer',
        seller: '/dashboard/seller',
        importer: '/dashboard/buyer', // Importers share the Buyer dashboard
      };
      
      // Fallback to home page if the role map is somehow missing a new role
      return <Navigate to={dashboardMap[userRole] || '/'} replace />;
    }
  }

  return <>{children}</>;
}