'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import styles from './GoogleLogin.module.css';

const GoogleLogin = () => {
  const [backendUrl, setBackendUrl] = useState(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000');

  useEffect(() => {
    // Update backend URL based on environment
    if (process.env.NODE_ENV === 'production') {
      setBackendUrl('https://todobackend-hqfrebdpg9ftgmhy.northeurope-01.azurewebsites.net');
    }
  }, []);

  const handleGoogleLogin = () => {
    window.location.href = `${backendUrl}/api/auth/google`;
  };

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
