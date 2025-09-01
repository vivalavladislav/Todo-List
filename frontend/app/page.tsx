'use client';
import { MouseEvent, useState } from 'react';
import { makeHttpRequest } from './services/api';

interface ResponseData {
  timestamp: string;
  data: string;
}

interface Note {
  _id: string;
  payload: string;
  createdAt?: string;
  updatedAt?: string;
}

interface NotesResponse {
  success: boolean;
  notes: Note[];
}

export default function Home() {
  const [response, setResponse] = useState<ResponseData>({ timestamp: '', data: '' });
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState<string>('');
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
      console.error('API Error:', error);
      setResponse({
        timestamp,
        data: `Error occurred while fetching data: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  };

  const handleGetNotes = async () => {
    try {
      const response = await fetch(`${selectedUrl}/api/notes`);
      const data: NotesResponse = await response.json();
      if (data.success) {
        setNotes(data.notes);
        setResponse({
          timestamp: new Date().toLocaleString(),
          data: JSON.stringify(data.notes, null, 2)
        });
      }
    } catch (error) {
      console.error('Error fetching notes:', error);
      setResponse({
        timestamp: new Date().toLocaleString(),
        data: 'Error occurred while fetching notes'
      });
    }
  };

  const handlePostNote = async () => {
    if (!newNote.trim()) {
      setResponse({
        timestamp: new Date().toLocaleString(),
        data: 'Please enter a note before posting'
      });
      return;
    }

    try {
      const response = await fetch(`${selectedUrl}/api/notes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ payload: newNote }),
      });

      const data = await response.json();
      setNewNote(''); // Clear the input field
      handleGetNotes(); // Refresh the notes list
      setResponse({
        timestamp: new Date().toLocaleString(),
        data: 'Note posted successfully!'
      });
    } catch (error) {
      console.error('Error posting note:', error);
      setResponse({
        timestamp: new Date().toLocaleString(),
        data: `Error posting note: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-4">
      <div className="flex flex-col items-center gap-4">
        <select
          value={selectedUrl}
          onChange={handleUrlChange}
          className="w-96 p-2 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black font-mono text-sm"
        >
          <option value={urls.local}>{urls.local}</option>
          <option value={urls.azure}>{urls.azure}</option>
        </select>
        <div className="flex flex-col gap-4">
          <div className="flex gap-4">
            <button
              onClick={handleClick}
              className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5"
            >
              Check API health
            </button>
            <button
              onClick={handleGetNotes}
              className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm sm:text-base h-10 sm:h-12 px-4 sm:px-5"
            >
              Get all notes
            </button>
          </div>
          
          <div className="flex gap-2">
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handlePostNote()}
              placeholder="Enter your note here..."
              className="flex-1 p-2 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black"
            />
            <button
              onClick={handlePostNote}
              className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm sm:text-base h-10 px-4"
            >
              Post Note
            </button>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-4 w-96">
        {/* API Response */}
        <textarea
          value={response.timestamp ? `Timestamp: ${response.timestamp}\n\nResponse:\n${response.data}` : ''}
          readOnly
          placeholder="Response will appear here..."
          className="w-full h-24 p-4 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black font-mono text-sm resize-none"
        />
        
        {/* Notes List */}
        <div className="w-full flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Notes List</h2>
          {notes.length > 0 ? (
            <div className="flex flex-col gap-2">
              {notes.map((note) => (
                <div 
                  key={note._id}
                  className="p-4 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black"
                >
                  {note.payload}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-center py-4">
              No notes available. Click &quot;Get all notes&quot; to fetch notes.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}