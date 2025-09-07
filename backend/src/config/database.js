const { MongoClient } = require('mongodb');

class Database {
    constructor() {
        this.client = null;
        this.db = null;
        this.notesCollection = null;
        this.usersCollection = null;
    }

    async init() {
        if (!process.env.AZURE_COSMOS_CONNECTIONSTRING) {
            throw new Error('Missing required environment variable AZURE_COSMOS_CONNECTIONSTRING');
        }

        try {
            console.log('Initializing MongoDB client...');
            // Create MongoDB connection string from Cosmos credentials
            const connectionString = process.env.AZURE_COSMOS_CONNECTIONSTRING;

            // Initialize MongoDB client
            this.client = new MongoClient(connectionString, {
                useNewUrlParser: true,
                useUnifiedTopology: true
            });

            // Connect to MongoDB
            await this.client.connect();
            console.log('Connected to MongoDB successfully');

            // Get reference to database
            this.db = this.client.db(process.env.COSMOS_DATABASE_ID);

            // Get reference to collections
            this.notesCollection = this.db.collection(`Notes`);
            this.usersCollection = this.db.collection('Users');
            console.log('Database and collections initialized successfully');

            // Verify connection with a health check
            await this.healthCheck();
            // await this.createNote();
        } catch (error) {
            console.error('Error initializing database:', error);
            throw error;
        }
    }

    async findUserByAuthId(authPlatform, platformUserId) {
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
            });

            console.log(`user found `, user !== undefined);

            return {
                success: !!user,
                user: user
            };
        } catch (error) {
            console.error('Error finding user:', error);
            throw error;
        }
    }

    async findOrCreateUserByAuthId(authPlatform, platformUserId, userData = {}) {
        try {
            // First try to find the user
            const existingUser = await this.findUserByAuthId(authPlatform, platformUserId);
            
            if (existingUser.success) {
                console.log('Found existing user:', existingUser.user._id);
                return existingUser;
            }

            // If user doesn't exist, create a new one
            console.log(`Creating new user for ${authPlatform} ID: ${platformUserId}`);
            return await this.createUser(authPlatform, platformUserId, userData);
        } catch (error) {
            console.error('Error in findOrCreateUserByAuthId:', error);
            throw error;
        }
    }

    async createUser(authPlatform, platformUserId, userData = {}) {
        try {
            if (!this.usersCollection) {
                throw new Error('Users collection not initialized');
            }

            const newUser = {
                email: userData.email,
                displayName: userData.displayName,
                authProviders: [{
                    authPlatform,
                    platformUserId,
                    createdAt: new Date()
                }],
                createdAt: new Date(),
                updatedAt: new Date(),
                ...userData
            };

            const result = await this.usersCollection.insertOne(newUser);
            console.log('User created successfully:', result.insertedId);

            return {
                success: true,
                user: { ...newUser, _id: result.insertedId }
            };
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    async getAllNotes() {
        try {
            if (!this.notesCollection) {
                throw new Error('Notes collection not initialized');
            }

            const notes = await this.notesCollection.find({}).toArray();
            console.log(`Retrieved ${notes.length} notes`);
            return {
                success: true,
                notes: notes
            };
        } catch (error) {
            console.error('Error retrieving notes:', error);
            throw error;
        }
    }

    async createNote(noteData = { id: "-1", payload: "First note" }) {
        try {
            if (!this.notesCollection) {
                throw new Error('Notes collection not initialized');
            }

            // Add timestamp to the note
            const noteWithTimestamp = {
                ...noteData,
                createdAt: new Date(),
                updatedAt: new Date()
            };

            const result = await this.notesCollection.insertOne(noteWithTimestamp);
            console.log('Note created successfully:', result.insertedId);
            
            return {
                success: true,
                id: result.insertedId,
                note: noteWithTimestamp
            };
        } catch (error) {
            console.error('Error creating note:', error);
            throw error;
        }
    }

    async updateNote(noteId, payload) {
        try {
            if (!this.notesCollection) {
                throw new Error('Notes collection not initialized');
            }

            const { ObjectId } = require('mongodb');
            const now = new Date();
            
            const result = await this.notesCollection.findOneAndUpdate(
                { _id: new ObjectId(noteId) },
                { 
                    $set: { 
                        payload: payload,
                        updatedAt: now
                    } 
                },
                { returnDocument: 'after' }
            );

            if (!result.value) {
                throw new Error('Note not found');
            }

            return { 
                success: true, 
                note: result.value 
            };
        } catch (error) {
            console.error('Error updating note:', error);
            throw error;
        }
    }

    async deleteNote(noteId) {
        try {
            if (!this.notesCollection) {
                throw new Error('Notes collection not initialized');
            }

            const { ObjectId } = require('mongodb');
            const result = await this.notesCollection.findOneAndDelete(
                { _id: new ObjectId(noteId) }
            );

            if (!result.value) {
                throw new Error('Note not found');
            }

            return { 
                success: true, 
                message: 'Note deleted successfully',
                note: result.value 
            };
        } catch (error) {
            console.error('Error deleting note:', error);
            throw error;
        }
    }

    async healthCheck() {
        try {
            if (!this.client) {
                return { status: 'error', message: 'Database client not initialized' };
            }

            // Test the connection by listing databases
            const dbs = await this.client.db().admin().listDatabases();
            console.log('Available databases:', dbs.databases.map(db => db.name));

            // Test the current database by listing collections
            if (this.db) {
                const collections = await this.db.listCollections().toArray();
                console.log('Collections in current database:', collections.map(col => col.name));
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
                message: error.message,
                code: error.code
            };
        }
    }

    // Helper method to close the connection
    async close() {
        if (this.client) {
            await this.client.close();
            console.log('Database connection closed');
        }
    }
}

// Create and export a single instance
const db = new Database();
module.exports = db;
