interface ApiResponse {
// eslint-disable-next-line @typescript-eslint/no-explicit-any
  data?: any;
  message?: string;
  url?: string;
}

export const makeHttpRequest = async (baseUrl: string): Promise<ApiResponse> => {
  const url = `${baseUrl}/health`;
  try {
    const response = await fetch(url, {
      method: 'GET',
    });
    const data: ApiResponse = await response.json();
    console.log('Response:', data);
    return {
      ...data,
      url: url
    };
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};
