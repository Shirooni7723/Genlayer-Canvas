import React from 'react';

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

function Dock({ onCreateContract }) {
  return (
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
  );
}

export default Dock;
