# GenLayer Canvas

An interactive AI-powered knowledge canvas for exploring GenLayer's AI-native blockchain ecosystem. Features Intelligent Contract exploration, RAG-powered documentation search, and an infinite canvas for branching AI conversations.

## ✨ Features

- 🤖 **Hybrid RAG System** - Searches GenLayer documentation first, falls back to AI knowledge
- 🎨 **Interactive Canvas** - Create, connect, and merge chat nodes
- 📜 **Intelligent Contract Explorer** - Browse, read, and copy GenLayer contract templates with syntax highlighting
- 🔗 **Quick Links** - One-click access to Studio, Builder Program, Docs, and GitHub
- ✍️ **Text Highlighting** - Select text to create new contextual chat nodes
- 📐 **Math Rendering** - Beautiful LaTeX/KaTeX equation display
- 🔗 **Markdown Support** - Full markdown with links, code blocks, and formatting
- 🎬 **Loading Animation** - Smooth loading screen experience

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn
- OpenRouter API key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-repo/GenLayer-Canvas.git
   cd GenLayer-Canvas
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your OpenRouter API key:
   ```
   VITE_OPENROUTER_API_KEY=your_api_key_here
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Build for production**
   ```bash
   npm run build
   ```

## 🎯 Usage

- **Ask Questions** - Type in the chat box to query GenLayer documentation
- **Create Chat Nodes** - Press `Ctrl/Cmd + Click` on canvas to add new chat nodes
- **Contract Explorer** - Click "Contract Explorer" button to add a contract browser node
- **Highlight & Branch** - Select text in any message to create a new node with that context
- **Merge Conversations** - Click "Merge" button to combine two chat node conversations
- **Quick Links** - Use top-bar links to access Studio, Builder Program, Docs, GitHub
- **Navigate Canvas** - Drag nodes, zoom with scroll, pan by dragging canvas

## 🛠️ Tech Stack

- **Frontend**: React 19 + Vite
- **Styling**: Tailwind CSS
- **Canvas**: React Flow (xyflow)
- **AI**: DeepSeek via OpenRouter
- **Markdown**: react-markdown + remark/rehype plugins
- **Math**: KaTeX

## 📁 Project Structure

```
src/
├── components/
│   ├── Canvas.jsx           # Main canvas with node management
│   ├── ChatNode.jsx         # AI chat node component
│   ├── ContractNode.jsx     # Intelligent Contract explorer node
│   ├── LoadingScreen.jsx    # Animated loading screen
│   └── DocumentUpload.jsx   # Document upload interface
├── utils/
│   ├── aiService.js         # AI API integration with GenLayer expertise
│   └── searchDocs.js        # RAG search functionality
├── data/
│   ├── chunks.json          # GenLayer knowledge base chunks
│   ├── docs.json            # Original documentation
│   └── embeddings.json      # Vector embeddings (optional)
└── styles/
```

## 🔐 Security

- API keys stored in environment variables (never committed)
- Console logs disabled in production builds
- Code minified and obfuscated when built

## 📝 License

Private Repository - All Rights Reserved

## 🤝 Contributing

This is a private project. Contact the repository owner for access.
