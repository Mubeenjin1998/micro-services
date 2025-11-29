import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import { userClient, productClient } from "./client.js";
import dotenv from 'dotenv';
import { connectToDB } from './db.js';
import Order from './models/Order.js';
import { connectRabbitMQ, publishOrderPlaced } from './rabbitmq.js';

dotenv.config();

const PROTO_PATH = "./order.proto";
const pkg = protoLoader.loadSync(PROTO_PATH);
const orderProto = grpc.loadPackageDefinition(pkg);

// Place Order (with inter-service communication)
function PlaceOrder(call, callback) {
  const { userId, productId, quantity } = call.request;

  // Step 1: Verify User exists
  userClient.GetUser({ id: userId }, (userErr, user) => {
    if (userErr) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: `User not found: ${userErr.message}`
      });
    }

    // Step 2: Get Product details
    productClient.GetProduct({ id: productId }, (productErr, product) => {
      if (productErr) {
        return callback({
          code: grpc.status.NOT_FOUND,
          message: `Product not found: ${productErr.message}`
        });
      }

      // Step 3: Check stock availability
      if (product.stock < quantity) {
        return callback({
          code: grpc.status.FAILED_PRECONDITION,
          message: `Insufficient stock. Available: ${product.stock}, Requested: ${quantity}`
        });
      }

      // Step 4: Create Order
      const total = product.price * quantity;
      const order = new Order({
        userId,
        productId,
        productName: product.name,
        price: product.price,
        quantity,
        total,
        status: 'Confirmed'
      });

      order.save()
        .then(async (savedOrder) => {
          const orderResponse = {
            id: savedOrder._id.toString(),
            userId: savedOrder.userId,
            productId: savedOrder.productId,
            productName: savedOrder.productName,
            price: savedOrder.price,
            quantity: savedOrder.quantity,
            total: savedOrder.total,
            status: savedOrder.status,
            message: `Order placed successfully for ${user.name}`
          };

          // Publish order placed event to RabbitMQ (async, fire-and-forget)
          try {
            await publishOrderPlaced({
              orderId: savedOrder._id.toString(),
              userId: savedOrder.userId,
              productId: savedOrder.productId,
              productName: savedOrder.productName,
              quantity: savedOrder.quantity,
              total: savedOrder.total,
              userEmail: user.email,
              userName: user.name
            });
          } catch (error) {
            console.error('Order Service: Failed to publish event', error);
            // Don't fail the order if event publishing fails
          }

          callback(null, orderResponse);
        })
        .catch(error => {
          callback({
            code: grpc.status.INTERNAL,
            message: `Failed to create order: ${error.message}`
          });
        });
    });
  });
}

// Get Single Order
async function GetOrder(call, callback) {
  try {
    const order = await Order.findById(call.request.orderId);
    
    if (!order) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "Order not found"
      });
    }

    callback(null, {
      id: order._id.toString(),
      userId: order.userId,
      productId: order.productId,
      productName: order.productName,
      price: order.price,
      quantity: order.quantity,
      total: order.total,
      status: order.status,
      message: "Order retrieved successfully"
    });
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

// Get All Orders for a User
async function GetUserOrders(call, callback) {
  try {
    const orders = await Order.find({ userId: call.request.userId });
    
    const orderList = orders.map(order => ({
      id: order._id.toString(),
      userId: order.userId,
      productId: order.productId,
      productName: order.productName,
      price: order.price,
      quantity: order.quantity,
      total: order.total,
      status: order.status,
      message: "Order retrieved successfully"
    }));

    callback(null, { orders: orderList });
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      message: error.message
    });
  }
}

function main() {
  const server = new grpc.Server();
  
  server.addService(orderProto.OrderService.service, {
    PlaceOrder,
    GetOrder,
    GetUserOrders
  });

  server.bindAsync("0.0.0.0:5002", grpc.ServerCredentials.createInsecure(), async (err, port) => {
    if (err) {
      console.error('Failed to bind server:', err);
      process.exit(1);
    }
    console.log("Order Service running on port", port);
    try {
      await connectToDB(process.env.MONGO_URI || "mongodb://localhost:27017/ecommerce");
      await connectRabbitMQ();
      server.start();
    } catch (err) {
      console.error('Could not initialize services, exiting', err);
      process.exit(1);
    }
  });
}

main();

