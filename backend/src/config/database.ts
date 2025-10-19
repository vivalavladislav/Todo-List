import { MongoClient, Collection, ObjectId, Document } from 'mongodb';
import { Note, User, DatabaseResponse, UserAuthResponse, NoteOperationResponse } from '../types';

export class Database {
    private client: MongoClient | null = null;
    private db: any = null;
    private notesCollection: Collection | null = null;
    private usersCollection: Collection | null = null;

    async init(): Promise<void> {
        if (!process.env.AZURE_COSMOS_CONNECTIONSTRING) {
            throw new Error('Missing required environment variable AZURE_COSMOS_CONNECTIONSTRING');
        }

        try {
            console.log('Initializing MongoDB client...');
            const connectionString = process.env.AZURE_COSMOS_CONNECTIONSTRING;

            this.client = new MongoClient(connectionString);

            await this.client.connect();
            console.log('Connected to MongoDB successfully');

            this.db = this.client.db(process.env.COSMOS_DATABASE_ID);
            this.notesCollection = this.db.collection('Notes');
            this.usersCollection = this.db.collection('Users');
            console.log('Database and collections initialized successfully, usersCollection !== undefined:', this.usersCollection !== undefined);

            await this.healthCheck();
        } catch (error) {
            console.error('Error initializing database:', error);
            throw error;
        }
    }

    async findUserByAuthId(authPlatform: string, platformUserId: string): Promise<UserAuthResponse> {
        try {
            if (!this.usersCollection) {
                throw new Error('Users collection not initialized');
            }

            const user = await this.usersCollection.findOne({
                "authProviders": {
                    $elemMatch: {
                        authPlatform: authPlatform,
                        platformUserId: platformUserId
                    }
                }
            }) as User | null;

            return {
                success: !!user,
                user: user || undefined
            };
        } catch (error) {
            console.error('Error finding user:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Error finding user'
            };
        }
    }

    async findOrCreateUserByAuthId(
        authPlatform: string, 
        platformUserId: string, 
        userData: Partial<User> = {}
    ): Promise<UserAuthResponse> {
        try {
            const existingUser = await this.findUserByAuthId(authPlatform, platformUserId);
            
            if (existingUser.success && existingUser.user) {
                console.log('Found existing user:', existingUser.user._id);
                return existingUser;
            }

            console.log(`Creating new user for ${authPlatform} ID: ${platformUserId}`);
            return await this.createUser(authPlatform, platformUserId, userData);
        } catch (error) {
            console.error('Error in findOrCreateUserByAuthId:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Error finding or creating user'
            };
        }
    }

