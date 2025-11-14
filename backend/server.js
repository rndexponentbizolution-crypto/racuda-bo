const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const { parseWhatsAppChat } = require('./parseChatLog');

// Add error handling for unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/plain' || path.extname(file.originalname) === '.txt') {
      cb(null, true);
    } else {
      cb(new Error('Only .txt files are allowed'), false);
    }
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'WhatsApp Analytics API is running' });
});

// Debug endpoint to test parsing
app.post('/api/debug-parse', (req, res) => {
  try {
    const { text } = req.body;
    console.log('Debug parse request received');
    console.log('Text length:', text ? text.length : 'undefined');
    console.log('First 200 chars:', text ? text.substring(0, 200) : 'no text');
    
    if (!text) {
      return res.status(400).json({ error: 'No text provided' });
    }
    
    const lines = text.split('\n').filter(line => line.trim());
    console.log('Total lines:', lines.length);
    console.log('First 5 lines:');
    lines.slice(0, 5).forEach((line, i) => {
      console.log(`Line ${i + 1}: ${line}`);
    });
    
    res.json({
      success: true,
      totalLines: lines.length,
      sampleLines: lines.slice(0, 5),
      message: 'Debug info logged to console'
    });
  } catch (error) {
    console.error('Debug parse error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Upload and parse WhatsApp chat log
app.post('/api/upload', upload.single('chatFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        error: 'No file uploaded',
        message: 'Please upload a WhatsApp chat export file (.txt)' 
      });
    }

    const chatText = req.file.buffer.toString('utf-8');
    const channel = req.body.channel || 'Unknown Channel';
    
    console.log(`Processing chat log for channel: ${channel}`);
    console.log(`File size: ${chatText.length} characters`);
    console.log(`File name: ${req.file.originalname}`);
    console.log(`First 500 characters:`);
    console.log(chatText.substring(0, 500));
    console.log(`---`);
    
    // Split and show first few lines for debugging
    const lines = chatText.split('\n').filter(line => line.trim());
    console.log(`Total non-empty lines: ${lines.length}`);
    console.log('First 10 lines:');
    lines.slice(0, 10).forEach((line, i) => {
      console.log(`Line ${i + 1}: "${line}"`);
    });

    // Parse the chat log
    const parsedData = await parseWhatsAppChat(chatText, channel);

    if (!parsedData) {
      return res.status(400).json({
        error: 'Parsing failed',
        message: 'Failed to parse the chat file. Please check the file format.'
      });
    }

    if (parsedData.messages.length === 0) {
      return res.status(400).json({
        error: 'No valid messages found',
        message: 'The uploaded file does not contain valid WhatsApp chat data. Please ensure it is a WhatsApp chat export file.',
        debug: {
          totalLines: chatText.split('\n').length,
          sampleLines: chatText.split('\n').slice(0, 5).map(line => line.substring(0, 100))
        }
      });
    }

    res.json({
      success: true,
      data: parsedData,
      meta: {
        fileName: req.file.originalname,
        fileSize: req.file.size,
        processedAt: new Date().toISOString(),
        messageCount: parsedData.messages.length
      }
    });

  } catch (error) {
    console.error('Upload processing error:', error);
    res.status(500).json({ 
      error: 'Processing failed',
      message: error.message || 'Failed to process the chat log file'
    });
  }
});

// Parse text directly (alternative to file upload)
app.post('/api/parse', async (req, res) => {
  try {
    const { chatText, channel } = req.body;

    if (!chatText) {
      return res.status(400).json({ 
        error: 'No chat text provided',
        message: 'Please provide chat text in the request body'
      });
    }

    console.log(`Processing direct text for channel: ${channel || 'Unknown'}`);

    const parsedData = await parseWhatsAppChat(chatText, channel || 'Unknown Channel');

    if (!parsedData || parsedData.messages.length === 0) {
      return res.status(400).json({
        error: 'No valid messages found',
        message: 'The provided text does not contain valid WhatsApp chat data'
      });
    }

    res.json({
      success: true,
      data: parsedData,
      meta: {
        processedAt: new Date().toISOString(),
        messageCount: parsedData.messages.length
      }
    });

  } catch (error) {
    console.error('Text parsing error:', error);
    res.status(500).json({ 
      error: 'Processing failed',
      message: error.message || 'Failed to parse the chat text'
    });
  }
});

// Get analytics history (placeholder - frontend uses localStorage)
app.get('/api/history', (req, res) => {
  res.json({
    message: 'History is stored in browser localStorage',
    instruction: 'Use the frontend StorageService to access historical data'
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File too large',
        message: 'File size must be less than 10MB'
      });
    }
  }
  
  console.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: 'An unexpected error occurred'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `The endpoint ${req.originalUrl} does not exist`
  });
});

const server = app.listen(PORT, '127.0.0.1', () => {
  console.log(`🚀 WhatsApp Analytics Backend Server running on port ${PORT}`);
  console.log(`📊 Upload endpoint: http://localhost:${PORT}/api/upload`);
  console.log(`📝 Parse endpoint: http://localhost:${PORT}/api/parse`);
  console.log(`💚 Health check: http://localhost:${PORT}/api/health`);
});

// Graceful shutdown handling
process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});

// Only export when being required as a module
if (require.main !== module) {
  module.exports = app;
}