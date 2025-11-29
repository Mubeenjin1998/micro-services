import mongoose from 'mongoose';

export async function connectToDB(uri) {
  try {
    await mongoose.connect(uri);
    console.log('User Service: Connected to MongoDB');
  } catch (error) {
    console.error('User Service: MongoDB connection error', error);
    throw error;
  }
}

