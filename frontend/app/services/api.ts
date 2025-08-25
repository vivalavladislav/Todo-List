interface ApiResponse {
  // Define your expected API response structure here
  // For example:
  data?: any;
  message?: string;
}

export const makeHttpRequest = async (): Promise<ApiResponse> => {
  try {
    const response = await fetch('http://localhost:3000/health', {
      method: 'GET',
    });
    const data: ApiResponse = await response.json();
    console.log('Response:', data);
    return data;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};
