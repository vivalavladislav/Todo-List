'use client';
import { MouseEvent, useState } from 'react';
import { makeHttpRequest } from './services/api';

interface ResponseData {
  timestamp: string;
  data: string;
}

export default function Home() {
  const [response, setResponse] = useState<ResponseData>({ timestamp: '', data: '' });
  const [selectedUrl, setSelectedUrl] = useState<string>('http://localhost:3000');

  const urls = {
    local: 'http://localhost:3000',
    azure: 'https://todobackend-hqfrebdpg9ftgmhy.northeurope-01.azurewebsites.net'
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLSelectElement>): void => {
    setSelectedUrl(e.target.value);
  };

  const handleClick = async (e: MouseEvent<HTMLButtonElement>): Promise<void> => {
    const timestamp = new Date().toLocaleString();
    try {
      const data = await makeHttpRequest(selectedUrl);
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
      <div className="flex flex-col items-center gap-4">
        <button
          onClick={handleClick}
          className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5"
        >
          Check API health
        </button>
        <select
          value={selectedUrl}
          onChange={handleUrlChange}
          className="w-96 p-2 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black font-mono text-sm"
        >
          <option value={urls.local}>{urls.local}</option>
          <option value={urls.azure}>{urls.azure}</option>
        </select>
      </div>
      <textarea
        value={response.timestamp ? `Timestamp: ${response.timestamp}\n\nResponse:\n${response.data}` : ''}
        readOnly
        placeholder="Response will appear here..."
        className="w-96 h-48 p-4 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black font-mono text-sm resize-none"
      />
    </div>
  );
}