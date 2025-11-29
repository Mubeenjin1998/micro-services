import redis from 'redis';

const redisClient = redis.createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379
  }
});

redisClient.on('error', (err) => {
  console.error('User Service: Redis Client Error', err);
});

redisClient.on('connect', () => {
  console.log('User Service: Connected to Redis');
});

// Connect to Redis
redisClient.connect().catch(console.error);

export default redisClient;

