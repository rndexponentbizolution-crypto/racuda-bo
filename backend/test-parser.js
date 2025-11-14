// Simple test to check parser functionality
const { parseWhatsAppChat } = require('./parseChatLog');

const testContent = `23/10/2025, 09:03 - Jennifer Expo AHD: Y'ello 
Your PIN reset request has been processed successfully. A prompt has been sent, please advise the customer to enter a new PIN.
Have a Y'ello day!

23/10/2025, 09:05 - +234 909 393 9999: Thank you very much`;

async function testParser() {
  try {
    console.log('Testing parser...');
    const result = await parseWhatsAppChat(testContent, 'Test Channel');
    console.log('SUCCESS: Parsed', result.messages.length, 'messages');
    result.messages.forEach(msg => {
      console.log(`- ${msg.sender}: ${msg.message.substring(0, 100)}...`);
    });
  } catch (error) {
    console.error('ERROR:', error.message);
    console.error('Stack:', error.stack);
  }
}

testParser();