'use client';

import Image from 'next/image';
import styles from './GoogleLogin.module.css';

interface GoogleLoginProps {
  backendUrl: string;
}

const GoogleLogin = ({ backendUrl }: GoogleLoginProps) => {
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
