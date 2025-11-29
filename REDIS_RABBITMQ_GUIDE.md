# Redis & RabbitMQ Integration Guide

## Overview

This project uses **Redis** for caching and **RabbitMQ** for event-driven communication.

---

## 🔴 Redis - Caching Layer

### Purpose
- **Reduce database load** - Cache frequently accessed data
- **Improve response times** - Faster data retrieval
- **Better scalability** - Handle more requests with same database

### Where Redis is Used

#### 1. User Service
- Caches user data for **1 hour (3600 seconds)**
- Cache key format: `user:{userId}`
- On cache hit: Returns data immediately
- On cache miss: Fetches from MongoDB and caches

#### 2. Product Service
- Caches product data for **1 hour (3600 seconds)**
- Cache key format: `product:{productId}`
- On cache hit: Returns data immediately
- On cache miss: Fetches from MongoDB and caches

### Redis Implementation Details

**Cache Flow:**
```
Request → Check Redis Cache
  ├─ Cache Hit → Return cached data (FAST!)
  └─ Cache Miss → Query MongoDB → Cache result → Return data
```

**Cache Invalidation:**
- Product cache is invalidated when stock is updated (via RabbitMQ event)
- User cache is invalidated when user is updated
- Cache expires automatically after 1 hour

---

## 🐰 RabbitMQ - Message Queue

### Purpose
- **Decouple services** - Services don't need to know about each other
- **Asynchronous processing** - Don't block main operations
- **Event-driven architecture** - React to events in real-time
- **Reliability** - Messages are persisted and guaranteed delivery

### Architecture

```
Order Service (Publisher)
    ↓ Publishes event
RabbitMQ Exchange (order_events)
    ↓ Routes to queues
    ├─→ order_placed queue → Product Service (Consumer - Stock Update)
    └─→ order_placed queue → Notification Service (Consumer - Email/SMS)
```

### Events

#### 1. Order Placed Event
**Published by:** Order Service
**Consumed by:** 
- Product Service (updates stock)
- Notification Service (sends notifications)

**Event Data:**
```json
{
  "orderId": "123",
  "userId": "456",
  "productId": "789",
  "productName": "Laptop",
  "quantity": 2,
  "total": 1999.98,
  "userEmail": "user@example.com",
  "userName": "John Doe"
}
```

### RabbitMQ Exchange & Queues

- **Exchange Name:** `order_events`
- **Exchange Type:** `topic` (allows routing by patterns)
- **Queue Name:** `order_placed`
- **Routing Key:** `order.placed`

---

## 🔄 Complete Event Flow

### When an Order is Placed:

```
1. Client → API Gateway → Order Service (gRPC)
   
2. Order Service:
   ├─ Validates user (gRPC call to User Service)
   ├─ Gets product (gRPC call to Product Service)
   ├─ Checks stock availability
   ├─ Creates order in MongoDB
   └─ Publishes event to RabbitMQ (async, non-blocking)
   
3. RabbitMQ distributes event:
   ├─→ Product Service:
   │   └─ Updates product stock
   │   └─ Invalidates Redis cache
   │
   └─→ Notification Service:
       ├─ Sends email notification
       └─ Sends SMS notification
```

### Benefits of This Flow:

✅ **Non-blocking**: Order response is fast, notifications happen async
✅ **Decoupled**: Order Service doesn't wait for notifications
✅ **Scalable**: Can add more consumers (analytics, logging, etc.)
✅ **Reliable**: Messages are persisted, won't be lost
✅ **Resilient**: If Notification Service is down, messages are queued

---

## 📊 Performance Benefits

### With Redis Caching:
- **First request**: ~50ms (DB query)
- **Cached request**: ~5ms (Redis lookup)
- **10x faster** for cached data!

### With RabbitMQ:
- **Order placement**: ~100ms (no waiting for notifications)
- **Notifications**: Async, doesn't slow down order
- **Stock update**: Async, doesn't block order creation

---

## 🛠️ Setup Instructions

### 1. Install Redis

