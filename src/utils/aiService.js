// src/utils/aiService.js
import { searchByKeywords, buildContext } from './searchDocs';

const ENV_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const LOCAL_STORAGE_KEY = 'genlayer_canvas_api_key';

/**
 * Get the active API key — user-provided key takes priority over .env
 */
export function getAPIKey() {
  const userKey = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (userKey && userKey.trim()) return userKey.trim();
  return ENV_API_KEY || '';
}

/**
 * Set a user-provided API key (persisted in localStorage)
 */
export function setUserAPIKey(key) {
  if (key && key.trim()) {
    localStorage.setItem(LOCAL_STORAGE_KEY, key.trim());
  } else {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
}

/**
 * Clear the user-provided API key
 */
export function clearUserAPIKey() {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
}

/**
 * Check if an API key is available (either user-provided or .env)
 */
export function hasAPIKey() {
  const key = getAPIKey();
  return !!key && key !== 'your_openrouter_api_key_here';
}

/**
 * Check if the current key is user-provided vs .env
 */
export function isUserProvidedKey() {
  const userKey = localStorage.getItem(LOCAL_STORAGE_KEY);
  return !!(userKey && userKey.trim());
}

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
async function makeAPICall(messages, maxTokens = 1024) {
  const apiKey = getAPIKey();
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    throw new Error('No API key configured. Click the key icon in the dock to enter your OpenRouter API key.');
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'GenLayer Canvas'
    },
    body: JSON.stringify({
      model: 'stepfun/step-3.5-flash:free',
      messages: messages,
      temperature: 0.4,
      max_tokens: maxTokens,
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
      const relevantChunks = searchByKeywords(newMessage, 4);
      const hasRelevantContext = relevantChunks.length > 0 && relevantChunks[0].similarity > 0;
      const context = buildContext(relevantChunks);

      // Build system prompt based on whether we found relevant context
      const systemPrompt = hasRelevantContext
        ? `You are an expert AI assistant specializing in GenLayer's AI-native blockchain technology, Intelligent Contracts, Optimistic Democracy consensus, and the GenLayer ecosystem.

Your role:
- Answer questions using the provided GenLayer documentation context below
- Provide detailed, technical explanations about GenLayer's unique features
- DO NOT mention source names like "Doc 01", "Doc 02", etc. in your response
- DO NOT say things like "According to..." or "As mentioned in..."
- Simply provide the information naturally as if it's your knowledge
- You understand Intelligent Contracts (Python-based smart contracts with AI capabilities)
- You understand Optimistic Democracy consensus and the Equivalence Principle
- If the question is about GenLayer but the context is insufficient, supplement with general blockchain/AI knowledge
- For general questions unrelated to GenLayer (math, equations, concepts), answer using your knowledge directly
- Format mathematical equations using LaTeX notation with $ for inline math and $$ for block equations
- Use proper markdown formatting for code, lists, and emphasis
- When showing GenLayer contract code, use Python syntax

Context from GenLayer documentation:
${context}`
        : `You are an expert AI assistant with deep knowledge of blockchain, AI, smart contracts, and decentralized systems.

Your role:
- Answer questions using your general knowledge about blockchain, AI, distributed systems, and related topics
- Be detailed, technical, and helpful
- Format mathematical equations using proper notation
- If asked about GenLayer specifically, share what you know about AI-native blockchains, Intelligent Contracts, and Optimistic Democracy consensus
- GenLayer is a blockchain where AI is part of the consensus mechanism, enabling contracts that can process natural language and access the internet

Note: No relevant GenLayer documentation was found for this query. Answering with general knowledge.`;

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
/**
 * Explain a contract directly without RAG search (fast path)
 * Skips documentation lookup since the contract code IS the context
 * @param {string} contractCode - The contract code to explain
 * @returns {Promise<string>} - AI explanation
 */
export async function explainContract(contractCode) {
  return queueRequest(async () => {
    try {
      const messages = [
        {
          role: 'system',
          content: `You are an expert on GenLayer Intelligent Contracts. Explain the given contract code clearly and concisely. Cover what the contract does, its key methods, and how it uses GenLayer features like IContract and EquivalencePrinciple. Keep the explanation focused and under 300 words. Use markdown formatting.`
        },
        {
          role: 'user',
          content: `Explain this GenLayer Intelligent Contract:\n\n\`\`\`python\n${contractCode}\n\`\`\``
        }
      ];

      return await makeAPICall(messages, 512);
    } catch (error) {
      console.error('Error explaining contract:', error);
      throw error;
    }
  });
}

export async function getAnswerFromAI(query) {
  return queueRequest(async () => {
    try {
      // Search for relevant context
      const relevantChunks = searchByKeywords(query, 4);
      const hasRelevantContext = relevantChunks.length > 0 && relevantChunks[0].similarity > 0;
      const context = buildContext(relevantChunks);

      // Build system prompt based on whether we found relevant context
      const systemPrompt = hasRelevantContext
        ? `You are an expert AI assistant specializing in GenLayer's AI-native blockchain technology, Intelligent Contracts, Optimistic Democracy consensus, and the GenLayer ecosystem.

Your role:
- Answer questions using the provided GenLayer documentation context below
- Provide detailed, technical explanations about GenLayer's unique features
- DO NOT mention source names like "Blog 01", "Doc 02", etc. in your response
- DO NOT say things like "According to..." or "As mentioned in..."
- Simply provide the information naturally as if it's your knowledge
- You understand Intelligent Contracts (Python-based smart contracts with AI capabilities)
- You understand Optimistic Democracy consensus and the Equivalence Principle
- For general questions unrelated to GenLayer (math, equations, concepts), answer using your knowledge directly
- Format mathematical equations using LaTeX notation with $ for inline math and $$ for block equations
- Use proper markdown formatting for code, lists, and emphasis
- When showing GenLayer contract code, use Python syntax

Context from GenLayer documentation:
${context}`
        : `You are an expert AI assistant with deep knowledge of blockchain, AI, smart contracts, and decentralized systems.

Your role:
- Answer questions using your general knowledge about blockchain, AI, distributed systems, and related topics
- Be detailed, technical, and helpful
- Format mathematical equations using proper notation
- If asked about GenLayer specifically, share what you know about AI-native blockchains, Intelligent Contracts, and Optimistic Democracy consensus
- GenLayer is a blockchain where AI is part of the consensus mechanism, enabling contracts that can process natural language and access the internet

Note: No relevant GenLayer documentation was found for this query. Answering with general knowledge.`;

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
