const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('./database');

// Serialize user for the session
passport.serializeUser((user, done) => {
  done(null, user);
});

// Deserialize user from the session
passport.deserializeUser((user, done) => {
  done(null, user);
});

// Configure Google Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/api/auth/google/callback",
    scope: ['profile', 'email'],
    proxy: true 
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const timestamp = new Date().toISOString();
      console.log(`[${timestamp}] Processing Google authentication for user ${profile.id}`);

      const result = await db.findOrCreateUserByAuthId('google', profile.id, {
        email: profile.emails[0].value,
        displayName: profile.displayName
      });

      console.log(`[${timestamp}] User operation completed:`, result.user._id);
      return done(null, result.user);
    } catch (error) {
      console.error('Error in Google authentication:', error);
      return done(error, null);
    }
  }
));
