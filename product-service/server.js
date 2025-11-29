import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import dotenv from 'dotenv';
import { connectToDB } from './db.js';
import Product from './models/Product.js';
import redisClient from './redis.js';
import { connectRabbitMQ, consumeOrderPlaced } from './rabbitmq.js';

dotenv.config();

const PROTO_PATH = "./product.proto";
const pkg = protoLoader.loadSync(PROTO_PATH);
const productProto = grpc.loadPackageDefinition(pkg);

// Get Single Product (with Redis caching)
async function GetProduct(call, callback) {
  try {
    const productId = call.request.id;
    
    // Try to get from cache first
    const cacheKey = `product:${productId}`;
    const cachedProduct = await redisClient.get(cacheKey);
    
    if (cachedProduct) {
      console.log(`Product ${productId} retrieved from cache`);
      return callback(null, JSON.parse(cachedProduct));
    }

    // Cache miss - get from database
    const product = await Product.findById(productId);
    
    if (!product) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "Product not found"
      });
    }

    const productResponse = {
      id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock
    };

    // Cache for 1 hour (3600 seconds)
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(productResponse));
    console.log(`Product ${productId} cached`);

    callback(null, productResponse);
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

// Get All Products
async function GetAllProducts(call, callback) {
  try {
    const products = await Product.find({});
    
    const productList = products.map(product => ({
      id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock
    }));

    callback(null, { products: productList });
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

// Create Product
async function CreateProduct(call, callback) {
  try {
    const { name, description, price, stock } = call.request;
    
    const product = new Product({ name, description, price, stock });
    await product.save();

    const productResponse = {
      id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock
    };

    // Cache the newly created product
    const cacheKey = `product:${productResponse.id}`;
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(productResponse));

    callback(null, productResponse);
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

// RabbitMQ Consumer: Update stock when order is placed
async function handleOrderPlaced(orderData) {
  try {
    const { productId, quantity } = orderData;
    
    // Update product stock
    const product = await Product.findById(productId);
    if (product) {
      product.stock -= quantity;
      await product.save();
      
      // Invalidate cache
      const cacheKey = `product:${productId}`;
      await redisClient.del(cacheKey);
      
      console.log(`Product Service: Updated stock for product ${productId}. New stock: ${product.stock}`);
    }
  } catch (error) {
    console.error('Product Service: Error updating stock', error);
  }
}

function main() {
  const server = new grpc.Server();
  
  server.addService(productProto.ProductService.service, {
    GetProduct,
    GetAllProducts,
    CreateProduct
  });

  server.bindAsync("0.0.0.0:5004", grpc.ServerCredentials.createInsecure(), async (err, port) => {
    if (err) {
      console.error('Failed to bind server:', err);
      process.exit(1);
    }
    console.log("Product Service running on port", port);
    try {
      await connectToDB(process.env.MONGO_URI || "mongodb://localhost:27017/ecommerce");
      await connectRabbitMQ();
      await consumeOrderPlaced(handleOrderPlaced);
      server.start();
    } catch (err) {
      console.error('Could not initialize services, exiting', err);
      process.exit(1);
    }
  });
}

main();

