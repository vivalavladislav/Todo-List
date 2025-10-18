import { ObjectId } from 'mongodb';
import { Secret, JwtPayload } from 'jsonwebtoken';

export interface UserParsedFromJWT extends JwtPayload {
    _id: string;
    email: string;
    displayName: string;
}

export interface Note {
    _id?: ObjectId;
    userId: string;
    payload: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface AuthProvider {
    authPlatform: string;
    platformUserId: string;
    accessToken?: string;
    refreshToken?: string;
    createdAt: Date;
    tokenUpdatedAt?: Date;
}

export interface User {
    _id?: ObjectId;
    email: string;
    displayName: string;
    picture?: string;
    authProviders: AuthProvider[];
    createdAt: Date;
    updatedAt: Date;
}

export interface DatabaseResponse<T> {
    success: boolean;
    user?: T;
    notes?: T[];
    note?: T;
    message?: string;
}

export interface UserAuthResponse {
    success: boolean;
    user?: User;
    message?: string;
}

export interface NoteOperationResponse {
    success: boolean;
    note?: Note;
    notes?: Note[];
    message?: string;
}
