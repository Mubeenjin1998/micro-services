# E-Commerce gRPC Microservices

A small e-commerce project using gRPC microservices architecture for learning purposes.

## Services

1. **User Service** (Port 5001) - Manages users (with Redis caching)
2. **Order Service** (Port 5002) - Manages orders (publishes events to RabbitMQ)
3. **Product Service** (Port 5003) - Manages products (with Redis caching, consumes RabbitMQ events)
4. **Notification Service** - Sends email/SMS notifications (consumes RabbitMQ events)
5. **API Gateway** (Port 3000) - REST API that communicates with gRPC services

## Architecture

```
┌─────────────┐
│ API Gateway │ (REST API - Port 3000)
│  (Express)  │
└──────┬──────┘
       │
   ┌───┴───┬──────────────┐
   │       │              │
   ▼       ▼              ▼
┌──────┐ ┌─────────┐  ┌──────────┐
│ User │ │ Product │  │  Order   │
│ (gRPC│ │  (gRPC  │  │  (gRPC   │
│ :5001)│ │  :5003)│  │  :5002)  │
│       │ │         │  │          │
│ Redis │ │  Redis  │  │          │
│ Cache │ │  Cache  │  │          │
└──────┘ └────┬────┘  └────┬─────┘
              │            │
              │            │ (gRPC calls)
              │            │
              │      ┌─────▼─────┐
              │      │ RabbitMQ  │
              │      │  Exchange │
              │      └─────┬─────┘
              │            │
              │     ┌──────┴──────┐
              │     │             │
              ▼     ▼             ▼
         ┌─────────┐      ┌──────────────┐
         │ Product │      │ Notification │
         │ Service │      │   Service    │
         │(Consumer│      │  (Consumer)  │
         │  Stock  │      │  Email/SMS   │
         │ Update) │      │              │
         └─────────┘      └──────────────┘
```

### Technology Stack:
- **Communication**: gRPC (inter-service), REST (client-facing)
- **Caching**: Redis (User & Product services)
- **Message Queue**: RabbitMQ (event-driven notifications & stock updates)
- **Database**: MongoDB (per service)

## Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running on localhost:27017)
- Redis (running on localhost:6379)
- RabbitMQ (running on localhost:5672)

### Installation

1. Install dependencies in each service:
```bash
cd ecommerce-microservices/user-service && npm install
cd ../product-service && npm install
cd ../order-service && npm install
cd ../api-gateway && npm install
cd ../notification-service && npm install
```

### Running Services

Run each service in a separate terminal:

```bash
# Terminal 1 - User Service
cd ecommerce-microservices/user-service
npm start

# Terminal 2 - Product Service
cd ecommerce-microservices/product-service
npm start

# Terminal 3 - Order Service
cd ecommerce-microservices/order-service
npm start

# Terminal 4 - API Gateway
cd ecommerce-microservices/api-gateway
npm start

# Terminal 5 - Notification Service
cd ecommerce-microservices/notification-service
npm start
```

## API Endpoints

