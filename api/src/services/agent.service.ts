import { GoogleGenerativeAI } from '@google/generative-ai';
import * as dotenv from 'dotenv';
import { searchRoutesByStops, getBusTrackingData, searchRoutes, getRouteLiveBusesWithLoad } from './app.service';

dotenv.config();

// Initialize Gemini API
const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiModel = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

// Intent to Action mapping
const intentToAction: Record<string, string> = {
  'BOOKING': 'book_ticket',
  'ETA': 'get_eta',
  'INFO': 'search_buses',
  'CANCEL': 'cancel_ticket',
  'CHANGE': 'modify_booking',
  'PAYMENT': 'generate_qr',
  'SMALLTALK': 'handle_smalltalk',
  'OTHER': 'handle_other'
};

const cleanEntities = (entities: any) => {
  const cleaned: any = {};
  for (const [key, value] of Object.entries(entities)) {
    if (value !== null && value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

// --- MCP Actions ---

const mcpActions: Record<string, Function> = {
  book_ticket: async (entities: any) => {
    // For now, we just return the entities so the frontend can prefill.
    // The actual booking happens on the frontend.
    return {
      success: true,
      message: "Ready to book ticket details.",
      data: entities
    };
  },
  
  get_eta: async (entities: any) => {
    if (entities.bus_id) {
       const trackingData = await getBusTrackingData(entities.bus_id);
       if (trackingData) {
           return {
               success: true,
               message: `Bus ${entities.bus_id} is currently at ${trackingData.current_location.lat}, ${trackingData.current_location.lng}.`,
               data: trackingData
           };
       }
    }
    // Dummy ETA if real data not found or bus_id missing
    return {
      success: true,
      message: "The bus is approximately 15 minutes away based on current traffic.",
      data: { eta_minutes: 15 }
    };
  },

  search_buses: async (entities: any) => {
      if (entities.source && entities.destination) {
          const routes = await searchRoutesByStops(entities.source, entities.destination);
          return {
              success: true,
              message: `Found ${routes.length} routes from ${entities.source} to ${entities.destination}.`,
              data: routes
          };
      }
      return {
          success: false,
          message: "Please provide both source and destination.",
      };
  },
  
  cancel_ticket: async () => ({ success: true, message: "Ticket cancellation initiated." }),
  modify_booking: async () => ({ success: true, message: "Modification initiated." }),
  generate_qr: async () => ({ success: true, message: "QR Code payment initiated." }),
  
  handle_smalltalk: async (entities: any, query: string) => {
      return { success: true, message: "Smalltalk" };
  },
  
  handle_other: async () => ({ success: false, message: "I cannot handle this request yet." })
};


// --- Gemini Logic ---

const generateResponse = async (query: string, intent: string, actionResult: any, language: string) => {
    if (!geminiApiKey) return "Error: Gemini API Key missing.";

    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const model = genAI.getGenerativeModel({ model: geminiModel });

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
    } catch (error: any) {
      console.error("Gemini Response Generation Error:", error);
      return actionResult.message || "I completed the action but had trouble generating a response.";
    }
  };

const callGeminiBrain = async (query: string, userLanguage?: string) => {
    if (!geminiApiKey) {
        return {
            intent: 'OTHER',
            entities: {},
            missing_info: null,
            message: "I'm having trouble thinking right now. Please check my API key configuration.",
            can_proceed: false
        }
    }

    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const model = genAI.getGenerativeModel({ 
        model: geminiModel,
        generationConfig: { responseMimeType: "application/json" }
    });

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
    4. **CRITICAL - Extract Entities in ENGLISH**:
       - For source and destination, ALWAYS extract the ENGLISH name of the city.
       - Examples: "ਲੁਧਿਆਣਾ" → "Ludhiana", "ਮੋਗਾ" → "Moga", "ਜਗਰਾਓਂ" → "Jagraon"  
       - "लुधियाना" → "Ludhiana", "मोगा" → "Moga"
       - This is required because our database uses English city names.
       - For date, use YYYY-MM-DD format. For "tomorrow", calculate based on Current Date.
    5. Identify Missing Info: If the intent demands required fields that are missing, list them in "missing_info".
    6. Generate a "message" response:
       - **Respond in the USER'S PREFERRED LANGUAGE** (Hindi, Punjabi, or English).
       - If info is missing: Ask a natural follow-up question in their language.
       - If intent is SMALLTALK/OTHER: Respond naturally in their language.
       - If all info is present: Acknowledge what we are about to do in their language.
  
    OUTPUT JSON SCHEMA:
    {
      "language": "STRING (ISO code - 'en', 'hi', 'pa')",
      "intent": "STRING",
      "entities": { 
        "source": "STRING in ENGLISH or null",
        "destination": "STRING in ENGLISH or null",
        "date": "STRING (YYYY-MM-DD) or null",
        "passenger_count": NUMBER or null
      },
      "missing_info": "STRING (comma separated fields) or null",
      "message": "STRING (conversational response in user's language)",
      "can_proceed": BOOLEAN (true only if no missing info for the core action)
    }
    `;
  
    try {
      const result = await model.generateContent(systemPrompt);
      const response = await result.response;
      return JSON.parse(response.text());
    } catch (error) {
      console.error("Gemini API Error:", error);
      return {
        intent: 'OTHER',
        entities: {},
        missing_info: null,
        message: "I'm having trouble thinking right now. Please check my API key configuration.",
        can_proceed: false
      };
    }
  };


const callGeminiAudioBrain = async (
    audioBuffer: Buffer, 
    mimeType: string, 
    userLanguage?: string,
    conversationContext?: { source?: string; destination?: string; date?: string; passenger_count?: number }
) => {
    if (!geminiApiKey) {
        return null;
    }
    
    // Normalize MIME types - m4a is not a valid MIME type, needs to be audio/mp4
    let normalizedMimeType = mimeType;
    if (mimeType === 'audio/m4a' || mimeType === 'audio/x-m4a') {
        normalizedMimeType = 'audio/mp4';
    } else if (mimeType === 'audio/mpeg4' || mimeType === 'audio/aac') {
        normalizedMimeType = 'audio/mp4';
    }
    
    console.log(`[Agent] Processing audio: original mime=${mimeType}, normalized=${normalizedMimeType}, size=${audioBuffer.length} bytes`);
    console.log(`[Agent] Conversation context:`, conversationContext);
    
    // Gemini 1.5/2.0 supports direct audio input via inline data
    const genAI = new GoogleGenerativeAI(geminiApiKey);
    const model = genAI.getGenerativeModel({ 
        model: geminiModel,
        generationConfig: { responseMimeType: "application/json" }
    });

    const currentDate = new Date().toISOString().split('T')[0];
    
    // Build context string from previously collected entities
    const existingEntities = [];
    if (conversationContext?.source) existingEntities.push(`- Source: ${conversationContext.source}`);
    if (conversationContext?.destination) existingEntities.push(`- Destination: ${conversationContext.destination}`);
    if (conversationContext?.date) existingEntities.push(`- Date: ${conversationContext.date}`);
    if (conversationContext?.passenger_count) existingEntities.push(`- Passengers: ${conversationContext.passenger_count}`);
    
    const previousContext = existingEntities.length > 0 
        ? `\n\n    PREVIOUSLY COLLECTED (DO NOT ASK AGAIN):\n    ${existingEntities.join('\n    ')}`
        : '';

    const audioPart = {
        inlineData: {
          data: audioBuffer.toString('base64'),
          mimeType: normalizedMimeType
        },
    };

    const systemPrompt = `
    You are BusGPT, a helpful voice-based bus booking agent.
    Current Date: ${currentDate}
    
    You will receive an AUDIO command from the user.
    Listen carefully and understand what they want.
    
    CONTEXT:
    - User Preferred Language: "${userLanguage || 'Auto-detect'}"${previousContext}
    
    YOUR MAIN JOB:
    For BOOKING intent, you need to collect FOUR things from the user:
    1. Source city (where they want to travel FROM)
    2. Destination city (where they want to travel TO)
    3. Travel date
    4. Number of seats/passengers
    
    BOOKING FLOW:
    - If the user says only some details (like only source and destination), 
      you must politely ask for the missing ones.
    - Example: User says "I want to go from Ludhiana to Sangrur."
      You ask: "Sure! What date would you like to travel?"
      After date: "How many seats should I book?"
    - Once you have ALL FOUR details clearly, set can_proceed=true.
    - NEVER assume anything. Always cross-check missing details.
    
    VALID INTENTS:
    - BOOKING: User wants to book a ticket. REQUIRED: source, destination, date, passenger_count.
    - INFO: User wants to search/check routes. REQUIRED: source, destination.
    - ETA: User wants to track a bus. REQUIRED: bus_id.
    - CANCEL: User wants to cancel a ticket. REQUIRED: ticket_id.
    - SMALLTALK: Greetings, thanks, goodbye.
    - OTHER: Anything else unrelated to bus travel.
    
    INSTRUCTIONS:
    1. LISTEN to the audio and TRANSCRIBE exactly what the user said.
    2. Determine the Intent.
    3. Detect Language from audio or use preferred.
    4. **CRITICAL - Extract Entities in ENGLISH**:
       - For source and destination, ALWAYS extract the ENGLISH name of the city.
       - Examples: "ਲੁਧਿਆਣਾ" → "Ludhiana", "ਮੋਗਾ" → "Moga", "ਜਗਰਾਓਂ" → "Jagraon"  
       - "लुधियाना" → "Ludhiana", "मोगा" → "Moga", "खन्ना" → "Khanna"
       - "ਸਮਰਾਲਾ" → "Samrala", "ਖੰਨਾ" → "Khanna"
       - This is required because our database uses English city names.
       - For date, use YYYY-MM-DD format.
    5. Identify Missing Info - for BOOKING, ALL 4 fields are required.
    6. Generate a conversational "message" response IN THE SAME LANGUAGE they spoke.
    7. Set can_proceed=true ONLY when ALL required info is collected.
    8. **CRITICAL FOR PUNJABI**: 
       - If user speaks Punjabi, set language='pa' and respond in Punjabi (Gurmukhi script).
       - DO NOT MIX Hindi and Punjabi. 
       - Even for tech terms, try to use Punjabi transliteration or English if unavoidable, but MAIN script must be Gurmukhi.
    
    Always stay polite, short, and clear in your responses.
    
    OUTPUT JSON SCHEMA:
    {
      "transcript": "STRING (exact transcription of what user said in original language)",
      "language": "STRING (ISO code, e.g. 'pa' for Punjabi, 'hi' for Hindi, 'en' for English)",
      "intent": "STRING",
      "entities": { 
        "source": "STRING in ENGLISH (e.g., 'Ludhiana' not 'ਲੁਧਿਆਣਾ') or null",
        "destination": "STRING in ENGLISH (e.g., 'Moga' not 'ਮੋਗਾ') or null", 
        "date": "STRING (YYYY-MM-DD format) or null",
        "passenger_count": NUMBER or null
      },
      "missing_info": "STRING (comma separated fields like 'date, passenger_count') or null",
      "message": "STRING (conversational response IN THE SAME LANGUAGE as transcript)",
      "can_proceed": BOOLEAN (true ONLY when ALL required fields are filled)
    }
    `;

    try {
      const result = await model.generateContent([systemPrompt, audioPart]);
      const response = await result.response;
      return JSON.parse(response.text());
    } catch (error: any) {
      console.error("Gemini MultiModal API Error:", error?.message || error);
      
      // Check for quota exhaustion or rate limiting
      const errorMessage = error?.message?.toLowerCase() || '';
      if (errorMessage.includes('quota') || errorMessage.includes('rate') || errorMessage.includes('429') || errorMessage.includes('resource')) {
        let msg = "I'm currently very busy. Please wait a minute and try again. (API limit reached)";
        if (userLanguage === 'pa') msg = "ਮਾਫ਼ ਕਰਨਾ, ਮੈਂ ਇਸ ਸਮੇਂ ਬਹੁਤ ਵਿਅਸਤ ਹਾਂ। ਕਿਰਪਾ ਕਰਕੇ ਇੱਕ ਮਿੰਟ ਉਡੀਕ ਕਰੋ। (API ਸੀਮਾ ਪੂਰੀ ਹੋ ਗਈ)";
        else if (userLanguage === 'hi') msg = "क्षमा करें, मैं इस समय बहुत व्यस्त हूँ। कृपया एक मिनट प्रतीक्षा करें। (एपीआई सीमा समाप्त)";
        
        return {
            intent: 'OTHER',
            entities: {},
            missing_info: null,
            message: msg,
            can_proceed: false
        };
      }
      
      let errorMsg = "Sorry, I couldn't understand the audio clearly. Please try again.";
      if (userLanguage === 'pa') errorMsg = "ਮਾਫ਼ ਕਰਨਾ, ਮੈਂ ਤੁਹਾਡੀ ਗੱਲ ਸਾਫ਼ ਸੁਣ ਨਹੀਂ ਸਕਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।";
      else if (userLanguage === 'hi') errorMsg = "क्षमा करें, मैं आपकी बात स्पष्ट रूप से नहीं सुन सका। कृपया पुनः प्रयास करें।";

      return {
          intent: 'OTHER',
          entities: {},
          missing_info: null,
          message: errorMsg,
          can_proceed: false
      };
    }
};

export async function processAudioQuery(
    audioBuffer: Buffer, 
    mimeType: string, 
    userLanguage?: string,
    conversationContext?: { source?: string; destination?: string; date?: string; passenger_count?: number }
) {
    if (!audioBuffer) {
        return { error: "No audio data received" };
    }

    // Step 1: Brain Processing (Audio) - pass conversation context
    const brainResult = await callGeminiAudioBrain(audioBuffer, mimeType, userLanguage, conversationContext);
    
    if (!brainResult) {
         return {
            intent: 'OTHER',
            entities: {},
            mcp_action: null,
            error: 'Failed to process audio'
        };
    }

    const language = userLanguage || brainResult.language || 'en';
    
    // Step 2: Determine Action
    const intent = brainResult.intent;
    const mcpAction = intentToAction[intent] || 'handle_other';
    const entities = cleanEntities(brainResult.entities || {});
    
    const response: any = {
      language,
      intent,
      entities,
      transcript: brainResult.transcript || null,
      mcp_action: mcpAction,
      missing_info: brainResult.missing_info,
      message: brainResult.message, 
      can_proceed: brainResult.can_proceed
    };
    
    // Step 3: If we have source and destination, search for available buses IMMEDIATELY
    // User will select a bus, THEN we ask for date/seats
    if ((intent === 'BOOKING' || intent === 'INFO') && entities.source && entities.destination) {
      try {
        // First get matching routes
        const matchingRoutes = await searchRoutesByStops(entities.source, entities.destination);
        
        if (matchingRoutes && matchingRoutes.length > 0) {
          // Get live buses for each matching route
          const allBuses: any[] = [];
          for (const route of matchingRoutes) {
            try {
              const routeBuses = await getRouteLiveBusesWithLoad(route.route_id);
              if (routeBuses.buses && routeBuses.buses.length > 0) {
                allBuses.push(...routeBuses.buses.map((bus: any) => ({
                  ...bus,
                  route_id: route.route_id,
                  route_name: route.name
                })));
              }
            } catch (e) {
              // Continue if one route fails
            }
          }
          
          if (allBuses.length > 0) {
            response.buses = allBuses;
            response.awaiting_selection = true;
            
            // Update message to tell user about available buses
            const busCount = allBuses.length;
            if (language === 'pa') {
              response.message = `ਜੀ ਬਿਲਕੁਲ! ਮੈਨੂੰ ${entities.source} ਤੋਂ ${entities.destination} ਲਈ ${busCount} ਬੱਸਾਂ ਮਿਲੀਆਂ ਹਨ। ਕਿਰਪਾ ਕਰਕੇ ਇੱਕ ਚੁਣੋ:`;
            } else if (language === 'hi') {
              response.message = `जी बिल्कुल! मुझे ${entities.source} से ${entities.destination} के लिए ${busCount} बसें मिलीं। कृपया एक चुनें:`;
            } else {
              response.message = `Great! I found ${busCount} bus${busCount > 1 ? 'es' : ''} from ${entities.source} to ${entities.destination}. Please select one:`;
            }
          } else {
            // Routes exist but no live buses currently
            response.can_proceed = false;
            if (language === 'pa') {
              response.message = `ਮਾਫ਼ ਕਰਨਾ, ਇਸ ਸਮੇਂ ${entities.source} ਤੋਂ ${entities.destination} ਲਈ ਕੋਈ ਬੱਸ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਬਾਅਦ ਵਿੱਚ ਕੋਸ਼ਿਸ਼ ਕਰੋ।`;
            } else if (language === 'hi') {
              response.message = `क्षमा करें, इस समय ${entities.source} से ${entities.destination} के लिए कोई बस उपलब्ध नहीं है। कृपया बाद में प्रयास करें।`;
            } else {
              response.message = `Sorry, no buses are currently available from ${entities.source} to ${entities.destination}. Please try again later.`;
            }
          }
        } else {
          // No matching routes at all - route doesn't exist
          response.can_proceed = false;
          if (language === 'pa') {
            response.message = `ਮਾਫ਼ ਕਰਨਾ, ${entities.source} ਤੋਂ ${entities.destination} ਲਈ ਕੋਈ ਰੂਟ ਨਹੀਂ ਮਿਲਿਆ। ਅਸੀਂ ਹਾਲੇ ਸਿਰਫ਼ ਪੰਜਾਬ ਦੀਆਂ ਬੱਸਾਂ ਸੇਵਾ ਦਿੰਦੇ ਹਾਂ (ਲੁਧਿਆਣਾ, ਮੋਗਾ, ਜਗਰਾਓਂ, ਖੰਨਾ, ਸਮਰਾਲਾ)।`;
          } else if (language === 'hi') {
            response.message = `क्षमा करें, ${entities.source} से ${entities.destination} के लिए कोई रूट नहीं मिला। हम अभी केवल पंजाब की बसें सेवा देते हैं (लुधियाना, मोगा, जगराओं, खन्ना, समराला)।`;
          } else {
            response.message = `Sorry, no routes found from ${entities.source} to ${entities.destination}. We currently only serve Punjab bus routes (Ludhiana, Moga, Jagraon, Khanna, Samrala).`;
          }
        }
      } catch (error) {
        console.error('[Agent] Bus search error:', error);
        // Continue without buses, keep original message
      }
    }
  
    // Step 4: Execute Action & Final Response (only if can_proceed and all details collected)
    if (brainResult.can_proceed && mcpAction !== 'handle_smalltalk' && mcpAction !== 'handle_other') {
      try {
        const actionHandler = mcpActions[mcpAction];
        if (actionHandler) {
          const actionResult = await actionHandler(entities, ""); // No text query for audio path
          
          // Generate Final Response with Action Data
          const finalMessage = await generateResponse("User Audio Command", intent, actionResult, language);
          
          response.result = actionResult;
          response.message = finalMessage; 
          
          if (actionResult.success === false) {
             response.can_proceed = false; 
          }
        }
      } catch (error: any) {
        response.error = `Action execution failed: ${error.message}`;
        response.can_proceed = false;
        response.message = language === 'hi' ? "तकनीकी खराबी।" : "Technical error.";
      }
    } else if (intent === 'SMALLTALK') {
        response.result = { success: true, message: brainResult.message };
    }
    
    return response;
}

export async function processQuery(query: string, userLanguage?: string) {
    if (!query || query.trim().length === 0) {
      return {
        intent: 'OTHER',
        entities: {},
        mcp_action: null,
        missing_info: 'query',
        error: 'Empty or invalid query'
      };
    }
    
    // Step 1: Brain Processing
    const brainResult = await callGeminiBrain(query, userLanguage);
    
    const language = userLanguage || brainResult.language || 'en';
    
    // Step 2: Determine Action
    const intent = brainResult.intent;
    const mcpAction = intentToAction[intent] || 'handle_other';
    const entities = cleanEntities(brainResult.entities || {});
    
    const response: any = {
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
          
          // Step 4: Generate Final Response
          const finalMessage = await generateResponse(query, intent, actionResult, language);
          
          response.result = actionResult;
          response.message = finalMessage; 
          
          if (actionResult.success === false) {
             response.can_proceed = false; 
          }
        }
      } catch (error: any) {
        response.error = `Action execution failed: ${error.message}`;
        response.can_proceed = false;
        response.message = language === 'hi' ? "तकनीकी खराबी। कृपया पुनः प्रयास करें।" : "Technical error. Please try again.";
      }
    } else if (intent === 'SMALLTALK') {
        response.result = { success: true, message: brainResult.message };
    }
    
    return response;
  }

