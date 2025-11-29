import express from "express";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import { verifyToken, isAdmin } from "./middleware/auth.js";


const app = express();
app.use(express.json());

// Load Proto files
const USER_PROTO = "../user-service/user.proto";
const PRODUCT_PROTO = "../product-service/product.proto";
const ORDER_PROTO = "../order-service/order.proto";

// Create gRPC Clients
const userPkg = protoLoader.loadSync(USER_PROTO);
const userProto = grpc.loadPackageDefinition(userPkg);
const userClient = new userProto.UserService(
  "localhost:5001",
  grpc.credentials.createInsecure()
);

const productPkg = protoLoader.loadSync(PRODUCT_PROTO);
const productProto = grpc.loadPackageDefinition(productPkg);
const productClient = new productProto.ProductService(
  "localhost:5003",
  grpc.credentials.createInsecure()
);

const orderPkg = protoLoader.loadSync(ORDER_PROTO);
const orderProto = grpc.loadPackageDefinition(orderPkg);
const orderClient = new orderProto.OrderService(
  "localhost:5002",
  grpc.credentials.createInsecure()
);


// ========== USER ENDPOINTS ==========
app.post("/api/users", (req, res) => {
  const { name, email, password, address,role } = req.body;
  
  userClient.CreateUser({ name, email, password, address,role}, (err, response) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json(response);
  });
});

app.get("/api/users/:id", verifyToken, (req, res) => {
  if (req.user.id !== req.params.id && req.user.role !== 'admin') {
    return res.sendStatus(403);
  }
  userClient.GetUser({ id: req.params.id }, (err, response) => {
    if (err) return res.status(404).json({ error: err.message });
    res.json(response);
  });
});

app.get("/api/users", verifyToken, isAdmin, (req, res) => {
  userClient.GetAllUsers({}, (err, response) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json(response);
  });
});

app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  
  userClient.login({email,password}, (err, response) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json(response);
  });
});

// ========== PRODUCT ENDPOINTS ==========
app.post("/api/products", verifyToken, isAdmin, (req, res) => {
  const { name, description, price, stock } = req.body;
  
  productClient.CreateProduct({ name, description, price, stock }, (err, response) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json(response);
  });
});

app.get("/api/products/:id", (req, res) => {
  productClient.GetProduct({ id: req.params.id }, (err, response) => {
    if (err) return res.status(404).json({ error: err.message });
    res.json(response);
  });
});

app.get("/api/products", (req, res) => {
  productClient.GetAllProducts({}, (err, response) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json(response);
  });
});

// ========== ORDER ENDPOINTS ==========
app.post("/api/orders", verifyToken, (req, res) => {
  const { productId, quantity } = req.body;
  const userId = req.user.id;
  
  orderClient.PlaceOrder({ userId, productId, quantity }, (err, response) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json(response);
  });
});

app.get("/api/orders/:id", verifyToken, (req, res) => {
  orderClient.GetOrder({ orderId: req.params.id }, (err, response) => {
    if (err) return res.status(404).json({ error: err.message });
    // In a real app, you'd check if req.user.id matches the order's userId or if user is admin
    res.json(response);
  });
});

app.get("/api/users/:userId/orders", verifyToken, (req, res) => {
  if (req.user.id !== req.params.userId && req.user.role !== 'admin') {
    return res.sendStatus(403);
  }
  orderClient.GetUserOrders({ userId: req.params.userId }, (err, response) => {
    if (err) return res.status(400).json({ error: err.message });
    res.json(response);
  });
});

app.get("/", (req, res) => {
  res.json({
    message: "E-Commerce API Gateway is running",
    endpoints: {
      users: "/api/users",
      products: "/api/products",
      orders: "/api/orders"
    }
  });
});

app.listen(3000, () => {
  console.log("API Gateway running on port 3000");
});

