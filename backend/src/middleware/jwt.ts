import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserParsedFromJWT } from '../types';

export const verifyJWT = (req: Request, res: Response, next: NextFunction) => {
    const JWT_SECRET = process.env.JWT_SECRET;

    if (!JWT_SECRET) {
        console.error('JWT_SECRET is not defined in environment variables');
        return res.status(500).json({
            success: false,
            message: 'Server configuration error'
        });
    }
    // console.log('Cookies received:', req.cookies);
    // console.log('Headers:', req.headers);
    
    const token = req.cookies?.jwt;
    
    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'Access token is required' 
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as UserParsedFromJWT;
        
        // Set user properties that match the Express.User interface
        req.user = {
            _id: decoded._id,
            email: decoded.email,
            displayName: decoded.displayName
        };
        
        // Store the full JWT payload in a custom property if needed
        (req as any).jwtPayload = decoded;
        
        next();
    } catch (error) {
        return res.status(401).json({ 
            success: false, 
            message: 'Invalid or expired token' 
        });
    }
};