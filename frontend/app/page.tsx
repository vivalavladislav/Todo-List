'use client';
import { MouseEvent, useState, useEffect, useCallback, useRef } from 'react';
import { MAX_NOTE_LENGTH } from './constants';
import { checkBackendHealth, getAllNotes, createNote, updateNote, deleteNote } from './services/api';
import type { Note, User } from './services/api';
import GoogleLogin from './components/GoogleLogin';
import { setAccessToken, setRefreshToken } from './utils/tokenManager';

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState<string>('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);  // Start with drawer open
  const [selectedUrl, setSelectedUrl] = useState<string>('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [editedContent, setEditedContent] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<string>('');

  const urls = {
    local: 'http://localhost:3000',
    azure: 'https://todobackend-hqfrebdpg9ftgmhy.northeurope-01.azurewebsites.net'
  };

  const isLocalhost = useCallback(() => selectedUrl === urls.local, [selectedUrl]);

  // Parse tokens from URL and store them
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const accessTokenFromUrl = urlParams.get('accessToken');
      const refreshTokenFromUrl = urlParams.get('refreshToken');

      if (accessTokenFromUrl && refreshTokenFromUrl) {
        // Store tokens
        setAccessToken(accessTokenFromUrl);
        setRefreshToken(refreshTokenFromUrl);
        
        console.log('Tokens received and stored');

        // Clean URL by removing token parameters
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    }
  }, []);

  // Set URL based on environment
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 768) {
      setIsDrawerOpen(false);
    }

    if (typeof window !== 'undefined') {
      const newUrl = window.location.hostname === 'localhost' ? urls.local : urls.azure;
      setSelectedUrl(newUrl);
    }
  }, []);

  const handleAuthStateChanged = useCallback((user: User | null) => {
    setIsAuthenticated(!!user);
    if (user && selectedUrl) {
      // User is logged in, fetch notes
      handleGetNotes();
    } else {
      // User is logged out, clear notes
      setNotes([]);
    }
  }, [selectedUrl]);

  const handleHealthClick = async (e: MouseEvent<HTMLButtonElement>): Promise<void> => {
    try {
      const data = await checkBackendHealth(selectedUrl);
      console.log('Health check response:', data);
      alert('API is healthy!');
    } catch (error: unknown) {
      console.error('API Error:', error);
      alert(`Error checking API health: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleGetNotes = async () => {
    try {
      console.log('Url:', selectedUrl);
      const notesData = await getAllNotes(selectedUrl);
      setNotes(notesData);
    } catch (error) {
      console.error('Error fetching notes:', error);
      alert(`Error fetching notes: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handlePostNote = async () => {
    if (!newNote.trim()) {
      alert('Please enter a note before posting');
      return;
    }

    try {
      await createNote(selectedUrl, newNote);
      setNewNote(''); // Clear the input field
      handleGetNotes(); // Refresh the notes list
    } catch (error) {
      console.error('Error posting note:', error);
      alert(`Error posting note: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleUpdateNote = useCallback(async () => {
    if (!selectedNote || !editedContent.trim()) {
      return;
    }

    try {
      setUpdateStatus('Saving...');
      const updatedNote = await updateNote(selectedUrl, selectedNote._id, editedContent);
      setSelectedNote(updatedNote);
      setNotes(prevNotes => 
        prevNotes
          .map(note => note._id === selectedNote._id ? updatedNote : note)
          .sort((a, b) => {
            const dateA = new Date(a.updatedAt || 0).getTime();
            const dateB = new Date(b.updatedAt || 0).getTime();
            return dateB - dateA;
          })
      );
      setUpdateStatus('Saved');
      setTimeout(() => setUpdateStatus(''), 2000); // Clear status after 2 seconds
    } catch (error) {
      console.error('Error updating note:', error);
      setUpdateStatus('Error saving');
      setTimeout(() => setUpdateStatus(''), 2000);
    }
  }, [selectedNote, editedContent, selectedUrl]);

  // Auto-save effect
  useEffect(() => {
    if (!isTyping) return;

    const timer = setTimeout(() => {
      setIsTyping(false);
      handleUpdateNote();
    }, 1000);

    return () => clearTimeout(timer);
  }, [isTyping, handleUpdateNote]);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Top Bar */}
      <div className={`sticky top-0 z-10 bg-white dark:bg-black border-b border-black/[.08] dark:border-white/[.145] p-4 ${isLocalhost() ? '' : 'hidden'}`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <button
              onClick={() => setIsDrawerOpen(prev => !prev)}
              className="md:hidden rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm h-10 w-10"
              aria-label="Toggle notes list"
            >
              ☰
            </button>
            <span className="font-semibold text-lg">Todo List</span>
            <select
              value={selectedUrl}
              onChange={(e) => {
                setSelectedUrl(e.target.value)
              }}
              className="max-w-[130px] p-2 rounded-lg border border-solid border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black font-mono text-sm"
            >
              <option value={urls.local}>{urls.local}</option>
              <option value={urls.azure}>{urls.azure}</option>
            </select>
            <button
              onClick={handleHealthClick}
              className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm h-10 px-4"
            >
              Check API health
            </button>
            <button
              onClick={handleGetNotes}
              className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm h-10 px-4"
            >
              Get all notes
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Button - Always visible on mobile when not on localhost */}
      {!isLocalhost() && (
        <div className="md:hidden sticky top-0 z-10 bg-white dark:bg-black border-b border-black/[.08] dark:border-white/[.145] p-4">
          <button
            onClick={() => setIsDrawerOpen(prev => !prev)}
            className="rounded-full border border-solid border-black/[.08] dark:border-white/[.145] transition-colors flex items-center justify-center hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent font-medium text-sm h-10 w-10"
            aria-label="Toggle notes list"
          >
            ☰
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 p-4">
        {/* Input Area - Centered */}
        {/* <div className="max-w-2xl mx-auto mb-8">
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
        </div> */}
        
        {/* Main Container with Notes List Drawer and Editor */}
        <div className="relative flex">
          {/* Notes List Drawer */}
          <div 
            className={`fixed md:static top-[73px] bottom-0 left-0 w-80 bg-white dark:bg-black border-r border-black/[.08] dark:border-white/[.145] transform transition-transform duration-300 ease-in-out ${
              isDrawerOpen ? 'translate-x-0' : '-translate-x-full'
            } z-20 md:translate-x-0 md:border-r md:h-[calc(100vh-89px)]`}
          >
            <div className="flex flex-col gap-2 p-2 h-full">
              <div className="flex items-center justify-between mb-4">
                <GoogleLogin 
                  backendUrl={selectedUrl} 
                  onAuthStateChanged={handleAuthStateChanged}
                />
              </div>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Notes List</h2>
                <button
                  onClick={async () => {
                    try {
                      const createdNote = await createNote(selectedUrl, 'New note');
                      setNotes(prevNotes => [createdNote, ...prevNotes]);
                      setSelectedNote(createdNote);
                      setEditedContent(createdNote.payload);
                      // Close drawer on mobile when creating a note
                      setIsDrawerOpen(false);
                    } catch (error) {
                      console.error('Error creating note:', error);
                      alert(`Error creating note: ${error instanceof Error ? error.message : String(error)}`);
                    }
                  }}
                  className={`rounded-full border border-solid transition-colors flex items-center justify-center font-medium text-sm h-8 px-3 ${
                    isAuthenticated 
                      ? 'border-black/[.08] dark:border-white/[.145] hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a] hover:border-transparent cursor-pointer' 
                      : 'border-black/[.04] dark:border-white/[.072] text-black/40 dark:text-white/40 cursor-not-allowed'
                  }`}
                  disabled={!isAuthenticated}
                  title={isAuthenticated ? 'Create a new note' : 'Please sign in to create notes'}
                >
                  New Note
                </button>
              </div>
              {!isAuthenticated ? (
                <p className="text-gray-500 dark:text-gray-400 py-4">
                  Please login first to see your notes.
                </p>
              ) : notes.length > 0 ? (
                <div className="flex flex-col gap-2 h-[calc(100vh-180px)] overflow-y-auto pr-4">
                  {[...notes]
                    .sort((a, b) => {
                      const dateA = new Date(a.updatedAt || 0).getTime();
                      const dateB = new Date(b.updatedAt || 0).getTime();
                      return dateB - dateA;
                    })
                    .map((note) => (
                      <div 
                        key={note._id}
                        onClick={() => {
                          setSelectedNote(note);
                          setEditedContent(note.payload);
                          // Close drawer on mobile when selecting a note
                          setIsDrawerOpen(false);
                        }}
                        className={`w-[256px] p-4 rounded-lg border border-solid select-none
                          ${note._id === selectedNote?._id 
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900' 
                            : 'border-black/[.08] dark:border-white/[.145] bg-white dark:bg-black hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a]'
                          }`}
                      >
                        <div className="flex flex-col gap-1">
                          <div className="truncate" title={note.payload}>
                            {note.payload}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {note.updatedAt ? new Date(note.updatedAt).toLocaleString() : 'Not updated'}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-gray-500 dark:text-gray-400 py-4">
                  Click the &quot;New Note&quot; button to create your first note.
                </p>
              )}
            </div>
          </div>

          {/* Backdrop for mobile */}
          {isDrawerOpen && (
            <div 
              className="fixed inset-0 bg-black/20 dark:bg-white/10 z-10 md:hidden"
              onClick={() => setIsDrawerOpen(false)}
            />
          )}

          {/* Note Editor */}
          <div className="flex-1 md:ml-4">
            <div className="h-[calc(100vh-89px)] bg-white dark:bg-black border border-solid border-black/[.08] dark:border-white/[.145] rounded-lg flex flex-col">
              {selectedNote ? (
                <>
                  {/* Editor Top Bar */}
                  <div className="flex items-center justify-between p-4 border-b border-black/[.08] dark:border-white/[.145]">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Last updated: {selectedNote.updatedAt ? new Date(selectedNote.updatedAt).toLocaleString() : 'Not updated'}
                    </div>
                    <button
                      onClick={async () => {
                        if (window.confirm('Are you sure you want to delete this note?')) {
                          try {
                            await deleteNote(selectedUrl, selectedNote._id);
                            setNotes(prevNotes => prevNotes.filter(note => note._id !== selectedNote._id));
                            setSelectedNote(null);
                            setEditedContent('');
                          } catch (error) {
                            console.error('Error deleting note:', error);
                            alert(`Error deleting note: ${error instanceof Error ? error.message : String(error)}`);
                          }
                        }
                      }}
                      className="rounded-full border border-solid border-red-500 text-red-500 transition-colors flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-900/20 font-medium text-sm h-8 px-3"
                    >
                      Delete Note
                    </button>
                  </div>
                  <div className="relative flex-1">
                    <textarea
                      className="w-full h-full bg-transparent resize-none focus:outline-none p-8"
                      value={editedContent}
                      maxLength={MAX_NOTE_LENGTH}
                      onChange={(e) => {
                        const newValue = e.target.value;
                        if (newValue.length > MAX_NOTE_LENGTH) {
                          alert(`Note cannot be longer than ${MAX_NOTE_LENGTH} characters. Current length: ${newValue.length}`);
                          setEditedContent(newValue.slice(0, MAX_NOTE_LENGTH));
                        } else {
                          setEditedContent(newValue);
                        }
                        setIsTyping(true);
                      }}
                      onBlur={handleUpdateNote}
                    />
                    <div className="absolute bottom-4 left-4 text-sm text-gray-500 dark:text-gray-400">
                      {editedContent.length}/{MAX_NOTE_LENGTH}
                    </div>
                    {updateStatus && (
                      <div className="absolute bottom-4 right-4 text-sm text-gray-500 dark:text-gray-400">
                        {updateStatus}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="h-full flex items-center justify-center">
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    Select a note from the list to edit
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}