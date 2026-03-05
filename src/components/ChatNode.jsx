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
  const textareaRef = useRef(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(scrollHeight, 120)}px`;
    }
  }, [input]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (input.trim() && !data.isLoading) {
      data.onSendMessage(input);
      setInput('');
      setSelectedText('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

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

  const handleCreateNodeFromSelection = () => {
    data.onHighlightReply(selectedText);
    setSelectedText('');
    setSelectionPosition(null);
    window.getSelection()?.removeAllRanges();
  };

  return (
    <div 
      className={`relative rounded-lg shadow-xl w-80 border bg-[#f5f5f5] border-[#e0e0e0] ${
        data.isSelectedForMerge ? 'border-black border-2' : ''
      } ${data.isMergeMode ? 'cursor-pointer' : ''}`}
    >
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      
      {/* Node Header */}
      <div className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="cursor-move hover:opacity-70 p-1 rounded" style={{ cursor: 'move' }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="4" cy="4" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="4" cy="8" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="4" cy="12" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="8" cy="4" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="8" cy="8" r="1.5" fill="currentColor" className="text-gray-400"/>
                <circle cx="8" cy="12" r="1.5" fill="currentColor" className="text-gray-400"/>
              </svg>
            </div>
            <span className="text-sm font-medium nodrag text-black">GenLayer Chat</span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => data.onMerge()}
              className={`text-xs px-2 py-1 rounded nodrag transition-colors ${
                data.isMergeMode 
                  ? 'bg-black text-white'
                  : 'bg-[#e0e0e0] text-gray-600 hover:text-black'
              }`}
            >
              {data.isMergeMode ? 'Merging...' : 'Merge'}
            </button>
            <button
              onClick={() => data.onDelete?.()}
              className="text-xs px-1.5 py-1 rounded nodrag transition-colors bg-[#e0e0e0] text-gray-500 hover:text-black"
              title="Delete node"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={messagesRef}
        className="p-6 max-h-[400px] overflow-y-auto scrollbar-hide nowheel nodrag"
        onMouseUp={handleTextSelection}
        onMouseDown={(e) => e.stopPropagation()}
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
            <div key={idx} className="mb-6 last:mb-0" data-message={msg.content}>
              {msg.isMergeMarker ? (
                <div className="text-center text-sm py-2 border-t border-b text-gray-500 border-gray-300">
                  {msg.content}
                </div>
              ) : msg.isContext ? (
                <div className="rounded p-3 text-sm mb-2 border bg-black/5 border-black/10 text-gray-700">
                  {msg.content}
                </div>
              ) : (
                <>
                  <div className="text-xs font-medium mb-2 text-gray-400">
                    {msg.role === 'user' ? 'You' : 'AI'}
                  </div>
                  <div 
                    className="leading-relaxed select-text markdown-content text-gray-800"
                    style={{ userSelect: 'text', cursor: 'text' }}
                  >
                    <ReactMarkdown
                      remarkPlugins={[remarkMath, remarkGfm]}
                      rehypePlugins={[rehypeKatex]}
                      components={{
                        a: (props) => (
                          <a {...props} className="underline text-black hover:text-gray-600" target="_blank" rel="noopener noreferrer" />
                        ),
                        code: ({inline, ...props}) => (
                          inline 
                            ? <code className="px-1.5 py-0.5 rounded text-sm font-mono bg-black/10 text-gray-800" {...props} />
                            : <code className="block p-3 rounded text-sm font-mono overflow-x-auto bg-black/5" {...props} />
                        ),
                        h1: (props) => <h1 className="text-xl font-bold mb-3 mt-4 first:mt-0" {...props} />,
                        h2: (props) => <h2 className="text-lg font-bold mb-2 mt-4 first:mt-0" {...props} />,
                        h3: (props) => <h3 className="text-base font-semibold mb-2 mt-3 first:mt-0" {...props} />,
                        ul: (props) => <ul className="list-disc ml-5 mb-2 space-y-1" {...props} />,
                        ol: (props) => <ol className="list-decimal ml-5 mb-2 space-y-1" {...props} />,
                        li: (props) => <li className="mb-1" {...props} />,
                        p: (props) => <p className="mb-2" {...props} />,
                        blockquote: (props) => (
                          <blockquote className="border-l-4 border-gray-300 pl-4 italic my-2" {...props} />
                        ),
                        strong: (props) => <strong className="font-semibold" {...props} />,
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

        {data.isLoading && (
          <div className="flex items-center gap-2 mt-4 text-gray-500">
            <div className="w-4 h-4 border-2 border-gray-500 border-t-transparent rounded-full animate-spin"></div>
            AI is thinking...
          </div>
        )}
      </div>

      {/* Selection popup button */}
      {selectedText && selectionPosition && (
        <div 
          className="absolute z-50"
          style={{ top: `${selectionPosition.top}px`, right: '-50px', pointerEvents: 'auto' }}
        >
          <button
            onClick={handleCreateNodeFromSelection}
            onMouseDown={(e) => e.stopPropagation()}
            className="rounded-full w-10 h-10 shadow-lg transition-all duration-200 flex items-center justify-center nodrag bg-black text-white"
            style={{ boxShadow: '0 10px 15px -3px rgba(0,0,0,0.2)' }}
            title="Create new node with this context"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      )}

      {/* Input Area */}
      <div className="p-3 nodrag" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex flex-col rounded-xl border border-[#e0e0e0] bg-white p-2 shadow-sm">
          <div className="relative flex w-full items-end">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about GenLayer..."
              disabled={data.isLoading}
              className="w-full min-h-[36px] max-h-[120px] resize-none border-none bg-transparent text-black text-sm placeholder-gray-400 focus:outline-none disabled:opacity-50 pr-2 leading-relaxed nowheel"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            />
          </div>

          {/* Send Button */}
          <div className="flex items-center justify-end mt-1.5">
            <button
              onClick={handleSubmit}
              disabled={!input.trim() && !data.isLoading}
              className="flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 nodrag"
              style={{
                backgroundColor: input.trim() ? '#000000' : 'rgba(156, 163, 175, 0.3)',
                color: input.trim() ? '#ffffff' : '#9ca3af',
                cursor: input.trim() ? 'pointer' : 'default',
                transform: input.trim() ? 'scale(1)' : 'scale(0.9)',
                boxShadow: input.trim() ? '0 0 12px rgba(0,0,0,0.15)' : 'none',
              }}
              title="Send message"
            >
              {/* Arrow Up — clean send icon */}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 19V5M5 12L12 5L19 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
}

export default ChatNode;
