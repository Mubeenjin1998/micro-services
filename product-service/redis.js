import redis from 'redis';

const redisClient = redis.createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379
  }
});

redisClient.on('error', (err) => {
  console.error('Product Service: Redis Client Error', err);
});

redisClient.on('connect', () => {
  console.log('Product Service: Connected to Redis');
});

redisClient.connect().catch(console.error);

export default redisClient;

