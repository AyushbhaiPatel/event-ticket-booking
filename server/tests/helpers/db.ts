import mongoose from 'mongoose';

/**
 * Registers hooks that give each integration test file its own database and a
 * clean set of collections before every test.
 */
export function useTestDatabase(): void {
  beforeAll(async () => {
    const dbName = `etb-test-${process.env.JEST_WORKER_ID ?? '0'}-${Date.now()}`;
    await mongoose.connect(process.env.MONGODB_URI as string, { dbName });
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  });

  afterEach(async () => {
    const collections = await mongoose.connection.db!.collections();
    await Promise.all(collections.map((collection) => collection.deleteMany({})));
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
}
