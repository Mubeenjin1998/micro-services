import mongoose from 'mongoose';

export async function connectToDB(uri) {
  try {
    await mongoose.connect(uri);
    console.log('Product Service: Connected to MongoDB');
  } catch (error) {
    console.error('Product Service: MongoDB connection error', error);
    throw error;
  }
}

