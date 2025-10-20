// Token management utility for frontend

let accessToken: string | null = null;

export const setAccessToken = (token: string) => {
  accessToken = token;
};

export const getAccessToken = (): string | null => {
  return accessToken;
};

export const clearAccessToken = () => {
  accessToken = null;
};

export const setRefreshToken = (token: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('refreshToken', token);
  }
};

export const getRefreshToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('refreshToken');
  }
  return null;
};

export const clearRefreshToken = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('refreshToken');
  }
};

export const clearAllTokens = () => {
  clearAccessToken();
  clearRefreshToken();
};
