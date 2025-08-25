'use client';
import { MouseEvent, useState } from 'react';
import { makeHttpRequest } from './services/api';

interface ResponseData {
  timestamp: string;
  data: string;
}

export default function Home(): React.ReactElement {
  const [response, setResponse] = useState<ResponseData>({ timestamp: '', data: '' });

  const handleClick = async (e: MouseEvent<HTMLButtonElement>): Promise<void> => {
    const timestamp = new Date().toLocaleString();
    try {
      const data = await makeHttpRequest();
      setResponse({
        timestamp,
        data: JSON.stringify(data, null, 2)
      });
    } catch (error: unknown) {
      setResponse({
        timestamp,
        data: 'Error occurred while fetching data'
      });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <button
        onClick={handleClick}
        className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5"
      >
        Make HTTP Request
      </button>
      <textarea
        value={response.timestamp ? `Timestamp: ${response.timestamp}\n\nResponse:\n${response.data}` : ''}
        readOnly
        placeholder="Response will appear here..."
        className="w-96 h-48 p-4 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black font-mono text-sm resize-none"
      />
    </div>
  );
}
