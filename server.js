const express = require('express');

const app = express();
const PORT = 3000;

// Allow the server to receive JSON
app.use(express.json());

// Test API
app.get('/api/test', (req, res) => {
  res.json({
    message: 'Attendify Backend is on Fire!!! someone send help',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Attendify backend running on port ${PORT}`);
});
