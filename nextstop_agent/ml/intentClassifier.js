/**
 * Intent Classifier for BusGPT
 * Uses keyword-based pattern matching with weighted scoring
 */

// Intent keywords with weights
const intentPatterns = {
  BOOKING: {
    keywords: ['book', 'reserve', 'reservation', 'ticket', 'seats', 'travel', 'journey', 'trip'],
    phrases: ['book a bus', 'book ticket', 'reserve seat', 'make reservation', 'get ticket', 'need bus'],
    weight: 1.0
  },
  ETA: {
    keywords: ['eta', 'arrive', 'arrival', 'when', 'time', 'reach', 'track', 'location', 'where'],
    phrases: ['when will', 'arrival time', 'how long', 'bus arrive', 'track bus', 'where is'],
    weight: 1.0
  },
  INFO: {
    keywords: ['show', 'list', 'available', 'search', 'find', 'buses', 'schedule', 'fare', 'price', 'route'],
    phrases: ['show buses', 'available buses', 'bus schedule', 'find buses', 'bus fare', 'how much'],
    weight: 1.0
  },
  CANCEL: {
    keywords: ['cancel', 'refund', 'abort', 'delete', 'remove'],
    phrases: ['cancel ticket', 'cancel booking', 'cancel reservation', 'refund ticket', 'money back'],
    weight: 1.2
  },
  CHANGE: {
    keywords: ['change', 'modify', 'update', 'reschedule', 'alter', 'edit', 'switch'],
    phrases: ['change booking', 'modify ticket', 'reschedule trip', 'change date', 'update reservation'],
    weight: 1.1
  },
  PAYMENT: {
    keywords: ['paid', 'payment', 'pay', 'qr', 'confirm', 'transaction', 'completed'],
    phrases: ['payment done', 'payment successful', 'paid for', 'generate qr', 'show qr', 'confirm payment'],
    weight: 1.2
  },
  SMALLTALK: {
    keywords: ['hi', 'hello', 'hey', 'bye', 'thanks', 'thank', 'ok', 'yes', 'no', 'help'],
    phrases: ['how are you', 'good morning', 'good evening', 'whats up', 'what can you do'],
    weight: 0.8
  },
  OTHER: {
    keywords: ['weather', 'joke', 'music', 'news', 'calculate', 'who', 'what'],
    phrases: ['tell me a joke', 'play music', 'who are you'],
    weight: 0.5
  }
};

// Training status
let isTrained = true; // No training needed for pattern matching

/**
 * Calculate match score for an intent
 */
const calculateScore = (text, intentData) => {
  const lowerText = text.toLowerCase();
  const words = lowerText.split(/\s+/);
  let score = 0;
  
  // Check keywords
  for (const keyword of intentData.keywords) {
    if (lowerText.includes(keyword)) {
      score += 1;
    }
  }
  
  // Check phrases (higher weight)
  for (const phrase of intentData.phrases) {
    if (lowerText.includes(phrase)) {
      score += 2;
    }
  }
  
  // Apply intent weight
  return score * intentData.weight;
};

/**
 * Train the classifier (no-op for pattern matching)
 */
const train = () => {
  console.log('[IntentClassifier] Pattern-based classifier ready!');
};

/**
 * Predict intent from user text
 * @param {string} text - User input text
 * @returns {object} - { intent: string, confidence: number }
 */
const predict = (text) => {
  if (!text || typeof text !== 'string') {
    return { intent: 'OTHER', confidence: 0 };
  }
  
  const scores = {};
  let maxScore = 0;
  let maxIntent = 'OTHER';
  
  // Calculate score for each intent
  for (const [intent, data] of Object.entries(intentPatterns)) {
    const score = calculateScore(text, data);
    scores[intent] = score;
    
    if (score > maxScore) {
      maxScore = score;
      maxIntent = intent;
    }
  }
  
  // Calculate confidence (normalize score)
  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
  const confidence = totalScore > 0 ? Math.min(maxScore / totalScore, 1) : 0;
  
  // If very low confidence, default to OTHER
  if (maxScore < 1) {
    // Check for greetings specifically
    const lowerText = text.toLowerCase().trim();
    const greetings = ['hi', 'hello', 'hey', 'howdy', 'hola'];
    if (greetings.includes(lowerText)) {
      return { intent: 'SMALLTALK', confidence: 0.9 };
    }
    return { intent: 'OTHER', confidence: 0.3 };
  }
  
  return {
    intent: maxIntent,
    confidence: Math.round(confidence * 100) / 100
  };
};

/**
 * Get all intent probabilities
 * @param {string} text - User input text
 * @returns {object} - All intents with their confidence scores
 */
const getAllProbabilities = (text) => {
  const scores = {};
  
  for (const [intent, data] of Object.entries(intentPatterns)) {
    scores[intent] = calculateScore(text, data);
  }
  
  return scores;
};

module.exports = {
  train,
  predict,
  getAllProbabilities
};
