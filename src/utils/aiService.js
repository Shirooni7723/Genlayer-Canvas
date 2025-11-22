// src/utils/aiService.js
import { searchByKeywords, buildContext } from './searchDocs';

const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Rate limiting configuration
let requestQueue = [];
let isProcessing = false;
const RATE_LIMIT_MS = 2000; // 2 seconds between requests
const MAX_RETRIES = 2;

/**
 * Process the request queue with rate limiting
 */
async function processQueue() {
  if (isProcessing || requestQueue.length === 0) return;
  
  isProcessing = true;
  const { resolve, reject, fn, retryCount } = requestQueue.shift();
  
  try {
    const result = await fn();
    resolve(result);
  } catch (error) {
    // Handle 402 Payment Required errors
    if (error.message.includes('402')) {
      reject(new Error('⚠️ Service temporarily unavailable due to high usage. Please try again in a few moments or contact the administrator.'));
    } else if (retryCount < MAX_RETRIES && (error.message.includes('429') || error.message.includes('503'))) {
      // Retry on rate limit or service unavailable
      requestQueue.push({ resolve, reject, fn, retryCount: retryCount + 1 });
    } else {
      reject(error);
    }
  } finally {
    setTimeout(() => {
      isProcessing = false;
      processQueue();
    }, RATE_LIMIT_MS);
  }
}

/**
 * Add request to queue with rate limiting
 */
function queueRequest(fn) {
  return new Promise((resolve, reject) => {
    requestQueue.push({ resolve, reject, fn, retryCount: 0 });
    processQueue();
  });
}

/**
 * Make API call with error handling
 */
async function makeAPICall(messages) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Gensyn Canvas'
    },
    body: JSON.stringify({
      model: 'deepseek/deepseek-chat',
      messages: messages,
      temperature: 0.4,
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('API Error Response:', errorText);
    throw new Error(`${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * Send a message to AI with conversation history
 * @param {Array} conversationHistory - Array of previous messages
 * @param {string} newMessage - The new user message
 * @returns {Promise<string>} - AI response
 */
export async function sendMessageToAI(conversationHistory, newMessage) {
  return queueRequest(async () => {
    try {
      // Search for relevant context based on the new message
      const relevantChunks = searchByKeywords(newMessage, 8);
      const hasRelevantContext = relevantChunks.length > 0 && relevantChunks[0].similarity > 0;
      const context = buildContext(relevantChunks);

      // Build system prompt based on whether we found relevant context
      const systemPrompt = hasRelevantContext
        ? `You are an expert AI assistant specializing in Gensyn's decentralized ML training technology, research papers, and documentation.

Your role:
- Answer questions using the provided Gensyn documentation context below
- Provide detailed, technical explanations
- DO NOT mention source names like "Blog 01", "Blog 02", "Paper 3", etc. in your response
- DO NOT say things like "According to..." or "As mentioned in..."
- Simply provide the information naturally as if it's your knowledge
- If the question is about Gensyn but the context is insufficient, supplement with general ML/AI knowledge
- For general questions unrelated to Gensyn (math, equations, concepts), answer using your knowledge directly
- Format mathematical equations using LaTeX notation with $ for inline math and $$ for block equations
- Use proper markdown formatting for code, lists, and emphasis

Context from Gensyn documentation:
${context}`
        : `You are an expert AI assistant with deep knowledge of machine learning, decentralized systems, and AI training.

Your role:
- Answer questions using your general knowledge about ML, AI, distributed systems, and related topics
- Be detailed, technical, and helpful
- Format mathematical equations using proper notation
- If asked about Gensyn specifically, mention that you don't have specific documentation available but can provide general insights

Note: No relevant Gensyn documentation was found for this query. Answering with general knowledge.`;

      // Build messages array
      const messages = [
        {
          role: 'system',
          content: systemPrompt
        },
        // Add conversation history
        ...conversationHistory.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        // Add new message
        {
          role: 'user',
          content: newMessage
        }
      ];

      return await makeAPICall(messages);
    } catch (error) {
      console.error('Error calling AI service:', error);
      throw error;
    }
  });
}

/**
 * Get an answer from AI for a single query (no conversation history)
 * @param {string} query - The user's question
 * @returns {Promise<string>} - AI response
 */
export async function getAnswerFromAI(query) {
  return queueRequest(async () => {
    try {
      // Search for relevant context
      const relevantChunks = searchByKeywords(query, 8);
      const hasRelevantContext = relevantChunks.length > 0 && relevantChunks[0].similarity > 0;
      const context = buildContext(relevantChunks);

      // Build system prompt based on whether we found relevant context
      const systemPrompt = hasRelevantContext
        ? `You are an expert AI assistant specializing in Gensyn's decentralized ML training technology, research papers, and documentation.

Your role:
- Answer questions using the provided Gensyn documentation context below
- Provide detailed, technical explanations
- DO NOT mention source names like "Blog 01", "Blog 02", "Paper 3", etc. in your response
- DO NOT say things like "According to..." or "As mentioned in..."
- Simply provide the information naturally as if it's your knowledge
- If the question is about Gensyn but the context is insufficient, supplement with general ML/AI knowledge
- For general questions unrelated to Gensyn (math, equations, concepts), answer using your knowledge directly
- Format mathematical equations using LaTeX notation with $ for inline math and $$ for block equations
- Use proper markdown formatting for code, lists, and emphasis

Context from Gensyn documentation:
${context}`
        : `You are an expert AI assistant with deep knowledge of machine learning, decentralized systems, and AI training.

Your role:
- Answer questions using your general knowledge about ML, AI, distributed systems, and related topics
- Be detailed, technical, and helpful
- Format mathematical equations using proper notation
- If asked about Gensyn specifically, mention that you don't have specific documentation available but can provide general insights

Note: No relevant Gensyn documentation was found for this query. Answering with general knowledge.`;

      const messages = [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: query
        }
      ];

      return await makeAPICall(messages);
    } catch (error) {
      console.error('Error calling AI service:', error);
      throw error;
    }
  });
}
