import amqp from 'amqplib';

let connection = null;
let channel = null;

const QUEUE_NAME = 'product_stock_update';
const EXCHANGE_NAME = 'order_events';

export async function connectRabbitMQ() {
  try {
    const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    connection = await amqp.connect(rabbitmqUrl);
    channel = await connection.createChannel();
    
    await channel.assertExchange(EXCHANGE_NAME, 'topic', {
      durable: true
    });
    
    await channel.assertQueue(QUEUE_NAME, {
      durable: true
    });
    
    await channel.bindQueue(QUEUE_NAME, EXCHANGE_NAME, 'order.placed');
    
    console.log('Product Service: Connected to RabbitMQ');
    return { connection, channel };
  } catch (error) {
    console.error('Product Service: RabbitMQ connection error', error);
    throw error;
  }
}

export async function consumeOrderPlaced(callback) {
  if (!channel) {
    await connectRabbitMQ();
  }

  channel.consume(QUEUE_NAME, async (msg) => {
    if (msg) {
      try {
        const orderData = JSON.parse(msg.content.toString());
        await callback(orderData);
        channel.ack(msg);
      } catch (error) {
        console.error('Product Service: Error processing order message', error);
        channel.nack(msg, false, false); // Reject and don't requeue
      }
    }
  }, {
    noAck: false
  });
  
  console.log(`Product Service: Listening for order placed events on queue: ${QUEUE_NAME}...`);
}

export function getChannel() {
  return channel;
}

