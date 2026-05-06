import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: "Ecommerce-backend-api",
    });
    console.log("Database connected succesfully..!");
  } catch (error) {
    console.error("Failed to connect database.", error);
    process.exit(1);
  }
};

export default connectDB;
