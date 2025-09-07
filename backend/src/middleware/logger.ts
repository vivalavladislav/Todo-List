import { Request, Response, NextFunction } from 'express';

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
    const timestamp = new Date().toISOString();
    const { method, url, ip } = req;
    
    console.log(`[${timestamp}] ${method} ${url} - IP: ${ip}`);
    
    // Calculate request processing time
    const start = process.hrtime();
    
    res.on('finish', () => {
        const durationInMs = getDurationInMilliseconds(start);
        console.log(`[${timestamp}] ${method} ${url} - Status: ${res.statusCode} - Duration: ${durationInMs.toLocaleString()}ms`);
    });
    
    next();
};

const getDurationInMilliseconds = (start: [number, number]) => {
    const NS_PER_SEC = 1e9;
    const NS_TO_MS = 1e6;
    const diff = process.hrtime(start);
    
    return (diff[0] * NS_PER_SEC + diff[1]) / NS_TO_MS;
};
