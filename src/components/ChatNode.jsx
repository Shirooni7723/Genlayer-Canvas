import React, { useState, useRef, useEffect } from 'react';
import { Handle, Position } from '@xyflow/react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

function ChatNode({ data }) {
  const [input, setInput] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [selectionPosition, setSelectionPosition] = useState(null);
  const messagesRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !data.isLoading) {
      data.onSendMessage(input);
      setInput('');
      setSelectedText('');
    }
  };

  // Handle text selection
  const handleTextSelection = () => {
    const selection = window.getSelection();
    const text = selection.toString().trim();
    
    if (text && messagesRef.current?.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const containerRect = messagesRef.current.getBoundingClientRect();
      setSelectedText(text);
      setSelectionPosition({
        top: rect.bottom - containerRect.top + messagesRef.current.scrollTop,
        left: rect.left - containerRect.left + (rect.width / 2),
      });
    } else {
      setSelectedText('');
      setSelectionPosition(null);
    }
  };

  // Handle click outside to clear selection
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (messagesRef.current && !messagesRef.current.contains(e.target)) {
        setSelectedText('');
        setSelectionPosition(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle creating new node from selection
  const handleCreateNodeFromSelection = () => {
    data.onHighlightReply(selectedText);
    setSelectedText('');
    setSelectionPosition(null);
    window.getSelection()?.removeAllRanges();
  };



  return (
    <div 
      className={`relative bg-dark-card border rounded-lg shadow-xl w-80 ${
        data.isSelectedForMerge ? 'border-blue-500 border-2' : 'border-dark-border'
      } ${data.isMergeMode ? 'cursor-pointer' : ''}`}
    >
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      
      {/* Node Header */}
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Drag Handle Icon */}
            <div className="cursor-move hover:bg-gray-700 p-1 rounded" style={{ cursor: 'move' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="4" cy="4" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="4" cy="8" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="4" cy="12" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="8" cy="4" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="8" cy="8" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="8" cy="12" r="1.5" fill="currentColor" className="text-gray-400"/>
              </svg>
            </div>
            <span className="text-sm font-medium nodrag" style={{ color: '#fad7d1' }}>Gensyn Chat</span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => data.onMerge()}
              className={`text-xs px-2 py-1 rounded nodrag ${
                data.isMergeMode 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-dark-bg text-gray-400 hover:text-gray-300'
              }`}
            >
              {data.isMergeMode ? 'Merging...' : 'Merge'}
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={messagesRef}
        className="p-6 max-h-[400px] overflow-y-auto scrollbar-hide nowheel nodrag"
        onMouseUp={handleTextSelection}
        onMouseDown={(e) => {
          // Prevent drag when clicking on text
          e.stopPropagation();
        }}
        style={{
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          userSelect: 'text',
          WebkitUserSelect: 'text',
          MozUserSelect: 'text',
          msUserSelect: 'text',
        }}
      >
        {data.messages && data.messages.length > 0 ? (
          data.messages.map((msg, idx) => (
            <div 
              key={idx} 
              className="mb-6 last:mb-0"
              data-message={msg.content}
            >
              {msg.isMergeMarker ? (
                <div className="text-center text-blue-400 text-sm py-2 border-t border-b border-blue-900">
                  {msg.content}
                </div>
              ) : msg.isContext ? (
                <div className="bg-blue-900/30 border border-blue-800 rounded p-3 text-sm text-blue-300 mb-2">
                  {msg.content}
                </div>
              ) : (
                <>
                  <div className="text-xs font-medium text-gray-500 mb-2">
                    {msg.role === 'user' ? 'You' : 'AI'}
                  </div>
                  <div 
                    className="text-gray-200 leading-relaxed select-text markdown-content"
                    style={{ userSelect: 'text', cursor: 'text' }}
                  >
                    <ReactMarkdown
                      remarkPlugins={[remarkMath, remarkGfm]}
                      rehypePlugins={[rehypeKatex]}
                      components={{
                        // Style links
                        a: (props) => (
                          <a 
                            {...props} 
                            className="text-blue-400 hover:text-blue-300 underline" 
                            target="_blank" 
                            rel="noopener noreferrer"
                          />
                        ),
                        // Style code blocks
                        code: ({inline, ...props}) => (
                          inline 
                            ? <code className="bg-gray-800 px-1.5 py-0.5 rounded text-sm font-mono text-blue-300" {...props} />
                            : <code className="block bg-gray-800 p-3 rounded text-sm font-mono overflow-x-auto" {...props} />
                        ),
                        // Style headings
                        h1: (props) => <h1 className="text-xl font-bold mb-3 mt-4 first:mt-0" {...props} />,
                        h2: (props) => <h2 className="text-lg font-bold mb-2 mt-4 first:mt-0" {...props} />,
                        h3: (props) => <h3 className="text-base font-semibold mb-2 mt-3 first:mt-0" {...props} />,
                        // Style lists
                        ul: (props) => <ul className="list-disc ml-5 mb-2 space-y-1" {...props} />,
                        ol: (props) => <ol className="list-decimal ml-5 mb-2 space-y-1" {...props} />,
                        li: (props) => <li className="mb-1" {...props} />,
                        // Style paragraphs
                        p: (props) => <p className="mb-2" {...props} />,
                        // Style blockquotes
                        blockquote: (props) => (
                          <blockquote className="border-l-4 border-gray-600 pl-4 italic my-2" {...props} />
                        ),
                        // Style strong/bold
                        strong: (props) => <strong className="font-semibold" {...props} />,
                        // Style emphasis/italic
                        em: (props) => <em className="italic" {...props} />,
                      }}
                    >
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                </>
              )}
            </div>
          ))
        ) : null}

        {/* Loading indicator */}
        {data.isLoading && (
          <div className="flex items-center gap-2 text-gray-400 mt-4">
            <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            AI is thinking...
          </div>
        )}
      </div>

      {/* Selection popup button */}
      {selectedText && selectionPosition && (
        <div 
          className="absolute z-50"
          style={{
            top: `${selectionPosition.top}px`,
            right: '-50px',
            pointerEvents: 'auto',
          }}
        >
          <button
            onClick={handleCreateNodeFromSelection}
            onMouseDown={(e) => e.stopPropagation()}
            className="text-white rounded-full w-10 h-10 shadow-lg transition-all duration-200 flex items-center justify-center nodrag"
            style={{ 
              backgroundColor: '#fad7d1',
              boxShadow: '0 10px 15px -3px rgba(250, 215, 209, 0.3), 0 4px 6px -2px rgba(250, 215, 209, 0.2)'
            }}
            title="Create new node with this context"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      )}

      {/* Input Area */}
      <div 
        className="p-4 nodrag"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about gensyn"
            disabled={data.isLoading}
            className="w-full bg-transparent border-none text-white placeholder-gray-500 focus:outline-none disabled:opacity-50 text-sm"
          />
        </form>
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
}

export default ChatNode;