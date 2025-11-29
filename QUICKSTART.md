# Quick Start Guide

## Step 1: Install Dependencies

Open 4 terminal windows and run these commands:

```bash
# Terminal 1 - User Service
cd ecommerce-microservices/user-service
npm install

# Terminal 2 - Product Service  
cd ecommerce-microservices/product-service
npm install

# Terminal 3 - Order Service
cd ecommerce-microservices/order-service
npm install

# Terminal 4 - API Gateway
cd ecommerce-microservices/api-gateway
npm install
```

## Step 2: Start MongoDB

Make sure MongoDB is running on `localhost:27017`

## Step 3: Start All Services

In the same 4 terminals:

```bash
# Terminal 1
cd ecommerce-microservices/user-service
npm start

# Terminal 2
cd ecommerce-microservices/product-service
npm start

# Terminal 3
cd ecommerce-microservices/order-service
npm start

# Terminal 4
cd ecommerce-microservices/api-gateway
npm start
```

## Step 4: Test the API

Open your browser or Postman and test:

1. **Create User:**
   ```
   POST http://localhost:3000/api/users
   Body:
   {
     "name": "Mubeen",
     "email": "mubeen@example.com",
     "address": "Karachi"
   }
   ```

2. **Create Product:**
   ```
   POST http://localhost:3000/api/products
   Body:
   {
     "name": "Laptop",
     "description": "High performance",
     "price": 999.99,
     "stock": 10
   }
   ```

3. **Place Order:**
   ```
   POST http://localhost:3000/api/orders
   Body:
   {
     "userId": "PASTE_USER_ID_HERE",
     "productId": "PASTE_PRODUCT_ID_HERE",
     "quantity": 2
   }
   ```

## Expected Outputs

- User Service: `User Service running on port 5001`
- Product Service: `Product Service running on port 5003`
- Order Service: `Order Service running on port 5002`
- API Gateway: `API Gateway running on port 3000`

Enjoy learning gRPC! 🚀