    async createUser(
        authPlatform: string, 
        platformUserId: string, 
        userData: Partial<User> = {}
    ): Promise<UserAuthResponse> {
        try {
            if (!this.usersCollection) {
                throw new Error('Users collection not initialized');
            }

            const newUser = {
                email: userData.email || '',
                displayName: userData.displayName || '',
                picture: userData.picture,
                authProviders: [{
                    authPlatform,
                    platformUserId,
                    createdAt: new Date()
                }],
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await this.usersCollection.insertOne(newUser);
            console.log('User created successfully:', result.insertedId);

            // Create a welcome note for the new user
            const welcomeNote = {
                payload: `Hello, dear 👋 Welcome to the notes app which I created and git hub copilot coded. Please try to break the app and give me feedback at details-sinking-5g@icloud.com.\n Enjoy! 🌊 \n PS. At the moment the site works well on desktop and no so well on the mobile. Apologies.`,
                userId: result.insertedId.toString(),
                createdAt: new Date(),
                updatedAt: new Date()
            };

            await this.notesCollection?.insertOne(welcomeNote);
            console.log('Welcome note created for user:', result.insertedId);

            return {
                success: true,
                user: { ...newUser, _id: result.insertedId }
            };
        } catch (error) {
            console.error('Error creating user:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Error creating user'
            };
        }
    }

    async getAllNotes(userId: string): Promise<NoteOperationResponse> {
        try {
            if (!this.notesCollection) {
                return {
                    success: false,
                    message: 'Notes collection not initialized'
                };
            }

            const notes = await this.notesCollection.find({ userId }).toArray() as Note[];
            return {
                success: true,
                notes: notes
            };
        } catch (error) {
            console.error('Error retrieving notes:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Error retrieving notes'
            };
        }
    }

    async createNote(noteData: Partial<Note>): Promise<NoteOperationResponse> {
        try {
            if (!this.notesCollection) {
                return {
                    success: false,
                    message: 'Notes collection not initialized'
                };
            }

            if (!noteData.userId) {
                return {
                    success: false,
                    message: 'userId is required'
                };
            }

            const noteWithTimestamp = {
                payload: noteData.payload || '',
                userId: noteData.userId,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await this.notesCollection.insertOne(noteWithTimestamp);
            
            return {
                success: true,
                note: { ...noteWithTimestamp, _id: result.insertedId }
            };
        } catch (error) {
            console.error('Error creating note:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Error creating note'
            };
        }
    }

    async updateNote(noteId: string, userId: string, payload: string): Promise<NoteOperationResponse> {
        try {
            if (!this.notesCollection) {
                return {
                    success: false,
                    message: 'Notes collection not initialized'
                };
            }

            const now = new Date();
            const result = await this.notesCollection.findOneAndUpdate(
                { 
                    _id: new ObjectId(noteId),
                    userId: userId // Only update if the note belongs to the user
                },
                { 
                    $set: { 
                        payload: payload,
                        updatedAt: now
                    } 
                },
                { returnDocument: 'after' }
            );

            if (!result.value) {
                return {
                    success: false,
                    message: 'Note not found'
                };
            }

            return { 
                success: true, 
                note: result.value as Note
            };
        } catch (error) {
            console.error('Error updating note:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Error updating note'
            };
        }
    }

    async deleteNote(noteId: string, userId: string): Promise<NoteOperationResponse> {
        try {
            if (!this.notesCollection) {
                return {
                    success: false,
                    message: 'Notes collection not initialized'
                };
            }

            const result = await this.notesCollection.findOneAndDelete(
                { 
                    _id: new ObjectId(noteId),
                    userId: userId // Only delete if the note belongs to the user
                }
            );

            if (!result.value) {
                return {
                    success: false,
                    message: 'Note not found'
                };
            }

            return { 
                success: true, 
                message: 'Note deleted successfully',
                note: result.value as Note
            };
        } catch (error) {
            console.error('Error deleting note:', error);
            return {
                success: false,
                message: error instanceof Error ? error.message : 'Error deleting note'
            };
        }
    }

    async healthCheck(): Promise<any> {
        try {
            if (!this.client) {
                return { status: 'error', message: 'Database client not initialized' };
            }

            const dbs = await this.client.db().admin().listDatabases();
            if (this.db) {
                const collections = await this.db.listCollections().toArray();
                console.log('Collections in current database:', collections.map((col: Document) => col.name));
            }

            return {
                status: 'healthy',
                databases: dbs.databases.length,
                currentDatabase: this.db?.databaseName || 'not connected',
                notesCollection: this.notesCollection?.collectionName || 'not connected',
                usersCollection: this.usersCollection?.collectionName || 'not connected'
            };
        } catch (error) {
            console.error('Health check failed:', error);
            return {
                status: 'error',
                message: error instanceof Error ? error.message : 'Unknown error',
                code: (error as any).code
            };
        }
    }

    async close(): Promise<void> {
        if (this.client) {
            await this.client.close();
            console.log('Database connection closed');
        }
    }
}

// Singleton instance
let instance: Database | null = null;

export const getDatabaseInstance = (): Database => {
    if (!instance) {
        instance = new Database();
    }
    return instance;
};
