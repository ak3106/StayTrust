import mongoose from 'mongoose';

export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error('MONGODB_URI is not set');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);

  // The lifecycle and double-blind rules rely on transactions, so fail fast on a standalone mongod.
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') {
    throw new Error('MongoDB must be a replica set (use Atlas or docker-compose.yml)');
  }

  // Unique indexes are security invariants: build them before serving any request.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}