**Windows:**
```bash
# Option 1: Download from GitHub
https://github.com/microsoftarchive/redis/releases

# Option 2: Docker
docker run -d -p 6379:6379 --name redis redis
```

**Linux/Mac:**
```bash
# Ubuntu/Debian
sudo apt-get install redis-server

# Mac
brew install redis
redis-server
```

**Verify Redis:**
```bash
redis-cli ping
# Should return: PONG
```

### 2. Install RabbitMQ

**Windows:**
1. Install Erlang: https://www.erlang.org/downloads
2. Install RabbitMQ: https://www.rabbitmq.com/download.html

**Docker (Easiest):**
```bash
docker run -d -p 5672:5672 -p 15672:15672 --name rabbitmq rabbitmq:3-management
```

**Access Management UI:**
- URL: http://localhost:15672
- Username: `guest`
- Password: `guest`

**Verify RabbitMQ:**
```bash
# Check if running
docker ps | grep rabbitmq
```

### 3. Environment Variables

Create `.env` files in services (optional, defaults work):

```env
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# RabbitMQ
RABBITMQ_URL=amqp://localhost:5672
```

---

## 🧪 Testing Redis

### Test Cache in Product Service:

```bash
# 1. Get product (first time - cache miss)
GET /api/products/{id}

# 2. Get same product again (cache hit)
GET /api/products/{id}
# Should see "retrieved from cache" in logs
```

### Test with Redis CLI:

```bash
redis-cli

# Check all keys
KEYS *

# Get cached product
GET product:123

# Check TTL (Time To Live)
TTL product:123

# Delete cache manually
DEL product:123
```

---

## 🧪 Testing RabbitMQ

### 1. Start Notification Service:
```bash
cd notification-service
npm start
```

### 2. Place an Order:
```bash
POST /api/orders
{
  "userId": "...",
  "productId": "...",
  "quantity": 1
}
```

### 3. Check Logs:
- **Order Service**: Should log "Published order placed event"
- **Product Service**: Should log "Updated stock for product"
- **Notification Service**: Should log email/SMS notifications

### 4. Check RabbitMQ Management UI:
- Go to: http://localhost:15672
- Login: guest/guest
- Check "Queues" tab to see messages
- Check "Exchanges" tab to see exchange

---

## 🔍 Monitoring

### Redis Monitoring:
```bash
# Connect to Redis CLI
redis-cli

# Check stats
INFO stats

# Monitor commands in real-time
MONITOR

# Check memory usage
INFO memory
```

### RabbitMQ Monitoring:
- Access Management UI: http://localhost:15672
- View queues, exchanges, connections
- Monitor message rates
- Check for message buildup

---

## 💡 Interview Talking Points

### Redis:
- "I implemented Redis caching to reduce database load and improve response times. User and Product services cache data for 1 hour, resulting in 10x faster responses for cached data."
- "Cache invalidation happens automatically on data updates and via TTL expiration."

### RabbitMQ:
- "I used RabbitMQ to implement event-driven architecture. When an order is placed, the Order Service publishes an event, which is consumed by Product Service for stock updates and Notification Service for sending emails/SMS."
- "This decouples services and allows asynchronous processing, making the system more scalable and resilient."

### Benefits:
- **Performance**: Redis caching reduces latency
- **Scalability**: RabbitMQ allows horizontal scaling
- **Reliability**: Messages are persisted, won't be lost
- **Decoupling**: Services are independent and can evolve separately

---

## 📚 Key Concepts to Know

### Redis:
- **Cache-aside pattern**: Application checks cache, then database
- **TTL (Time To Live)**: Automatic expiration
- **Cache invalidation**: Manual or automatic

### RabbitMQ:
- **Publisher/Subscriber pattern**: One publisher, multiple subscribers
- **Exchange**: Routes messages to queues
- **Queue**: Stores messages until consumed
- **Consumer**: Processes messages from queue
- **Acknowledgment**: Messages are acknowledged when processed

---

**This integration makes your microservices production-ready!** 🚀