### Users
- `POST /api/users` - Create user
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "address": "123 Main St"
  }
  ```
- `GET /api/users/:id` - Get user by ID
- `GET /api/users` - Get all users

### Products
- `POST /api/products` - Create product
  ```json
  {
    "name": "Laptop",
    "description": "High performance laptop",
    "price": 999.99,
    "stock": 50
  }
  ```
- `GET /api/products/:id` - Get product by ID
- `GET /api/products` - Get all products

### Orders
- `POST /api/orders` - Place order
  ```json
  {
    "userId": "user_id_here",
    "productId": "product_id_here",
    "quantity": 2
  }
  ```
- `GET /api/orders/:id` - Get order by ID
- `GET /api/users/:userId/orders` - Get all orders for a user

## Example Workflow

1. **Create a User:**
   ```bash
   POST http://localhost:3000/api/users
   {
     "name": "Mubeen",
     "email": "mubeen@example.com",
     "address": "Karachi, Pakistan"
   }
   ```

2. **Create a Product:**
   ```bash
   POST http://localhost:3000/api/products
   {
     "name": "iPhone 15",
     "description": "Latest iPhone",
     "price": 1299.99,
     "stock": 10
   }
   ```

3. **Place an Order:**
   ```bash
   POST http://localhost:3000/api/orders
   {
     "userId": "USER_ID_FROM_STEP_1",
     "productId": "PRODUCT_ID_FROM_STEP_2",
     "quantity": 1
   }
   ```

## Learning Points

- **gRPC Protocol Buffers** - Learn how to define services using `.proto` files
- **Inter-Service Communication** - See how Order Service calls User and Product services
- **Microservices Architecture** - Understand service separation and independence
- **API Gateway Pattern** - REST API that translates to gRPC calls
- **MongoDB Integration** - Database connections in microservices
- **Redis Caching** - Improve performance with caching (User & Product services)
- **RabbitMQ Message Queue** - Event-driven architecture for notifications and async processing
- **Error Handling** - gRPC error codes and status handling

## Key Features

### Redis Caching
- **User Service**: Caches user data for 1 hour to reduce database queries
- **Product Service**: Caches product data for 1 hour to improve response times
- Cache invalidation on data updates

### RabbitMQ Event-Driven Architecture
- **Order Service** publishes `order.placed` events when orders are created
- **Product Service** consumes events to update stock asynchronously
- **Notification Service** consumes events to send email/SMS notifications
- Decoupled services for better scalability and reliability

### Event Flow
```
1. Client places order → Order Service
2. Order Service saves order → Publishes event to RabbitMQ
3. RabbitMQ distributes event to:
   - Product Service (updates stock)
   - Notification Service (sends email/SMS)
```

## Project Structure

```
ecommerce-microservices/
├── api-gateway/
│   ├── index.js
│   └── package.json
├── product-service/
│   ├── server.js
│   ├── product.proto
│   ├── package.json
│   ├── db.js
│   ├── redis.js
│   ├── rabbitmq.js
│   └── models/
│       └── Product.js
├── order-service/
│   ├── server.js
│   ├── order.proto
│   ├── package.json
│   ├── client.js
│   ├── db.js
│   ├── rabbitmq.js
│   └── models/
│       └── Order.js
├── user-service/
│   ├── server.js
│   ├── user.proto
│   ├── package.json
│   ├── db.js
│   ├── redis.js
│   └── models/
│       └── User.js
├── notification-service/
│   ├── server.js
│   └── package.json
└── README.md
```

## Environment Variables (Optional)

You can create `.env` files in each service to customize connections:

```
# MongoDB
MONGO_URI=mongodb://localhost:27017/ecommerce

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# RabbitMQ
RABBITMQ_URL=amqp://localhost:5672
```

## Installing Redis and RabbitMQ

### Redis (Windows)
1. Download Redis from: https://github.com/microsoftarchive/redis/releases
2. Or use Docker: `docker run -d -p 6379:6379 redis`

### RabbitMQ (Windows)
1. Download RabbitMQ from: https://www.rabbitmq.com/download.html
2. Install Erlang first (required)
3. Or use Docker: `docker run -d -p 5672:5672 -p 15672:15672 rabbitmq:3-management`
4. Access management UI at: http://localhost:15672 (guest/guest)

### Quick Start with Docker
```bash
# Start Redis
docker run -d -p 6379:6379 --name redis redis

# Start RabbitMQ
docker run -d -p 5672:5672 -p 15672:15672 --name rabbitmq rabbitmq:3-management
```

## Troubleshooting

- Make sure MongoDB, Redis, and RabbitMQ are running before starting services
- Each service must be started separately in different terminals
- Ensure ports 3000, 5001, 5002, 5003, 5672, 6379 are available
- Check that all proto file paths are correct relative to each service
- If Redis connection fails, check Redis is running: `redis-cli ping` (should return PONG)
- If RabbitMQ connection fails, check RabbitMQ is running and accessible

#   m i c r o - s e r v i c e s  
 