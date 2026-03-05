# GenLayer Canvas

**The definitive AI-powered workspace for the GenLayer ecosystem.**

GenLayer Canvas is a spatial intelligence platform that merges retrieval-augmented generation with an infinite node-based canvas. It is purpose-built for developers, researchers, and builders working within the GenLayer blockchain -- providing real-time access to GenLayer documentation, Intelligent Contract templates, and multi-threaded AI conversations, all operating inside a single, zero-distraction interface.

This is not a wrapper around a chatbot. This is a fully engineered research environment where every conversation exists as a node on a spatial canvas, every response is grounded in GenLayer's own knowledge base before falling back to general AI reasoning, and every interaction can branch, merge, and evolve into deeper threads of inquiry.

---

## Why GenLayer Canvas Exists

Large language models hallucinate. Documentation gets buried. Context gets lost across tabs. GenLayer Canvas solves all three problems simultaneously.

The system implements a retrieval-augmented generation pipeline that searches a curated GenLayer knowledge base first, injects the highest-relevance documentation chunks as context, and only then sends the enriched prompt to the language model. The result: every answer about Intelligent Contracts, Optimistic Democracy consensus, the Equivalence Principle, validator economics, or the GenLayer simulator is sourced from real documentation -- not fabricated.

Conversations are not confined to a single linear thread. They live as independent, draggable nodes on an infinite canvas powered by React Flow. Select any fragment of text inside a response to spawn a branching conversation. Merge two separate threads into one. Delete what you do not need. The canvas becomes a living, evolving map of your research.

---

## Core Capabilities

### Retrieval-Augmented AI Pipeline
Every user query passes through a keyword-based relevance engine that scores and retrieves the most pertinent chunks from a 23-piece curated GenLayer knowledge base. Matched documentation is injected directly into the system prompt before the language model generates a response. When no documentation matches, the model falls back to general knowledge while maintaining its GenLayer-expert persona.

### Infinite Spatial Canvas
Conversations are rendered as fully interactive nodes on a pannable, zoomable canvas. Each node maintains its own independent message history, scroll state, and context window. Nodes can be repositioned freely, connected with edges, branched from selected text, or merged together to consolidate threads.

### Intelligent Contract Explorer
A built-in contract browser ships with production-grade GenLayer contract templates:

- **Simple Storage** -- fundamental state management patterns
- **LLM-Powered ERC20** -- token contracts enhanced with language model logic
- **Prediction Market** -- decentralized prediction markets with AI resolution
- **Web Oracle** -- contracts that fetch and process external web data

Every contract is rendered with full Python syntax highlighting and is ready to read, study, and deploy.

### Interface
A monochrome black-and-white design system with an interactive particle field background, dock-based navigation, and full keyboard shortcut support. No gradients. No decorative elements. No visual noise. Pure function.

---

## Architecture

```
src/
  components/
    Canvas.jsx            -- Spatial canvas engine, node/edge lifecycle, interactions
    ChatNode.jsx          -- AI chat nodes with RAG, markdown, LaTeX, branching
    ContractNode.jsx      -- Contract explorer with syntax highlighting
    Dock.jsx              -- Navigation dock with ecosystem links
    LoadingScreen.jsx     -- Animated overlay loading system
    Particles.jsx         -- Interactive particle field engine
  utils/
    aiService.js          -- OpenRouter integration, rate limiting, retry logic
    searchDocs.js         -- Keyword relevance search against knowledge base
  data/
    chunks.json           -- 23 curated GenLayer knowledge chunks
    docs.json             -- Extended documentation corpus
```

---

## Stack

| Layer         | Technology                                               |
|---------------|----------------------------------------------------------|
| Runtime       | React 19, Vite 7                                         |
| Canvas Engine | React Flow via @xyflow/react                             |
| Styling       | Tailwind CSS 3.4                                         |
| AI Backend    | OpenRouter API with configurable model routing            |
| RAG Pipeline  | Custom keyword relevance search over curated chunk store  |
| Rendering     | react-markdown, remark-gfm, remark-math, rehype-katex    |
| Math          | KaTeX                                                    |

---

## Getting Started

### Requirements

- Node.js 16+
- An OpenRouter API key -- obtain one at [openrouter.ai](https://openrouter.ai)

### Installation

```bash
git clone https://github.com/Shirooni7723/Genlayer-Canvas.git
cd Genlayer-Canvas

npm install

cp .env.example .env
```

Open the `.env` file and insert your OpenRouter API key:

```
VITE_OPENROUTER_API_KEY=your_key_here
```

### Development

```bash
npm run dev
```

### Production

```bash
npm run build
npm run preview
```

---

## How the RAG Pipeline Works

1. A query enters through any chat node on the canvas.
2. The search engine scans the GenLayer knowledge base using keyword matching and relevance scoring against 23 curated documentation chunks.
3. The top-matching chunks are injected into the system prompt as grounding context.
4. The enriched prompt is sent to the language model via OpenRouter.
5. The model generates a response that is anchored in GenLayer documentation. If no chunks match, general knowledge is used with the GenLayer-expert persona intact.

All responses render full Markdown, fenced code blocks with syntax highlighting, and LaTeX mathematics via KaTeX.

---

## Canvas Controls

| Action                        | Method                                          |
|-------------------------------|-------------------------------------------------|
| Create new chat node          | Ctrl/Cmd + Click on empty canvas                |
| Open contract explorer        | Click "Contracts" in the dock                   |
| Branch from selected text     | Select any text inside a response               |
| Merge two conversations       | Click "Merge", then select two nodes            |
| Delete a node                 | Click the delete button on any node             |
| Navigate the ecosystem        | Use dock links: Studio, Builders, Docs, GitHub  |
| View keyboard shortcuts       | Click the "?" button                            |

---

## Security

- API keys are stored in environment variables exclusively and are never committed to version control.
- The `.env.example` file ships with placeholder values only.
- Console output is suppressed in production builds.
- All production bundles are minified and optimized.
- Content security headers are applied in the HTML entry point.

---

## Project Structure

```
genlayer-canvas/
  public/
    logo.png              -- Application logo
  src/
    App.jsx               -- Root application component
    main.jsx              -- Entry point with environment guards
    index.css             -- Global styles and Tailwind directives
    components/           -- All UI components
    utils/                -- AI service and search utilities
    data/                 -- Knowledge base and documentation
  index.html              -- HTML shell with security headers
  vite.config.js          -- Vite build configuration
  tailwind.config.js      -- Tailwind theme configuration
  .env.example            -- Environment variable template
```

---

## License

This project is built for the GenLayer ecosystem.

---

Built with precision. Engineered for depth. Designed for builders who demand more than a chat window.
