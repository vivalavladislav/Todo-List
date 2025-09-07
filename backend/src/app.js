const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const passport = require('passport');
const session = require('express-session');

// Configure dotenv with explicit path to .env file
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const db = require('./config/database');
require('./config/auth'); // Import passport configuration
const { isAuthenticated } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS middleware needs to be first
app.use(cors({  
  origin: process.env.FRONTEND_URL || '*', // Replace with your frontend URL in production
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Set up session middleware
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport and restore authentication state from session
app.use(passport.initialize());
app.use(passport.session());

// Initialize database connection
db.init().catch(console.error);

// Google OAuth routes
app.get('/api/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

app.get('/api/auth/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    const timestamp = new Date().toISOString();
    const user = req.user;
    
    console.log(`[${timestamp}] Successful Google authentication:`);
    console.log(`  - User ID: ${user.googleId}`);
    console.log(`  - Email: ${user.email}`);
    console.log(`  - Name: ${user.name}`);
    console.log('  - Authentication method: Google OAuth');
    console.log('  - Frontend URL ', process.env.FRONTEND_URL);
    res.redirect(process.env.FRONTEND_URL);
  }
);

app.get('/api/auth/user', (req, res) => {
  if (req.user) {
    res.json(req.user);
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ error: 'Error logging out' });
    }
    res.json({ message: 'Successfully logged out' });
  });
});

// Request logger middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// Response time logger middleware
app.use((req, res, next) => {
  const start = Date.now();
  
  // Once the response is finished, calculate and log the time
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${req.method}] ${req.url} - Response time: ${duration}ms`);
  });
  
  next();
});

// Root path route
app.get('/api', (req, res) => {
  res.json({
    message: 'Welcome to the Todo API',
    version: '1.0.0',
    endpoints: {
      documentation: {
        path: '/api',
        method: 'GET',
        description: 'API documentation and available endpoints'
      },
      health: {
        path: '/api/health',
        method: 'GET',
        description: 'Health check endpoint to verify API status'
      },
      getNotes: {
        path: '/api/notes',
        method: 'GET',
        description: 'Retrieve all notes'
      },
      createNote: {
        path: '/api/notes',
        method: 'POST',
        description: 'Create a new note',
        body: {
          payload: 'string (required) - The content of the note'
        }
      },
      updateNote: {
        path: '/api/notes/:id',
        method: 'PUT',
        description: 'Update an existing note',
        params: {
          id: 'string (required) - The ID of the note to update'
        },
        body: {
          payload: 'string (required) - The new content of the note'
        }
      },
      deleteNote: {
        path: '/api/notes/:id',
        method: 'DELETE',
        description: 'Delete an existing note',
        params: {
          id: 'string (required) - The ID of the note to delete'
        }
      }
    }
  });
});


// Route to get all notes
app.get('/api/notes', async (req, res) => {
    try {
        const result = await db.getAllNotes();
        res.json(result);
    } catch (error) {
        console.error('Error getting notes:', error);
        res.status(500).json({ error: error.message });
    }
});

// Route to create a new note
app.post('/api/notes', async (req, res) => {
    try {
        if (!req.body.payload) {
            return res.status(400).json({ error: 'Payload is required' });
        }

        const noteData = {
          payload: req.body.payload
        };

        const result = await db.createNote(noteData);
        res.status(201).json(result);
    } catch (error) {
        console.error('Error creating note:', error);
        res.status(500).json({ error: error.message });
    }
});


// Route to delete a note
app.delete('/api/notes/:id', async (req, res) => {
    try {
        const result = await db.deleteNote(req.params.id);
        res.json(result);
    } catch (error) {
        console.error('Error deleting note:', error);
        if (error.message === 'Note not found') {
            res.status(404).json({ error: 'Note not found' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

// Route to update a note
app.put('/api/notes/:id', async (req, res) => {
    try {
        if (!req.body.payload) {
            return res.status(400).json({ error: 'Payload is required' });
        }

        const result = await db.updateNote(req.params.id, req.body.payload);
        res.json(result);
    } catch (error) {
        console.error('Error updating note:', error);
        if (error.message === 'Note not found') {
            res.status(404).json({ error: 'Note not found' });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

// Basic health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running.' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
