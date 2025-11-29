import amqp from 'amqplib';

let connection = null;
let channel = null;

const EXCHANGE_NAME = 'order_events';

export async function connectRabbitMQ() {
  try {
    const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    connection = await amqp.connect(rabbitmqUrl);
    channel = await connection.createChannel();
    
    // Declare exchange for order events
    await channel.assertExchange(EXCHANGE_NAME, 'topic', {
      durable: true
    });
    
    console.log('Order Service: Connected to RabbitMQ');
    return { connection, channel };
  } catch (error) {
    console.error('Order Service: RabbitMQ connection error', error);
    throw error;
  }
}

export async function publishOrderPlaced(orderData) {
  if (!channel) {
    await connectRabbitMQ();
  }

  try {
    const message = JSON.stringify(orderData);
    const routingKey = 'order.placed';
    
    channel.publish(EXCHANGE_NAME, routingKey, Buffer.from(message), {
      persistent: true
    });
    
    console.log('Order Service: Published order placed event', orderData);
  } catch (error) {
    console.error('Order Service: Error publishing event', error);
    throw error;
  }
}

export function getChannel() {
  return channel;
}

