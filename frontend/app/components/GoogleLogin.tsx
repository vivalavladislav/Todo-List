'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import styles from './GoogleLogin.module.css';
import { getCurrentUser, User, logout, finalizeAuth } from '../services/api';

interface GoogleLoginProps {
  backendUrl: string;
  onAuthStateChanged?: (user: User | null) => void;
}

const GoogleLogin = ({ backendUrl, onAuthStateChanged }: GoogleLoginProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const finalizeAuthentication = async (token: string) => {
      try {
        const response = await finalizeAuth(backendUrl, token);
        if (response.success && response.user) {
          setUser(response.user);
          onAuthStateChanged?.(response.user);
        }
      } catch (error) {
        console.error('Error finalizing authentication:', error);
        onAuthStateChanged?.(null);
      } finally {
        setLoading(false);
      }
    };

    const checkUser = async () => {
      if(backendUrl === "") {
        setLoading(false);
        return;
      }
      
      // Check for token in URL parameters
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');
        if (token) {
          finalizeAuthentication(token);
          // Clean up the URL
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }
      }

      try {
        const userData = await getCurrentUser(backendUrl);
        setUser(userData);
        onAuthStateChanged?.(userData);
      } catch (error) {
        console.error('Error fetching user:', error);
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
      <div className={styles.googleButton}>
        <span>Loading...</span>
      </div>
    );
  }

  if (user) {
    const handleLogout = async () => {
      try {
        await logout(backendUrl);
        setUser(null);
        // Notify parent about logout
        onAuthStateChanged?.(null);
        window.location.reload(); // Refresh the page to reset the application state
      } catch (error) {
        console.error('Error logging out:', error);
      }
    };

    return (
      <div className={styles.userInfo}>
        <span className={styles.userName}>Welcome, {user.displayName}!</span>
        <button 
          onClick={handleLogout}
          className={styles.logoutButton}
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
