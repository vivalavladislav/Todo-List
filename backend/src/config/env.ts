interface EnvVar {
    name: string;
    description: string;
    validate?: (value: string) => boolean | string;
}

const requiredEnvVars: EnvVar[] = [
    {
        name: 'AZURE_COSMOS_CONNECTIONSTRING',
        description: 'MongoDB connection string for Azure Cosmos DB'
    },
    {
        name: 'COSMOS_DATABASE_ID',
        description: 'Database name in Cosmos DB'
    },
    {
        name: 'COSMOS_CONTAINER_ID',
        description: 'Container name in Cosmos DB'
    },
    {
        name: 'PORT',
        description: 'Port number for the server',
        validate: (value) => {
            if (isNaN(Number(value))) {
                return 'must be a valid number';
            }
            return true;
        }
    },
    {
        name: 'GOOGLE_CLIENT_ID',
        description: 'Google OAuth client ID'
    },
    {
        name: 'GOOGLE_CLIENT_SECRET',
        description: 'Google OAuth client secret'
    },
    {
        name: 'SESSION_SECRET',
        description: 'Secret for express-session'
    },
    {
        name: 'FRONTEND_URL',
        description: 'URL of the frontend application',
        validate: (value) => {
            try {
                new URL(value);
                return true;
            } catch (error) {
                return 'must be a valid URL';
            }
        }
    },
    {
        name: 'JWT_SECRET',
        description: 'Secret for JWT token generation and verification',
        validate: (value) => {
            if (value.length < 32) {
                return 'should be at least 32 characters long for security';
            }
            return true;
        }
    },
    {
        name: 'REFRESH_TOKEN_SECRET',
        description: 'Secret for refresh token generation and verification',
        validate: (value) => {
            if (value.length < 32) {
                return 'should be at least 32 characters long for security';
            }
            return true;
        }
    }
];

export const validateEnv = (): void => {
    console.log('\n🔍 Validating environment variables...');
    const errors: string[] = [];

    // Check for missing variables
    const missingVars = requiredEnvVars.filter(({ name }) => !process.env[name]);
    
    if (missingVars.length > 0) {
        console.error('\n❌ Missing required environment variables:');
        missingVars.forEach(({ name, description }) => {
            errors.push(`${name}: ${description}`);
            console.error(`   - ${name}: ${description}`);
        });
    }

    // Validate variables with custom validation
    requiredEnvVars
        .filter(({ name, validate }) => validate && process.env[name])
        .forEach(({ name, validate }) => {
            const result = validate!(process.env[name]!);
            if (typeof result === 'string') {
                errors.push(`${name} ${result}`);
                console.error(`❌ ${name} ${result}`);
            }
        });

    if (errors.length > 0) {
        console.error('\n❌ Environment validation failed. Please fix the above issues.\n');
        process.exit(1);
    }

    console.log('✅ All required environment variables are properly configured\n');
};