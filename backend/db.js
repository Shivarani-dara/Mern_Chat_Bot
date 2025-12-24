import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async () => {
  try {
    await mongoose.connect(
      "mongodb://shiva:shiva123@localhost:27017/signupDB?authSource=admin"
    );
    console.log("MongoDB connected (Docker)");
  } catch (err) {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  }
};

export default connectDB;