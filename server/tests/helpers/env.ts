/**
 * Runs before every test file: gives the app a deterministic configuration
 * so tests never depend on a developer's local .env file.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGODB_URI = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/etb-test';
