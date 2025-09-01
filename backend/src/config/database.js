const { MongoClient } = require('mongodb');

class Database {
    constructor() {
        this.client = null;
        this.db = null;
        this.collection = null;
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

            // Get reference to collection
            this.collection = this.db.collection(process.env.COSMOS_CONTAINER_ID);
            console.log('Database and collection initialized successfully');

            // Verify connection with a health check
            await this.healthCheck();
        } catch (error) {
            console.error('Error initializing database:', error);
            throw error;
        }
    }

    getCollection() {
        return this.collection;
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
                currentCollection: this.collection?.collectionName || 'not connected'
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
