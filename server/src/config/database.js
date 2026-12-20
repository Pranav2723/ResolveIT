import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to start the ResolveIT API.');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  console.info('MongoDB connection established.');
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
