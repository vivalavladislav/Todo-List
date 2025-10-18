import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserParsedFromJWT } from '../types';

export const verifyJWT = (req: Request, res: Response, next: NextFunction) => {
    console.log("vlad cookie present, ", req.cookies?.vlad);
    const token = req.cookies?.jwt;
    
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