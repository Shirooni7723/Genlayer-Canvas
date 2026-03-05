// src/utils/aiService.js
import { searchByKeywords, buildContext } from './searchDocs';

// ── Provider definitions ──────────────────────────────────────────────
export const AI_PROVIDERS = {
  openrouter: {
    id: 'openrouter',
    name: 'OpenRouter',
    placeholder: 'sk-or-v1-...',
    keyUrl: 'https://openrouter.ai/keys',
    apiUrl: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'stepfun/step-3.5-flash:free',
    buildHeaders: (key) => ({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'GenLayer Canvas',
    }),
  },
  openai: {
    id: 'openai',
    name: 'OpenAI (GPT)',
    placeholder: 'sk-...',
    keyUrl: 'https://platform.openai.com/api-keys',
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    buildHeaders: (key) => ({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
    }),
  },
  claude: {
    id: 'claude',
    name: 'Claude',
    placeholder: 'sk-ant-...',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    apiUrl: 'https://api.anthropic.com/v1/messages',
    model: 'claude-sonnet-4-20250514',
    buildHeaders: (key) => ({
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    }),
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    placeholder: 'AIza...',
    keyUrl: 'https://aistudio.google.com/app/apikey',
    apiUrl: 'https://generativelanguage.googleapis.com/v1beta/models/',
    model: 'gemini-2.0-flash',
    buildHeaders: () => ({
      'Content-Type': 'application/json',
    }),
  },
};

// ── Storage keys ──────────────────────────────────────────────────────
const STORAGE_PROVIDER = 'genlayer_canvas_provider';
const STORAGE_KEY_PREFIX = 'genlayer_canvas_key_';
const ENV_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;

/**
 * Get / set the active provider id
 */
export function getActiveProviderId() {
  return localStorage.getItem(STORAGE_PROVIDER) || 'openrouter';
}
export function setActiveProviderId(id) {
  localStorage.setItem(STORAGE_PROVIDER, id);
}
export function getActiveProvider() {
  return AI_PROVIDERS[getActiveProviderId()] || AI_PROVIDERS.openrouter;
}

/**
 * Per-provider key management
 */
export function getProviderKey(providerId) {
  const stored = localStorage.getItem(STORAGE_KEY_PREFIX + providerId);
  if (stored && stored.trim()) return stored.trim();
  // Fallback: .env key only works for openrouter
  if (providerId === 'openrouter' && ENV_API_KEY && ENV_API_KEY !== 'your_openrouter_api_key_here') {
    return ENV_API_KEY;
  }
  return '';
}
export function setProviderKey(providerId, key) {
  if (key && key.trim()) {
    localStorage.setItem(STORAGE_KEY_PREFIX + providerId, key.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_PREFIX + providerId);
  }
}
export function clearProviderKey(providerId) {
  localStorage.removeItem(STORAGE_KEY_PREFIX + providerId);
}
export function hasProviderKey(providerId) {
  return !!getProviderKey(providerId || getActiveProviderId());
}
export function isUserStoredKey(providerId) {
  const stored = localStorage.getItem(STORAGE_KEY_PREFIX + (providerId || getActiveProviderId()));
  return !!(stored && stored.trim());
}

// Convenience aliases for active provider
export function getAPIKey() { return getProviderKey(getActiveProviderId()); }
export function hasAPIKey() { return hasProviderKey(getActiveProviderId()); }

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
 * Make API call — automatically adapts to the active provider
 */
async function makeAPICall(messages, maxTokens = 1024) {
  const provider = getActiveProvider();
  const apiKey = getProviderKey(provider.id);
  if (!apiKey) {
    throw new Error(`No API key configured for ${provider.name}. Click the key icon in the dock to enter your key.`);
  }

  // ── Claude uses a different request/response shape ──
  if (provider.id === 'claude') {
    const systemMsg = messages.find(m => m.role === 'system');
    const nonSystem = messages.filter(m => m.role !== 'system');
    const body = {
      model: provider.model,
      max_tokens: maxTokens,
      messages: nonSystem,
    };
    if (systemMsg) body.system = systemMsg.content;

    const response = await fetch(provider.apiUrl, {
      method: 'POST',
      headers: provider.buildHeaders(apiKey),
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Claude API Error:', errorText);
      throw new Error(`${response.status}`);
    }
    const data = await response.json();
    return data.content[0].text;
  }

  // ── Gemini uses a completely different format ──
  if (provider.id === 'gemini') {
    const systemMsg = messages.find(m => m.role === 'system');
    const nonSystem = messages.filter(m => m.role !== 'system');
    const contents = nonSystem.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    const body = { contents };
    if (systemMsg) {
      body.systemInstruction = { parts: [{ text: systemMsg.content }] };
    }
    body.generationConfig = { maxOutputTokens: maxTokens, temperature: 0.4 };

    const url = `${provider.apiUrl}${provider.model}:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: provider.buildHeaders(apiKey),
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API Error:', errorText);
      throw new Error(`${response.status}`);
    }
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
  }

  // ── OpenRouter / OpenAI (standard OpenAI-compatible format) ──
  const response = await fetch(provider.apiUrl, {
    method: 'POST',
    headers: provider.buildHeaders(apiKey),
    body: JSON.stringify({
      model: provider.model,
      messages: messages,
      temperature: 0.4,
      max_tokens: maxTokens,
    }),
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
