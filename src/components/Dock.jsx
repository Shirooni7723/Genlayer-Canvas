import React, { useState, useRef, useEffect } from 'react';
import { setUserAPIKey, clearUserAPIKey, getAPIKey, isUserProvidedKey, hasAPIKey } from '../utils/aiService';

const DOCK_LINKS = [
  { label: 'Studio', url: 'https://studio.genlayer.com' },
  { label: 'Builders', url: 'https://points.genlayer.foundation' },
  { label: 'Docs', url: 'https://docs.genlayer.com' },
  { label: 'GitHub', url: 'https://github.com/yeagerai/genlayer-simulator' },
];

// Contract icon
function ContractIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M10 13l-2 2 2 2" />
      <path d="M14 13l2 2-2 2" />
    </svg>
  );
}

// Key icon
function KeyIcon({ active }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={active ? '#16a34a' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
    </svg>
  );
}

function Dock({ onCreateContract }) {
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [keyActive, setKeyActive] = useState(isUserProvidedKey());
  const [saved, setSaved] = useState(false);
  const panelRef = useRef(null);
  const buttonRef = useRef(null);

  // Close panel on outside click
  useEffect(() => {
    function handleClick(e) {
      if (
        showKeyPanel &&
        panelRef.current &&
        !panelRef.current.contains(e.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target)
      ) {
        setShowKeyPanel(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showKeyPanel]);

  // Load existing key into input when panel opens
  useEffect(() => {
    if (showKeyPanel && isUserProvidedKey()) {
      const key = getAPIKey();
      // Mask the key for display
      setKeyInput(key.slice(0, 8) + '...' + key.slice(-4));
    } else if (showKeyPanel) {
      setKeyInput('');
    }
  }, [showKeyPanel]);

  const handleSaveKey = () => {
    const trimmed = keyInput.trim();
    // Don't save masked keys
    if (!trimmed || trimmed.includes('...')) return;
    setUserAPIKey(trimmed);
    setKeyActive(true);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setShowKeyPanel(false);
    }, 1200);
  };

  const handleClearKey = () => {
    clearUserAPIKey();
    setKeyInput('');
    setKeyActive(false);
  };

  return (
    <div className="relative">
      {/* API Key Panel */}
      {showKeyPanel && (
        <div
          ref={panelRef}
          className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-80 bg-white/90 backdrop-blur-md rounded-lg shadow-xl border border-gray-200 p-4 z-50"
        >
          <div className="text-sm font-semibold text-black mb-1">OpenRouter API Key</div>
          <p className="text-xs text-gray-500 mb-3">
            Enter your own <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="underline hover:text-black">OpenRouter API key</a> to use the AI chat. Your key is stored locally in your browser and never sent to our servers.
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              onFocus={() => {
                // Clear masked display on focus so user can type fresh
                if (keyInput.includes('...')) setKeyInput('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveKey()}
              placeholder="sk-or-v1-..."
              className="flex-1 px-3 py-1.5 text-sm rounded-md border border-gray-300 bg-white text-black placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-black/20"
              autoComplete="off"
              spellCheck={false}
            />
            <button
              onClick={handleSaveKey}
              className="px-3 py-1.5 text-sm font-medium rounded-md bg-black text-white hover:bg-gray-800 transition-colors"
            >
              {saved ? 'Saved!' : 'Save'}
            </button>
          </div>
          {keyActive && (
            <button
              onClick={handleClearKey}
              className="mt-2 text-xs text-red-500 hover:text-red-700 transition-colors"
            >
              Remove custom key
            </button>
          )}
        </div>
      )}

      {/* Dock bar */}
      <div
        className="
          inline-flex rounded-lg overflow-hidden relative
          bg-white/70
          backdrop-blur-md
          shadow-lg shadow-black/10
          border border-gray-200
          transition-colors duration-500
        "
      >
        {/* API Key button */}
        <button
          ref={buttonRef}
          onClick={() => setShowKeyPanel(!showKeyPanel)}
          className={`
            px-4 py-2
            flex items-center gap-2
            text-sm font-medium
            bg-transparent
            hover:bg-black/5
            transition-colors duration-300
            focus:outline-none focus:ring-0
            border-r border-gray-200
            select-none
            ${keyActive ? 'text-green-600' : 'text-black'}
          `}
          title={keyActive ? 'Custom API key active' : 'Set your API key'}
        >
          <KeyIcon active={keyActive} />
          <span>{keyActive ? 'Key Active' : 'API Key'}</span>
        </button>

        {/* Links */}
        {DOCK_LINKS.map((link) => (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="
              px-4 py-2
              flex items-center gap-2
              text-black
              text-sm font-medium
              bg-transparent
              hover:bg-black/5
              transition-colors duration-300
              focus:outline-none focus:ring-0
              border-r border-gray-200
              select-none
            "
          >
            <span>{link.label}</span>
          </a>
        ))}

        {/* Contract Explorer button */}
        <button
          onClick={onCreateContract}
          className="
            px-4 py-2 rounded-r-lg
            flex items-center gap-2
            text-black
            text-sm font-medium
            bg-transparent
            hover:bg-black/5
            transition-colors duration-300
            focus:outline-none focus:ring-0
            select-none
          "
          aria-label="Contract Explorer"
        >
          <ContractIcon />
          <span>Contracts</span>
        </button>
      </div>
    </div>
  );
}

export default Dock;
