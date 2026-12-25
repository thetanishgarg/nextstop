/**
 * Training Data for BusGPT Intent Classifier
 * Intents: BOOKING, ETA, INFO, CANCEL, CHANGE, PAYMENT, SMALLTALK, OTHER
 */

const trainingData = [
  // BOOKING Intent
  { input: "book a bus", output: { BOOKING: 1 } },
  { input: "i want to book a ticket", output: { BOOKING: 1 } },
  { input: "reserve a seat", output: { BOOKING: 1 } },
  { input: "book bus from delhi to mumbai", output: { BOOKING: 1 } },
  { input: "i need to book a bus ticket", output: { BOOKING: 1 } },
  { input: "can you book me a bus", output: { BOOKING: 1 } },
  { input: "make a reservation", output: { BOOKING: 1 } },
  { input: "book 2 tickets to bangalore", output: { BOOKING: 1 } },
  { input: "i want to travel from chennai to hyderabad", output: { BOOKING: 1 } },
  { input: "please book a bus for tomorrow", output: { BOOKING: 1 } },
  { input: "get me a ticket", output: { BOOKING: 1 } },
  { input: "reserve seats for 3 passengers", output: { BOOKING: 1 } },
  { input: "book sleeper bus", output: { BOOKING: 1 } },
  { input: "i need a bus to pune", output: { BOOKING: 1 } },
  { input: "book ac bus from jaipur to delhi", output: { BOOKING: 1 } },

  // ETA Intent
  { input: "when will the bus arrive", output: { ETA: 1 } },
  { input: "eta of bus", output: { ETA: 1 } },
  { input: "what is the arrival time", output: { ETA: 1 } },
  { input: "how long until bus reaches", output: { ETA: 1 } },
  { input: "when does the bus come", output: { ETA: 1 } },
  { input: "bus arrival time", output: { ETA: 1 } },
  { input: "expected arrival", output: { ETA: 1 } },
  { input: "when will bus 101 arrive", output: { ETA: 1 } },
  { input: "how much time for bus to reach", output: { ETA: 1 } },
  { input: "is the bus on time", output: { ETA: 1 } },
  { input: "bus timing", output: { ETA: 1 } },
  { input: "track my bus", output: { ETA: 1 } },
  { input: "where is my bus", output: { ETA: 1 } },
  { input: "bus location", output: { ETA: 1 } },
  { input: "how far is the bus", output: { ETA: 1 } },

  // INFO Intent
  { input: "show buses from delhi to mumbai", output: { INFO: 1 } },
  { input: "available buses", output: { INFO: 1 } },
  { input: "bus schedule", output: { INFO: 1 } },
  { input: "what buses are there", output: { INFO: 1 } },
  { input: "list all buses", output: { INFO: 1 } },
  { input: "search buses", output: { INFO: 1 } },
  { input: "find buses to bangalore", output: { INFO: 1 } },
  { input: "show me bus options", output: { INFO: 1 } },
  { input: "what are the bus timings", output: { INFO: 1 } },
  { input: "bus fare from pune to goa", output: { INFO: 1 } },
  { input: "how much is the ticket", output: { INFO: 1 } },
  { input: "ticket price", output: { INFO: 1 } },
  { input: "bus routes available", output: { INFO: 1 } },
  { input: "show sleeper buses", output: { INFO: 1 } },
  { input: "ac buses to chennai", output: { INFO: 1 } },

  // CANCEL Intent
  { input: "cancel my ticket", output: { CANCEL: 1 } },
  { input: "i want to cancel booking", output: { CANCEL: 1 } },
  { input: "cancel reservation", output: { CANCEL: 1 } },
  { input: "refund my ticket", output: { CANCEL: 1 } },
  { input: "cancel ticket id 123", output: { CANCEL: 1 } },
  { input: "i dont want this ticket anymore", output: { CANCEL: 1 } },
  { input: "please cancel my booking", output: { CANCEL: 1 } },
  { input: "cancel bus ticket", output: { CANCEL: 1 } },
  { input: "i need to cancel", output: { CANCEL: 1 } },
  { input: "abort booking", output: { CANCEL: 1 } },
  { input: "delete my reservation", output: { CANCEL: 1 } },
  { input: "remove my booking", output: { CANCEL: 1 } },
  { input: "get refund", output: { CANCEL: 1 } },
  { input: "money back for ticket", output: { CANCEL: 1 } },
  { input: "cancel order", output: { CANCEL: 1 } },

  // CHANGE Intent
  { input: "change my booking", output: { CHANGE: 1 } },
  { input: "modify ticket", output: { CHANGE: 1 } },
  { input: "reschedule my trip", output: { CHANGE: 1 } },
  { input: "change date of travel", output: { CHANGE: 1 } },
  { input: "update my booking", output: { CHANGE: 1 } },
  { input: "change seat", output: { CHANGE: 1 } },
  { input: "modify reservation", output: { CHANGE: 1 } },
  { input: "change to different bus", output: { CHANGE: 1 } },
  { input: "switch my ticket", output: { CHANGE: 1 } },
  { input: "alter booking details", output: { CHANGE: 1 } },
  { input: "edit my trip", output: { CHANGE: 1 } },
  { input: "change travel date", output: { CHANGE: 1 } },
  { input: "move to another bus", output: { CHANGE: 1 } },
  { input: "change passenger details", output: { CHANGE: 1 } },
  { input: "update seat selection", output: { CHANGE: 1 } },

  // PAYMENT Intent
  { input: "payment done", output: { PAYMENT: 1 } },
  { input: "i have paid", output: { PAYMENT: 1 } },
  { input: "payment successful", output: { PAYMENT: 1 } },
  { input: "money transferred", output: { PAYMENT: 1 } },
  { input: "completed payment", output: { PAYMENT: 1 } },
  { input: "paid for ticket", output: { PAYMENT: 1 } },
  { input: "payment confirmed", output: { PAYMENT: 1 } },
  { input: "transaction complete", output: { PAYMENT: 1 } },
  { input: "generate my ticket", output: { PAYMENT: 1 } },
  { input: "show my qr code", output: { PAYMENT: 1 } },
  { input: "get my booking confirmation", output: { PAYMENT: 1 } },
  { input: "payment received", output: { PAYMENT: 1 } },
  { input: "i just paid", output: { PAYMENT: 1 } },
  { input: "give me my qr", output: { PAYMENT: 1 } },
  { input: "confirm my payment", output: { PAYMENT: 1 } },

  // SMALLTALK Intent
  { input: "hi", output: { SMALLTALK: 1 } },
  { input: "hello", output: { SMALLTALK: 1 } },
  { input: "hey", output: { SMALLTALK: 1 } },
  { input: "good morning", output: { SMALLTALK: 1 } },
  { input: "good evening", output: { SMALLTALK: 1 } },
  { input: "whats up", output: { SMALLTALK: 1 } },
  { input: "how are you", output: { SMALLTALK: 1 } },
  { input: "bye", output: { SMALLTALK: 1 } },
  { input: "thank you", output: { SMALLTALK: 1 } },
  { input: "thanks", output: { SMALLTALK: 1 } },
  { input: "ok", output: { SMALLTALK: 1 } },
  { input: "yes", output: { SMALLTALK: 1 } },
  { input: "no", output: { SMALLTALK: 1 } },
  { input: "help", output: { SMALLTALK: 1 } },
  { input: "what can you do", output: { SMALLTALK: 1 } },

  // OTHER Intent
  { input: "weather today", output: { OTHER: 1 } },
  { input: "tell me a joke", output: { OTHER: 1 } },
  { input: "play music", output: { OTHER: 1 } },
  { input: "what is the time", output: { OTHER: 1 } },
  { input: "who are you", output: { OTHER: 1 } },
  { input: "random question", output: { OTHER: 1 } },
  { input: "something unrelated", output: { OTHER: 1 } },
  { input: "calculate 2 plus 2", output: { OTHER: 1 } },
  { input: "news today", output: { OTHER: 1 } },
  { input: "order food", output: { OTHER: 1 } }
];

/**
 * Vocabulary builder from training data
 */
const buildVocabulary = () => {
  const vocab = new Set();
  trainingData.forEach(item => {
    const words = item.input.toLowerCase().split(/\s+/);
    words.forEach(word => vocab.add(word.replace(/[^a-z0-9]/g, '')));
  });
  return Array.from(vocab).filter(w => w.length > 0);
};

const vocabulary = buildVocabulary();

/**
 * Convert text to bag-of-words vector
 */
const textToVector = (text) => {
  const words = text.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9]/g, ''));
  const vector = {};
  vocabulary.forEach(word => {
    vector[word] = words.includes(word) ? 1 : 0;
  });
  return vector;
};

/**
 * Prepare training data for brain.js
 */
const prepareTrainingData = () => {
  return trainingData.map(item => ({
    input: textToVector(item.input),
    output: item.output
  }));
};

module.exports = {
  trainingData,
  vocabulary,
  textToVector,
  prepareTrainingData
};
