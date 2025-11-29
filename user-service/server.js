import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectToDB } from './db.js';
import  { User,Role } from './models/User.js';
import redisClient from './redis.js';
import jwt from 'jsonwebtoken'

dotenv.config();

const PROTO_PATH = "./user.proto";
const pkg = protoLoader.loadSync(PROTO_PATH);
const userProto = grpc.loadPackageDefinition(pkg);

// Get Single User (with Redis caching)
async function GetUser(call, callback) {
  try {
    const userId = call.request.id;

    // Try to get from cache first
    const cacheKey = `user:${userId}`;
    const cachedUser = await redisClient.get(cacheKey);

    if (cachedUser) {
      console.log(`User ${userId} retrieved from cache`);
      return callback(null, JSON.parse(cachedUser));
    }

    // Cache miss - get from database
    const user = await User.findById(userId);

    if (!user) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "User not found"
      });
    }

    const userResponse = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      address: user.address
    };

    // Cache for 1 hour (3600 seconds)
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(userResponse));
    console.log(`User ${userId} cached`);

    callback(null, userResponse);
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

// Create User
async function CreateUser(call, callback) {
  try {
    const { name, email, password, address, role } = call.request;

    // Hash password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    let roleId = null;
    if (role) {
      const findrole = await Role.findOne({name: role});
      if (findrole) {
        roleId = findrole._id;
      } else {
        // If role is specified but not found, use default "user" role
        const defaultRole = await Role.findOne({name: "user"});
        if (defaultRole) {
          roleId = defaultRole._id;
        }
      }
    } else {
      // If no role specified, use default "user" role
      const defaultRole = await Role.findOne({name: "user"});
      if (defaultRole) {
        roleId = defaultRole._id;
      }
    }

    const user = new User({ name, email, password: hashedPassword, address, roleId });
    await user.save();

    const userResponse = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      address: user.address
    };

    const cacheKey = `user:${userResponse.id}`;
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(userResponse));

    callback(null, userResponse);
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

// Get All Users
async function GetAllUsers(call, callback) {
  try {
    const users = await User.find({});

    const userList = users.map(user => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      address: user.address
    }));

    callback(null, { users: userList });
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

async function login (call,callback){
  try{
    const {email,password} = call.request;
    const user = await User.findOne({email}).populate('roleId');

    if(!user){
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "User not found"
      
      })
    }

    if (!user.password) {
      return callback({
        code: grpc.status.INTERNAL,
        message: "User password not set"
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if(!isMatch){
      return callback({
        code: grpc.status.UNAUTHENTICATED,
        message: "Invalid credentials"
      })
    }

    let token = jwt.sign({id:user._id,role:user.roleId.name},process.env.JWT_SECRET,{expiresIn:"1h"})
    let data ={
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      token:token,
      role:user.roleId.name
    }

    return callback(null,data)


  }catch(error){
    console.log(error)
  }
}

function main() {
  const server = new grpc.Server();

  server.addService(userProto.UserService.service, {
    GetUser,
    CreateUser,
    GetAllUsers,
    login
  });

  server.bindAsync("0.0.0.0:5001", grpc.ServerCredentials.createInsecure(), async (err, port) => {
    if (err) {
      console.error('Failed to bind server:', err);
      process.exit(1);
    }
    console.log("User Service running on port", port);
    try {
      await connectToDB(process.env.MONGO_URI || "mongodb://localhost:27017/ecommerce");
      server.start();
    } catch (err) {
      console.error('Could not connect to DB, exiting');
      process.exit(1);
    }
  });
}

main();
