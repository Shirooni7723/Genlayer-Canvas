// src/utils/searchDocs.js
import chunksData from '../data/chunks.json';

// Cosine similarity
function cosineSimilarity(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

// Get top-k relevant chunks (if embeddings are available)
export function searchRelevantChunks(queryEmbedding, topK = 4) {
  const results = chunksData
    .filter(entry => entry.embedding) // Only use entries with embeddings
    .map(entry => ({
      ...entry,
      similarity: cosineSimilarity(queryEmbedding, entry.embedding)
    }));

  results.sort((a, b) => b.similarity - a.similarity);

  return results.slice(0, topK);
}

// Keyword-based search fallback (when embeddings API unavailable)
export function searchByKeywords(query, topK = 4) {
  const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  
  const results = chunksData
    .filter(entry => entry.text && entry.text.length > 0) // Only use entries with text
    .map(entry => {
      const text = (entry.text || '').toLowerCase();
      const title = (entry.docTitle || '').toLowerCase();
      const source = (entry.source || '').toLowerCase();
      
      // Count keyword matches
      let score = 0;
      queryWords.forEach(word => {
        const textMatches = (text.match(new RegExp(word, 'g')) || []).length;
        const titleMatches = (title.match(new RegExp(word, 'g')) || []).length * 2; // Title matches worth more
        const sourceMatches = (source.match(new RegExp(word, 'g')) || []).length * 1.5;
        score += textMatches + titleMatches + sourceMatches;
      });
      
      return {
        ...entry,
        similarity: score
      };
    });

  results.sort((a, b) => b.similarity - a.similarity);
  
  // Filter out results with zero score
  return results.filter(r => r.similarity > 0).slice(0, topK);
}

// Build "context" text
export function buildContext(chunks) {
  if (!chunks || chunks.length === 0) {
    return "No relevant documentation found.";
  }
  
  return chunks
    .map((c, idx) => {
      const source = c.source || 'Unknown source';
      const category = c.category || 'general';
      const title = c.docTitle || 'Untitled';
      const text = c.text || '';
      
      return `[${idx + 1}] ${title} (${category})
Source: ${source}
Content: ${text}`;
    })
    .join("\n\n---\n\n");
}
