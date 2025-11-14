const express = require('express');
const app = express();

app.get('/api/health', (req, res) => {
  res.json({ message: 'Minimal server working' });
});

const server = app.listen(3001, '127.0.0.1', () => {
  console.log('Minimal server running on port 3001');
});

// Keep the process alive
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  server.close(() => {
    process.exit(0);
  });
});