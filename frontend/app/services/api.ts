import { MAX_NOTE_LENGTH } from '../constants';
import { getAccessToken, setAccessToken, getRefreshToken, clearAllTokens } from '../utils/tokenManager';

interface GetHealthResponse {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: any;
  message?: string;
  url?: string;
}

export interface User {
  displayName: string;
  email: string;
}

interface UserResponse {
  success: boolean;
  user?: User;
  message?: string;
  accessToken?: string;
}

interface LogoutResponse {
  success: boolean;
  message: string;
}

const fetchWithCredentials = async (url: string, options: RequestInit = {}): Promise<Response> => {
  // Helper function to build headers with access token
  const buildHeaders = (token: string | null): Record<string, string> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add existing headers from options
    if (options.headers) {
      Object.entries(options.headers).forEach(([key, value]) => {
        if (typeof value === 'string') {
          headers[key] = value;
        }
      });
    }

    // Add Authorization header if access token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  };

  // First attempt with current access token
  const accessToken = getAccessToken();
  let response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: buildHeaders(accessToken)
  });

  // If 401, attempt to refresh token and retry once
  if (response.status === 401) {
    const refreshToken = getRefreshToken();
    
    if (refreshToken) {
      try {
        // Extract base URL from the current request URL
        const urlObj = new URL(url);
        const baseUrl = `${urlObj.protocol}//${urlObj.host}`;
        
        // Attempt to refresh the access token
        const refreshResponse = await fetch(`${baseUrl}/api/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refreshToken })
        });

        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          
          if (refreshData.success && refreshData.accessToken) {
            // Store the new access token
            setAccessToken(refreshData.accessToken);
            
            // Retry the original request with the new token
            response = await fetch(url, {
              ...options,
              credentials: 'include',
              headers: buildHeaders(refreshData.accessToken)
            });
            
            return response;
          }
        }
      } catch (error) {
        console.error('Error refreshing token:', error);
      }
    }
    
    // If refresh failed or no refresh token, clear tokens
    clearAllTokens();
  }

  return response;
}

export interface Note {
  _id: string;
  payload: string;
  createdAt?: string;
  updatedAt?: string;
}

interface NotesResponse {
  success: boolean;
  notes: Note[];
}

export const logout = async (baseUrl: string): Promise<LogoutResponse> => {
  const response = await fetchWithCredentials(`${baseUrl}/api/auth/logout`, {
    method: 'POST'
  });
  return await response.json();
};

export const refreshAccessToken = async (baseUrl: string, refreshToken: string): Promise<UserResponse> => {
  const response = await fetch(`${baseUrl}/api/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refreshToken })
  });
  
  if (!response.ok) {
    throw new Error('Failed to refresh token');
  }
  
  return await response.json();
};

export const checkBackendHealth = async (baseUrl: string): Promise<GetHealthResponse> => {
  const url = `${baseUrl}/api`;
  try {
    const response = await fetchWithCredentials(url, {
      method: 'GET',
    });
    const data: GetHealthResponse = await response.json();
    console.log('Health check response:', data);
    return {
      ...data,
      url: url
    };
  } catch (error) {
    console.error('Health check error:', error);
    throw error;
  }
};

export const getAllNotes = async (baseUrl: string): Promise<Note[]> => {
  try {
    const response = await fetchWithCredentials(`${baseUrl}/api/notes`);
    const data: NotesResponse = await response.json();
    console.log('Get notes response:', data);
    if (data.success) {
      return data.notes;
    }
    throw new Error('Failed to get notes');
  } catch (error) {
    console.error('Get notes error:', error);
    throw error;
  }
};

export const createNote = async (baseUrl: string, payload: string): Promise<Note> => {
  if (!payload.trim()) {
    throw new Error('Note content cannot be empty');
  }

  if (payload.length > MAX_NOTE_LENGTH) {
    const message = `Note is too long. Maximum length is ${MAX_NOTE_LENGTH} characters.`;
    alert(message);
    throw new Error(message);
  }

  try {
    const response = await fetchWithCredentials(`${baseUrl}/api/notes`, {
      method: 'POST',
      body: JSON.stringify({ payload }),
    });

    if (!response.ok) {
      throw new Error('Failed to create note');
    }

    const data = await response.json();
    console.log('Create note response:', data);
    return data.note;
  } catch (error) {
    console.error('Create note error:', error);
    throw error;
  }
};

export const deleteNote = async (baseUrl: string, noteId: string): Promise<void> => {
  try {
    const response = await fetchWithCredentials(`${baseUrl}/api/notes/${noteId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Failed to delete note');
    }

    const data = await response.json();
    console.log('Delete note response:', data);
  } catch (error) {
    console.error('Delete note error:', error);
    throw error;
  }
};

export const getCurrentUser = async (baseUrl: string): Promise<User | null> => {
  try {
    const response = await fetchWithCredentials(`${baseUrl}/api/auth/user`);
    const data: UserResponse = await response.json();
    
    if (data.success && data.user) {
      return data.user;
    }
    return null;
  } catch (error) {
    console.error('Get user error:', error);
    return null;
  }
};

export const updateNote = async (baseUrl: string, noteId: string, payload: string): Promise<Note> => {
  if (!payload.trim()) {
    throw new Error('Note content cannot be empty');
  }

  if (payload.length > MAX_NOTE_LENGTH) {
    const message = `Note is too long. Maximum length is ${MAX_NOTE_LENGTH} characters.`;
    alert(message);
    throw new Error(message);
  }

  try {
    const response = await fetchWithCredentials(`${baseUrl}/api/notes/${noteId}`, {
      method: 'PUT',
      body: JSON.stringify({ payload }),
    });

    if (!response.ok) {
      throw new Error('Failed to update note');
    }

    const data = await response.json();
    console.log('Update note response:', data);
    return data.note; // Return the updated note from the response
  } catch (error) {
    console.error('Update note error:', error);
    throw error;
  }
};
