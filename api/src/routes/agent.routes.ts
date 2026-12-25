import express from 'express';
import multer from 'multer';
import { processQuery, processAudioQuery } from '../services/agent.service';

const router = express.Router();

// Config Multer
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// POST /query
router.post('/query', upload.single('file'), async (req: any, res) => {
  try {
    const { query, language, conversationContext } = req.body;
    const file = req.file;
    
    // Parse conversationContext if it's a string (from formData)
    let context = conversationContext;
    if (typeof conversationContext === 'string') {
      try {
        context = JSON.parse(conversationContext);
      } catch (e) {
        context = undefined;
      }
    }

    let result;

    if (file) {
        // Handle Audio - pass conversation context
        console.log(`[Agent] Processing audio file: ${file.mimetype}, size: ${file.size}`);
        result = await processAudioQuery(file.buffer, file.mimetype, language, context);
    } else if (query) {
        // Handle Text
        result = await processQuery(query, language);
    } else {
      return res.status(400).json({
        intent: 'OTHER',
        entities: {},
        mcp_action: null,
        missing_info: 'query',
        error: 'Query text or audio file is required'
      });
    }
    
    res.json(result);
    
  } catch (error: any) {
    console.error('[Agent] Error processing query:', error);
    res.status(500).json({
      intent: 'OTHER',
      entities: {},
      mcp_action: null,
      error: `Internal server error: ${error.message}`
    });
  }
});

// GET /intents
router.get('/intents', (req, res) => {
    res.json({
      intents: ['BOOKING', 'ETA', 'INFO', 'CANCEL', 'CHANGE', 'PAYMENT', 'SMALLTALK', 'OTHER'],
    });
  });

export default router;
