import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

let memoryServerInstance: { stop: () => Promise<boolean> } | null = null;

/**
 * Connects Mongoose to MongoDB.
 * Uses process.env.MONGODB_URI when configured (MongoDB Atlas or local mongod).
 * When MONGODB_URI is not provided, automatically launches an embedded MongoDB
 * server (mongodb-memory-server) backed by a local WiredTiger data directory
 * so full Mongoose queries and persistence work out of the box.
 */
export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const configuredUri = process.env.MONGODB_URI?.trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log('[DB] Connected to MongoDB via MONGODB_URI');
    return;
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const dbPath = path.resolve(process.cwd(), '.data', 'mongodb');
  fs.mkdirSync(dbPath, { recursive: true });

  try {
    const server = await MongoMemoryServer.create({
      instance: {
        dbName: 'mynotes',
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
    memoryServerInstance = server;
    const uri = server.getUri('mynotes');
    await mongoose.connect(uri);
    console.log('[DB] Connected to embedded MongoDB (WiredTiger local storage)');
  } catch {
    // Fallback to pure ephemeral memory engine if lockfile or filesystem constraints occur
    const server = await MongoMemoryServer.create({
      instance: {
        dbName: 'mynotes',
      },
    });
    memoryServerInstance = server;
    const uri = server.getUri('mynotes');
    await mongoose.connect(uri);
    console.log('[DB] Connected to embedded MongoDB (in-memory instance)');
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
