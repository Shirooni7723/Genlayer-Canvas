// src/utils/aiService.js
import { searchByKeywords, buildContext } from './searchDocs';

const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Send a message to AI with conversation history
 * @param {Array} conversationHistory - Array of previous messages
 * @param {string} newMessage - The new user message
 * @returns {Promise<string>} - AI response
 */
export async function sendMessageToAI(conversationHistory, newMessage) {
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
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling AI service:', error);
    throw error;
  }
}

/**
 * Get an answer from AI for a single query (no conversation history)
 * @param {string} query - The user's question
 * @returns {Promise<string>} - AI response
 */
export async function getAnswerFromAI(query) {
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
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('Error calling AI service:', error);
    throw error;
  }
}
