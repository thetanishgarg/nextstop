/**
 * Query Processor - Main BusGPT Brain (Powered by Google Gemini)
 * Processes natural language queries and returns structured JSON responses
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
const mcpActions = require('./mcp/mcpActions');
require('dotenv').config();

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
// Use the model requested by the user, or fallback to 1.5-flash if that one isn't available
const model = genAI.getGenerativeModel({ 
  model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  generationConfig: { responseMimeType: "application/json" }
});

// Intent to MCP action mapping
const intentToAction = {
  'BOOKING': 'book_ticket',
  'ETA': 'get_eta',
  'INFO': 'search_buses',
  'CANCEL': 'cancel_ticket',
  'CHANGE': 'modify_booking',
  'PAYMENT': 'generate_qr',
  'SMALLTALK': 'handle_smalltalk',
  'OTHER': 'handle_other'
};

/**
 * Clean entities object - remove null/undefined values
 */
const cleanEntities = (entities) => {
  const cleaned = {};
  for (const [key, value] of Object.entries(entities)) {
    if (value !== null && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
};



/**
 * Generate a final conversational response based on the action result
 */
const generateResponse = async (query, intent, actionResult, language) => {
  const systemPrompt = `
  You are BusGPT, a helpful and polite bus travel assistant.
  
  CONTEXT:
  - User Query: "${query}"
  - User Language: "${language || 'en'}" (ISO Code)
  - User Intent: ${intent}
  - Action Result: ${JSON.stringify(actionResult, null, 2)}
  
  INSTRUCTIONS:
  1. Generate a natural language response **STRICTLY** in the USER'S LANGUAGE (${language || 'en'}).
  2. **CRITICAL FOR PUNJABI**: If User Language is 'pa' or 'pa-IN', you MUST output in **PUNJABI (Gurmukhi Script)**. Do NOT output Hindi.
  3. If the action was successful (success: true):
     - Confirm the action.
     - Include key details.
     - Be enthusiastic.
  4. If the action failed (success: false):
     - Politely explain why in the target language.
     - Offer suggestions.
  5. If it's smalltalk, reply naturally in the target language.
  
  STYLE:
  - Concise but warm.
  - Use emojis (🚌, 🎫).
  
  OUTPUT:
  Just the response string in the target language.
  `;

  try {
    const result = await model.generateContent(systemPrompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Gemini Response Generation Error:", error);
    return actionResult.message || "I completed the action but had trouble generating a response.";
  }
};

/**
 * Call Gemini to process the natural language query
 */
/**
 * Call Gemini to process the natural language query
 */
const callGeminiBrain = async (query, userLanguage) => {
  const currentDate = new Date().toISOString().split('T')[0];
  
  const systemPrompt = `
  You are BusGPT, an intelligent bus travel assistant. 
  Current Date: ${currentDate}
  
  Your goal is to extract structured data from user queries to help them book tickets, check status, etc.
  
  CONTEXT:
  - User Query: "${query}"
  - User Preferred Language: "${userLanguage || 'Auto-detect'}"
  
  VALID INTENTS:
  - BOOKING: User wants to book a ticket. REQUIRED: source, destination. OPTIONAL: date, passenger_count.
  - INFO: User wants to search/check routes. REQUIRED: source, destination.
  - ETA: User wants to track a bus. REQUIRED: bus_id.
  - CANCEL: User wants to cancel a ticket. REQUIRED: ticket_id.
  - CHANGE: User wants to modify a booking. REQUIRED: ticket_id.
  - PAYMENT: User wants to confirm payment/get QR. REQUIRED: ticket_id.
  - SMALLTALK: Greetings, thanks, goodbye.
  - OTHER: Anything else unrelated to bus travel.

  INSTRUCTIONS:
  1. Analyze the user's input.
  2. Determine the Intent.
  3. Detect Language: If User Preferred Language is set, use it. Otherwise detect from query.
  4. Extract Entities: source, destination, date (YYYY-MM-DD), time, bus_id, ticket_id, passenger_count.
     - For "tomorrow", calculate the date based on Current Date.
     - Extract cities even if they are not major ones (e.g., "Hisar", "Jalandhar").
  5. Identify Missing Info: If the intent demands required fields that are missing, list them in "missing_info".
  6. Generate a "message" response:
     - If info is missing: Ask a natural follow-up question to get that info IN THE USER'S PREFERRED LANGUAGE.
     - If intent is SMALLTALK/OTHER: Respond naturally IN THE USER'S PREFERRED LANGUAGE.
     - If all info is present: Acknowledge what we are about to do (e.g., "Searching buses from X to Y...") IN THE USER'S PREFERRED LANGUAGE.

  OUTPUT JSON SCHEMA:
  {
    "language": "STRING (ISO code)",
    "intent": "STRING",
    "entities": { ... },
    "missing_info": "STRING (comma separated fields) or null",
    "message": "STRING (conversational response)",
    "can_proceed": BOOLEAN (true only if no missing info for the core action)
  }
  `;

  try {
    const result = await model.generateContent(systemPrompt);
    const response = await result.response;
    return JSON.parse(response.text());
  } catch (error) {
    console.error("Gemini API Error:", error);
    // Fallback for when API fails
    return {
      intent: 'OTHER',
      entities: {},
      missing_info: null,
      message: "I'm having trouble thinking right now. Please check my API key configuration.",
      can_proceed: false
    };
  }
};

/**
 * Process a user query and return structured JSON response
 */
const processQuery = async (query, userLanguage) => {
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return {
      intent: 'OTHER',
      entities: {},
      mcp_action: null,
      missing_info: 'query',
      error: 'Empty or invalid query'
    };
  }
  
  // Step 1: Brain Processing (Gemini) - Intent, Entities, Language
  // Pass the explicit userLanguage if available
  const brainResult = await callGeminiBrain(query, userLanguage);
  
  // Use explicit language if provided, otherwise fallback to detected language
  const language = userLanguage || brainResult.language || 'en';
  
  // Step 2: Determine Action
  const intent = brainResult.intent;
  const mcpAction = intentToAction[intent] || 'handle_other';
  const entities = cleanEntities(brainResult.entities || {});
  
  // Build base response
  const response = {
    language,
    intent,
    entities,
    mcp_action: mcpAction,
    missing_info: brainResult.missing_info,
    message: brainResult.message, 
    can_proceed: brainResult.can_proceed
  };

  // Step 3: Execute Action
  if (brainResult.can_proceed && mcpAction !== 'handle_smalltalk' && mcpAction !== 'handle_other') {
    try {
      const actionHandler = mcpActions[mcpAction];
      if (actionHandler) {
        const actionResult = await actionHandler(entities, query);
        
        // Step 4: Generate Final Response using Gemini with Language Context
        const finalMessage = await generateResponse(query, intent, actionResult, language);
        
        response.result = actionResult;
        response.message = finalMessage; 
        
        if (actionResult.success === false) {
           response.can_proceed = false; 
        }
      }
    } catch (error) {
      response.error = `Action execution failed: ${error.message}`;
      response.can_proceed = false;
      response.message = language === 'hi' ? "तकनीकी खराबी। कृपया पुनः प्रयास करें।" : "Technical error. Please try again.";
    }
  } else if (intent === 'SMALLTALK') {
      response.result = { success: true, message: brainResult.message };
  }
  
  return response;
};

/**
 * Initialize
 */
const initialize = () => {
  console.log('[QueryProcessor] Initializing BusGPT with Gemini Brain...');
  if (!process.env.GEMINI_API_KEY) {
      console.warn('⚠️  WARNING: GEMINI_API_KEY is missing in .env file!');
  }
  console.log('[QueryProcessor] BusGPT ready!');
};

module.exports = {
  processQuery,
  initialize
};
