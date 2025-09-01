const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

// Configure dotenv with explicit path to .env file
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const db = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Initialize database connection
db.init().catch(console.error);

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

// Request logger middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || '*', // Replace with your frontend URL in production
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(bodyParser.json());

// Root path route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Todo API',
    endpoints: {
      root: '/',
      health: '/health',
      vladik: '/vladik',
      twoParams: '/two-param-route/:id/:text'
    }
  });
});

// Route to create a new note
app.post('/api/notes', async (req, res) => {
    try {
        if (!req.body.payload) {
            return res.status(400).json({ error: 'Payload is required' });
        }

        const noteData = {
            id: req.body.id || Date.now().toString(), // Use provided ID or generate timestamp-based ID
            payload: req.body.payload
        };

        const result = await db.createNote(noteData);
        res.status(201).json(result);
    } catch (error) {
        console.error('Error creating note:', error);
        res.status(500).json({ error: error.message });
    }
});


// Basic health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running.' });
});

// Basic health check route
app.get('/vladik', (req, res) => {
  res.json({ status: 'ok', message: 'Vladik, hello.' });
});

// Catch malformed two-param-route requests
app.get('/two-param-route', (req, res) => {
  res.status(400).json({ 
    error: 'Missing parameters',
    usage: '/two-param-route/:id/:text',
    example: '/two-param-route/42/hello'
  });
});

app.get('/two-param-route/:id', (req, res) => {
  res.status(400).json({ 
    error: 'Missing text parameter',
    usage: '/two-param-route/:id/:text',
    example: '/two-param-route/42/hello'
  });
});

// Route that takes integer and string parameters
app.get('/two-param-route/:id/:text', (req, res) => {
  const num = parseInt(req.params.id);
  const text = req.params.text;
  
  if (isNaN(num)) {
    return res.status(400).json({ 
      error: 'First parameter must be a valid number',
      receivedValue: req.params.id,
      usage: '/two-param-route/:id/:text',
      example: '/two-param-route/42/hello'
    });
  }
  
  if (!text || text.trim().length === 0) {
    return res.status(400).json({ 
      error: 'Second parameter must be a non-empty string',
      receivedValue: text,
      usage: '/two-param-route/:id/:text',
      example: '/two-param-route/42/hello'
    });
  }
  
  res.json({ 
    number: num,
    text: text,
    doubled: num * 2,
    isEven: num % 2 === 0,
    textLength: text.length,
    combined: `${text} ${num}`
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
