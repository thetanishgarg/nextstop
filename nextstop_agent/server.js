/**
 * BusGPT Server - Express API for the MCP-enabled bus travel assistant
 */

const express = require('express');
const { processQuery, initialize } = require('./queryProcessor');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static('public')); // Serve static files from public directory

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});



/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'BusGPT', timestamp: new Date().toISOString() });
});

/**
 * Main query endpoint
 * POST /api/query
 * Body: { "query": "user natural language query" }
 */
app.post('/api/query', async (req, res) => {
  try {
    const { query, language } = req.body;
    
    if (!query) {
      return res.status(400).json({
        intent: 'OTHER',
        entities: {},
        mcp_action: null,
        missing_info: 'query',
        error: 'Query is required in request body'
      });
    }
    
    // Pass user's preferred language to the processor
    const result = await processQuery(query, language);
    
    // Always return JSON, never anything else
    res.json(result);
    
  } catch (error) {
    console.error('[Server] Error processing query:', error);
    res.status(500).json({
      intent: 'OTHER',
      entities: {},
      mcp_action: null,
      error: `Internal server error: ${error.message}`
    });
  }
});

/**
 * Endpoint to get all available intents
 */
app.get('/api/intents', (req, res) => {
  res.json({
    intents: ['BOOKING', 'ETA', 'INFO', 'CANCEL', 'CHANGE', 'PAYMENT', 'SMALLTALK', 'OTHER'],
    actions: {
      BOOKING: 'book_ticket',
      ETA: 'get_eta',
      INFO: 'search_buses',
      CANCEL: 'cancel_ticket',
      CHANGE: 'modify_booking',
      PAYMENT: 'generate_qr',
      SMALLTALK: 'handle_smalltalk',
      OTHER: 'handle_other'
    }
  });
});

/**
 * Endpoint to get sample queries
 */
app.get('/api/samples', (req, res) => {
  res.json({
    samples: [
      { intent: 'BOOKING', query: 'Book a bus from Delhi to Mumbai tomorrow' },
      { intent: 'ETA', query: 'When will bus 101 arrive?' },
      { intent: 'INFO', query: 'Show me buses from Bangalore to Chennai' },
      { intent: 'CANCEL', query: 'Cancel my ticket TKT123' },
      { intent: 'CHANGE', query: 'Change my booking TKT456 to next Monday' },
      { intent: 'PAYMENT', query: 'Payment done for ticket TKT789, generate QR' },
      { intent: 'SMALLTALK', query: 'Hello, how are you?' }
    ]
  });
});

// Initialize BusGPT and start server
initialize();

app.listen(PORT, () => {
  console.log(`\n🚌 BusGPT Server running on http://localhost:${PORT}`);
  console.log(`📡 API Endpoint: POST http://localhost:${PORT}/api/query`);
  console.log(`❤️  Health Check: GET http://localhost:${PORT}/health\n`);
});

module.exports = app;
