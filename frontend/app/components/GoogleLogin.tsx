'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import styles from './GoogleLogin.module.css';
import { refreshAccessToken, User, logout } from '../services/api';
import { getRefreshToken, setAccessToken, clearAllTokens } from '../utils/tokenManager';

interface GoogleLoginProps {
  backendUrl: string;
  onAuthStateChanged?: (user: User | null) => void;
}

const GoogleLogin = ({ backendUrl, onAuthStateChanged }: GoogleLoginProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in by using refresh token
    const checkUser = async () => {
      if(backendUrl === "") 
        return;
      
      try {
        const refreshToken = getRefreshToken();
        
        if (!refreshToken) {
          // No refresh token, user is not logged in
          onAuthStateChanged?.(null);
          setLoading(false);
          return;
        }

        // Call refresh endpoint to get new access token and user info
        const response = await refreshAccessToken(backendUrl, refreshToken);
        
        if (response.success && response.user && response.accessToken) {
          // Store the new access token
          setAccessToken(response.accessToken);
          setUser(response.user);
          onAuthStateChanged?.(response.user);
        } else {
          // Invalid refresh token
          clearAllTokens();
          onAuthStateChanged?.(null);
        }
      } catch (error) {
        console.error('Error refreshing token:', error);
        // Clear tokens if refresh fails
        clearAllTokens();
        onAuthStateChanged?.(null);
      } finally {
        setLoading(false);
      }
    };

    checkUser();
  }, [backendUrl, onAuthStateChanged]);

  const handleGoogleLogin = () => {
    window.location.href = `${backendUrl}/api/auth/google`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-black border border-black/[.08] dark:border-white/[.145] rounded">
        <span className="text-sm text-black dark:text-white">Loading...</span>
      </div>
    );
  }

  if (user) {
    const handleLogout = async () => {
      try {
        await logout(backendUrl);
        clearAllTokens();
        setUser(null);
        // Notify parent about logout
        onAuthStateChanged?.(null);
        window.location.reload(); // Refresh the page to reset the application state
      } catch (error) {
        console.error('Error logging out:', error);
        // Clear tokens even if logout request fails
        clearAllTokens();
        setUser(null);
        onAuthStateChanged?.(null);
      }
    };

    return (
      <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-black rounded border border-black/[.08] dark:border-white/[.145]">
        <span className="text-sm text-black dark:text-white font-medium">Welcome, {user.displayName}!</span>
        <button 
          onClick={handleLogout}
          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white rounded text-sm transition-colors ml-3"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <button 
      onClick={handleGoogleLogin}
      className={styles.googleButton}
    >
      <Image
        src="/google.svg"
        alt="Google logo"
        width={24}
        height={24}
        className={styles.googleIcon}
      />
      <span>Sign in with Google</span>
    </button>
  );
};

export default GoogleLogin;
