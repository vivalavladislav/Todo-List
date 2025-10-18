import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import path from 'path';
import passport from 'passport';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { Note, User, DatabaseResponse, UserParsedFromJWT } from './types';
import { Database, getDatabaseInstance } from './config/database';
import { verifyJWT } from './middleware/jwt';

interface JWTPayload {
    userId: string;
    email: string;
    displayName: string;
}

// Configure dotenv with explicit path to .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { validateEnv } from './config/env';

// Validate environment variables
validateEnv();

// Import configurations and middleware
import './config/auth'; // Import passport configuration
import { isAuthenticated } from './middleware/auth';
import { requestLogger } from './middleware/logger';

const app: Express = express();
const PORT: number = parseInt(process.env.PORT!, 10);

// CORS middleware needs to be first
app.use(cors({  
  origin: process.env.FRONTEND_URL!,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  exposedHeaders: ['Set-Cookie'],
  credentials: true // Important for cookies/sessions
}));

// Request logging middleware
app.use(requestLogger);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());

// Set up session middleware
app.use(session({
  secret: process.env.SESSION_SECRET!,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport and restore authentication state from session
app.use(passport.initialize());
app.use(passport.session());

// Initialize database
const database = getDatabaseInstance();

// Health check endpoint
app.get('/api/health', async (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth endpoints
app.get('/api/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

app.get('/api/auth/google/callback',
  passport.authenticate('google', { 
    failureRedirect: `${process.env.FRONTEND_URL}/login-failed`,
    session: true
  }),
  (req: Request, res: Response) => {
    const timestamp = new Date().toISOString();
    const user = req.user as Express.User & { token?: string };
    
    if (user && user.token) {
      // Set the JWT token in an HTTP-only cookie
      res.cookie('jwt', user.token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // Only send cookie over HTTPS in production
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        path: '/',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      console.log(`[${timestamp}] JWT token set in cookie for user: ${user.displayName}`);
    }

    res.redirect(process.env.FRONTEND_URL || '/');
  }
);

// app.get('/api/auth/user', (req: Request, res: Response) => {
//   if (req.user) {
//     res.json({ user: req.user });
//   } else {
//     res.status(401).json({ message: 'Not authenticated' });
//   }
// });

// app.post('/api/auth/logout', (req: Request, res: Response) => {
//   req.logout((err) => {
//     if (err) {
//       return res.status(500).json({ message: 'Error logging out' });
//     }
//     res.json({ message: 'Logged out successfully' });
//   });
// });

// Protected routes
app.get('/api/notes', verifyJWT, async (req: Request, res: Response) => {
  try {
    const user = req.user as UserParsedFromJWT;
    
    if (!user._id) {
      return res.status(401).json({
        success: false,
        message: 'User ID not found in token'
      });
    }

    const result = await database.getAllNotes(user._id);
    
    if (!result.success) {
      return res.status(400).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Error retrieving notes' 
    });
  }
});

app.post('/api/notes', verifyJWT, async (req: Request, res: Response) => {
  try {
    const user = req.user as UserParsedFromJWT;
    
    if (!user._id) {
      return res.status(401).json({
        success: false,
        message: 'User ID not found in token'
      });
    }

    const noteData = {
      ...req.body,
      userId: user._id
    };

    const result = await database.createNote(noteData);
    res.json(result);
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Error creating note' 
    });
  }
});

app.put('/api/notes/:id', verifyJWT, async (req: Request, res: Response) => {
  try {
    const user = req.user as UserParsedFromJWT;
    
    if (!user._id) {
      return res.status(401).json({
        success: false,
        message: 'User ID not found in token'
      });
    }

    const result = await database.updateNote(req.params.id, user._id, req.body.payload);
    
    if (!result.success) {
      return res.status(404).json({
        success: false,
        message: 'Note not found or you do not have permission to update it'
      });
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Error updating note' 
    });
  }
});

app.delete('/api/notes/:id', verifyJWT, async (req: Request, res: Response) => {
  try {
    const user = req.user as UserParsedFromJWT;
    
    if (!user._id) {
      return res.status(401).json({
        success: false,
        message: 'User ID not found in token'
      });
    }

    const result = await database.deleteNote(req.params.id, user._id);
    
    if (!result.success) {
      return res.status(404).json({
        success: false,
        message: 'Note not found or you do not have permission to delete it'
      });
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Error deleting note' 
    });
  }
});

// Start server
const startServer = async () => {
  try {
    console.log('\n🚀 Starting server initialization...');
    
    // Database initialization
    console.log('📦 Initializing database connection...');
    await database.init();
    console.log('✅ Database connection established');
    
    // Start the server
    app.listen(PORT, () => {
      console.log(`
Server is running! 🎉
🔗 Local:            http://localhost:${PORT}
🌐 Environment:      ${process.env.NODE_ENV}
🔒 Cookie Security:  ${process.env.NODE_ENV === 'production' ? 'Strict (secure)' : 'Development mode'}
🎯 Frontend URL:     ${process.env.FRONTEND_URL}
      `);
    });
  } catch (error) {
    console.error('\n❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Ensure we handle any unhandled rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

startServer();
