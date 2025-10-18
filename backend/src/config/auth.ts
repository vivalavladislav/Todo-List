import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Database, getDatabaseInstance } from './database';
import { User, CustomJwtPayload } from '../types';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
}

declare global {
    namespace Express {
        interface User {
            _id?: string;
            email: string;
            displayName: string;
            picture?: string;
            token?: string;
        }
    }
}

// Serialize user for the session
passport.serializeUser((user: Express.User, done) => {
    if (!user) {
        done(new Error('No user to serialize'), null);
        return;
    }
    done(null, user);
});

// Deserialize user from the session
passport.deserializeUser((user: Express.User, done) => {
    if (!user) {
        done(new Error('No user to deserialize'), null);
        return;
    }
    done(null, user);
});

const db = getDatabaseInstance();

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

        if (!result.user) {
            return done(new Error('User not found and could not be created'), undefined);
        }

        // Generate JWT token
        const payload: Omit<CustomJwtPayload, 'iat' | 'exp'> = {
            _id: result.user._id?.toString() || '',
            email: result.user.email,
            displayName: result.user.displayName
        };
        
        const token = jwt.sign(
            payload,
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        console.log("issued token ", token);
        // Convert MongoDB ObjectId to string and include token for Passport serialization
        const userForSession: Express.User = {
            _id: result.user._id?.toString(),
            email: result.user.email,
            displayName: result.user.displayName,
            picture: result.user.picture,
            token // Include token for use in the callback route
        };

        return done(null, userForSession);
    } catch (error) {
        console.error('Error in Google authentication:', error);
        return done(error as Error, undefined);
    }
}));
