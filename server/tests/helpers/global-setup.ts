import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Starts a throwaway MongoDB for the whole test run. The in-memory server is
 * used for tests only; the running application always talks to a real MongoDB.
 */
export default async function globalSetup(): Promise<void> {
  const mongo = await MongoMemoryServer.create();
  (globalThis as { __MONGO__?: MongoMemoryServer }).__MONGO__ = mongo;
  process.env.MONGODB_URI = mongo.getUri('etb-test');
}
