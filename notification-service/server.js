import amqp from 'amqplib';
import dotenv from 'dotenv';

dotenv.config();

const QUEUE_NAME = 'order_notifications';
const EXCHANGE_NAME = 'order_events';

// Simulate sending email notification
async function sendEmailNotification(orderData) {
  const { userEmail, userName, orderId, productName, quantity, total } = orderData;
  
  console.log('========================================');
  console.log('📧 EMAIL NOTIFICATION SENT');
  console.log('========================================');
  console.log(`To: ${userEmail}`);
  console.log(`Subject: Order Confirmation - Order #${orderId}`);
  console.log('');
  console.log(`Hi ${userName},`);
  console.log('');
  console.log(`Thank you for your order!`);
  console.log(`Order ID: ${orderId}`);
  console.log(`Product: ${productName}`);
  console.log(`Quantity: ${quantity}`);
  console.log(`Total: $${total}`);
  console.log('');
  console.log('Your order has been confirmed and will be processed shortly.');
  console.log('');
  console.log('Best regards,');
  console.log('E-Commerce Team');
  console.log('========================================\n');
  
  // In production, you would integrate with email service like:
  // - SendGrid
  // - AWS SES
  // - Nodemailer
  // - Mailgun
}

// Simulate sending SMS notification
async function sendSMSNotification(orderData) {
  const { userName, orderId, total } = orderData;
  
  console.log('========================================');
  console.log('📱 SMS NOTIFICATION SENT');
  console.log('========================================');
  console.log(`Hi ${userName}, your order #${orderId} of $${total} has been confirmed. Thank you!`);
  console.log('========================================\n');
  
  // In production, you would integrate with SMS service like:
  // - Twilio
  // - AWS SNS
  // - MessageBird
}

async function connectRabbitMQ() {
  try {
    const rabbitmqUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
    const connection = await amqp.connect(rabbitmqUrl);
    const channel = await connection.createChannel();
    
    // Declare exchange
    await channel.assertExchange(EXCHANGE_NAME, 'topic', {
      durable: true
    });
    
    // Declare queue for notifications
    await channel.assertQueue(QUEUE_NAME, {
      durable: true
    });
    
    // Bind queue to exchange with routing key
    await channel.bindQueue(QUEUE_NAME, EXCHANGE_NAME, 'order.placed');
    
    console.log('Notification Service: Connected to RabbitMQ');
    console.log(`Notification Service: Listening for events on queue: ${QUEUE_NAME}`);
    console.log(`Notification Service: Exchange: ${EXCHANGE_NAME}, Routing Key: order.placed`);
    
    // Consume messages
    channel.consume(QUEUE_NAME, async (msg) => {
      if (msg) {
        try {
          const orderData = JSON.parse(msg.content.toString());
          console.log('Notification Service: Received order placed event', orderData);
          
          // Send email notification
          await sendEmailNotification(orderData);
          
          // Send SMS notification
          await sendSMSNotification(orderData);
          
          // Acknowledge message
          channel.ack(msg);
          console.log('Notification Service: Notifications sent successfully\n');
        } catch (error) {
          console.error('Notification Service: Error processing notification', error);
          // Reject message but don't requeue (to avoid infinite loop)
          channel.nack(msg, false, false);
        }
      }
    }, {
      noAck: false // Manual acknowledgment
    });
    
    console.log('Notification Service: Waiting for order events...\n');
    
    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      console.log('\nNotification Service: Closing connections...');
      await channel.close();
      await connection.close();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('Notification Service: RabbitMQ connection error', error);
    process.exit(1);
  }
}

// Start the service
console.log('Starting Notification Service...');
connectRabbitMQ();

