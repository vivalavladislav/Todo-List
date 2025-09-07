import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Database } from './database';
import { User } from '../types';

declare global {
    namespace Express {
        interface User {
            _id?: string;
            email: string;
            displayName: string;
            picture?: string;
        }
    }
}

// Serialize user for the session
passport.serializeUser((user: Express.User, done) => {
    done(null, user);
});

// Deserialize user from the session
passport.deserializeUser((user: Express.User, done) => {
    done(null, user);
});

const db = new Database();

// Configure Google Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackURL: "/api/auth/google/callback",
    scope: ['profile', 'email'],
    proxy: true 
},
async (accessToken, refreshToken, profile, done) => {
    try {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] Processing Google authentication for user ${profile.id}`);

        const result = await db.findOrCreateUserByAuthId('google', profile.id, {
            email: profile.emails?.[0].value || '',
            displayName: profile.displayName,
            picture: profile.photos?.[0].value
        });

        return done(null, result.user);
    } catch (error) {
        console.error('Error in Google authentication:', error);
        return done(error as Error, undefined);
    }
}));
