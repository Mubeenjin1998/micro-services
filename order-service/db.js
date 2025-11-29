import mongoose from 'mongoose';

export async function connectToDB(uri) {
  try {
    await mongoose.connect(uri);
    console.log('Order Service: Connected to MongoDB');
  } catch (error) {
    console.error('Order Service: MongoDB connection error', error);
    throw error;
  }
}

