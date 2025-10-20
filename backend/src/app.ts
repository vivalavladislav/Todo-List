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
import { verifyAccessToken, generateTokens, verifyRefreshToken, generateAccessToken } from './middleware/jwt';

// Configure dotenv with explicit path to .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { validateEnv } from './config/env';

// Validate environment variables
validateEnv();

// Import configurations and middleware
import './config/auth'; // Import passport configuration
import { requestLogger } from './middleware/logger';

const app: Express = express();
const PORT: number = parseInt(process.env.PORT!, 10);

// CORS middleware needs to be first
app.use(cors({  
  origin: process.env.FRONTEND_URL!,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  exposedHeaders: ['Set-Cookie'],
  credentials: true, // Important for cookies/sessions
  preflightContinue: true
}));

// Request logging middleware
app.use(requestLogger);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());

// Middleware to ensure proper cookie settings
app.use((req: Request, res: Response, next: NextFunction) => {
  res.set('Access-Control-Allow-Credentials', 'true');
  res.set('Access-Control-Allow-Origin', process.env.FRONTEND_URL!);
  next();
});

// Set up session middleware
app.use(session({
  secret: process.env.SESSION_SECRET!,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: true,
    httpOnly: true,
    sameSite: 'none',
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
  passport.authenticate('google', { 
    scope: ['profile', 'email'],
    prompt: 'select_account' // This forces Google account picker
  })
);


app.get('/api/auth/google/callback',
  passport.authenticate('google', { 
    failureRedirect: `${process.env.FRONTEND_URL}/login-failed`,
    session: true
  }),
  (req: Request, res: Response) => {
    const timestamp = new Date().toISOString();
    const user = req.user as User;
    
    if (user && user._id) {
      // Generate access and refresh tokens
      const { accessToken, refreshToken } = generateTokens({
        _id: user._id.toString(),
        email: user.email,
        displayName: user.displayName
      });

      console.log(`[${timestamp}] Tokens generated for user: ${user.displayName}`);
      
      // Redirect to frontend with tokens in URL params
      const redirectUrl = `${process.env.FRONTEND_URL}?accessToken=${encodeURIComponent(accessToken)}&refreshToken=${encodeURIComponent(refreshToken)}`;
      res.redirect(redirectUrl);
    } else {
      res.redirect(`${process.env.FRONTEND_URL}/login-failed`);
    }
  }
);

// Get current user info
app.get('/api/auth/user', verifyAccessToken, (req: Request, res: Response) => {
  try {
    const user = req.user as UserParsedFromJWT;
    
    if (user) {
      res.json({ 
        success: true,
        user: {
          displayName: user.displayName,
          email: user.email
        }
      });
    } else {
      res.status(401).json({ 
        success: false,
        message: 'Not authenticated' 
      });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error instanceof Error ? error.message : 'Error retrieving user info' 
    });
  }
});

// Refresh token endpoint
app.post('/api/auth/refresh', async (req: Request, res: Response) => {
  try {
    const refreshToken = req.body.refreshToken;
    
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'No refresh token provided'
      });
    }

    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken);

    const accessToken = generateAccessToken({
      _id: payload._id,
      email: payload.email,
      displayName: payload.displayName
    });

    res.json({ 
      success: true,
      message: 'Access token refreshed',
      accessToken: accessToken,
      user: {
        displayName: payload.displayName,
        email: payload.email
      }
    });
  } catch (error) {
    console.error('Error refreshing token:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid refresh token'
    });
  }
});

// Sign out endpoint
app.post('/api/auth/logout', (req: Request, res: Response) => {
  try {
    // Clear session first
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          message: 'Error during logout' 
        });
      }

      // Clear all auth related cookies
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
        path: '/',
        expires: new Date(0) // Expire immediately
      };

      // Clear JWT
      res.cookie('jwt', '', cookieOptions);
      // Clear session cookie
      res.clearCookie('connect.sid', cookieOptions);

      res.json({ 
        success: true, 
        message: 'Logged out successfully' 
      });
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error during logout' 
    });
  }
});

// Protected routes
app.get('/api/notes', verifyAccessToken, async (req: Request, res: Response) => {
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

app.post('/api/notes', verifyAccessToken, async (req: Request, res: Response) => {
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

app.put('/api/notes/:id', verifyAccessToken, async (req: Request, res: Response) => {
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

app.delete('/api/notes/:id', verifyAccessToken, async (req: Request, res: Response) => {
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
