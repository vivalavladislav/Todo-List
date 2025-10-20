import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserParsedFromJWT } from '../types';

const ACCESS_TOKEN_EXPIRY = '15m';  // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d';  // 7 days

export const generateAccessToken = (payload: UserParsedFromJWT): string => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT secret not configured');
    }

    return jwt.sign(
        payload,
        process.env.JWT_SECRET,
        { expiresIn: ACCESS_TOKEN_EXPIRY }
    );
};

export const generateRefreshToken = (payload: UserParsedFromJWT): string => {
    if (!process.env.REFRESH_TOKEN_SECRET) {
        throw new Error('Refresh token secret not configured');
    }

    return jwt.sign(
        payload,
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: REFRESH_TOKEN_EXPIRY }
    );
};

export const generateTokens = (payload: UserParsedFromJWT): { accessToken: string; refreshToken: string } => {
    return {
        accessToken: generateAccessToken(payload),
        refreshToken: generateRefreshToken(payload)
    };
};

export const verifyRefreshToken = (token: string): UserParsedFromJWT => {
    if (!process.env.REFRESH_TOKEN_SECRET) {
        throw new Error('Refresh token secret not configured');
    }

    return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET) as UserParsedFromJWT;
};

export const verifyAccessToken = (req: Request, res: Response, next: NextFunction) => {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') 
        ? authHeader.substring(7) 
        : null;
    
    if (!token) {
        console.log("token is not present");
        return res.status(401).json({ 
            success: false, 
            message: 'Access token is required' 
        });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as UserParsedFromJWT;
        
        req.user = {
            _id: decoded._id,
            email: decoded.email,
            displayName: decoded.displayName
        };
        
        next();
    } catch (error) {
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid or expired token' 
        });
    }
};