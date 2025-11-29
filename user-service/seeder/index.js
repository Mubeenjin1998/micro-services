import mongoose from "mongoose";
import bcrypt from 'bcryptjs';
import { Role, User } from "../models/User.js";

const seedDatabase = async () => {
  try {
    await mongoose.connect("mongodb://localhost:27017/ecommerce");
    console.log("MongoDB Connected for Seeding");

    // Clear old roles and users
    await Role.deleteMany();
    await User.deleteMany();
    console.log("Old roles and users removed");

    // Roles to insert
    const roles = [
      { name: "admin" },
      { name: "user" }
    ];

    const insertedRoles = await Role.insertMany(roles);
    console.log("Roles seeded successfully!");

    // Create a sample user
    const userRole = insertedRoles.find(role => role.name === 'user');
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash('password123', saltRounds);

    const sampleUser = new User({
      name: 'John Doe',
      email: 'john@example.com',
      password: hashedPassword,
      address: '123 Main St',
      roleId: userRole._id
    });

    await sampleUser.save();
    console.log("Sample user created: john@example.com / password123");

    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
};

seedDatabase();
