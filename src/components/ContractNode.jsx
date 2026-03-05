// src/components/ContractNode.jsx
import React, { useState, useRef } from 'react';
import { Handle, Position } from '@xyflow/react';

const CONTRACT_EXAMPLES = [
  {
    id: 'simple-storage',
    name: 'Simple Storage',
    description: 'Basic read/write storage contract',
    code: `from backend.node.genvm.icontract import IContract
from backend.node.genvm.equivalence_principle import EquivalencePrinciple

class SimpleStorage(IContract):
    def __init__(self, initial_value: str):
        self.storage = initial_value

    def get_storage(self) -> str:
        return self.storage

    def update_storage(self, new_value: str):
        self.storage = new_value`,
  },
  {
    id: 'token-balance',
    name: 'LLM ERC20 Token',
    description: 'AI-enhanced token with mint & transfer',
    code: `from backend.node.genvm.icontract import IContract
from backend.node.genvm.equivalence_principle import EquivalencePrinciple

class LlmErc20(IContract):
    def __init__(self):
        self.balances = {}
        self.total_supply = 0

    def mint(self, to: str, amount: int):
        if to not in self.balances:
            self.balances[to] = 0
        self.balances[to] += amount
        self.total_supply += amount

    def transfer(self, from_addr: str, to: str, amount: int):
        if self.balances.get(from_addr, 0) < amount:
            raise Exception("Insufficient balance")
        self.balances[from_addr] -= amount
        if to not in self.balances:
            self.balances[to] = 0
        self.balances[to] += amount

    def get_balance_of(self, addr: str) -> int:
        return self.balances.get(addr, 0)

    def get_balances(self) -> dict:
        return self.balances`,
  },
  {
    id: 'prediction-market',
    name: 'Prediction Market',
    description: 'AI-powered outcome resolution',
    code: `from backend.node.genvm.icontract import IContract
from backend.node.genvm.equivalence_principle import EquivalencePrinciple

class PredictionMarket(IContract):
    def __init__(self, question: str):
        self.question = question
        self.bets = {"yes": {}, "no": {}}
        self.resolved = False
        self.outcome = None

    def place_bet(self, user: str, side: str, amount: int):
        if self.resolved:
            raise Exception("Market already resolved")
        if side not in ["yes", "no"]:
            raise Exception("Side must be 'yes' or 'no'")
        if user not in self.bets[side]:
            self.bets[side][user] = 0
        self.bets[side][user] += amount

    async def resolve(self):
        # AI validators evaluate the real-world outcome
        result = await EquivalencePrinciple(
            result=self._check_outcome(),
            principle="The outcome should reflect the real"
                      " world state of the prediction",
            comparative=True
        )
        self.outcome = result
        self.resolved = True

    def _check_outcome(self) -> str:
        # Validators use AI to determine the answer
        return f"Evaluating: {self.question}"

    def get_status(self) -> dict:
        return {
            "question": self.question,
            "resolved": self.resolved,
            "outcome": self.outcome
        }`,
  },
  {
    id: 'web-oracle',
    name: 'Web Oracle',
    description: 'Contract that reads live web data',
    code: `from backend.node.genvm.icontract import IContract
from backend.node.genvm.equivalence_principle import EquivalencePrinciple
import requests

class WebOracle(IContract):
    def __init__(self, url: str):
        self.url = url
        self.last_result = None
        self.query_count = 0

    async def fetch_and_evaluate(self, prompt: str):
        """Fetch web data and use AI to evaluate it"""
        response = requests.get(self.url)
        web_data = response.text

        # AI validates the interpretation
        result = await EquivalencePrinciple(
            result=self._interpret(web_data, prompt),
            principle="Interpretation should accurately"
                      " reflect the web data content",
            comparative=True
        )
        self.last_result = result
        self.query_count += 1
        return result

    def _interpret(self, data: str, prompt: str) -> str:
        # AI interprets the fetched data 
        return f"Based on data from {self.url}: {prompt}"

    def get_last_result(self) -> str:
        return self.last_result

    def get_query_count(self) -> int:
        return self.query_count`,
  },
];

function ContractNode({ data }) {
  const [selectedContract, setSelectedContract] = useState(null);
  const [copied, setCopied] = useState(false);
  const codeRef = useRef(null);

  const handleCopy = () => {
    if (selectedContract) {
      navigator.clipboard.writeText(selectedContract.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleAskAbout = () => {
    if (selectedContract && data.onAskAboutContract) {
      data.onAskAboutContract(
        `Explain this GenLayer Intelligent Contract:\n\`\`\`python\n${selectedContract.code}\n\`\`\``
      );
    }
  };

  return (
    <div className="relative rounded-lg shadow-xl w-96 border bg-[#f5f5f5] border-[#e0e0e0]">
      <Handle type="target" position={Position.Top} className="w-3 h-3" />

      {/* Header */}
      <div className="p-4 border-b border-[#e0e0e0]">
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
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-black">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 2v6h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M10 13l-2 2 2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M14 13l2 2-2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="text-sm font-medium flex-1 text-black">Intelligent Contracts</span>
          <button
            onClick={() => data.onDelete?.()}
            className="text-xs px-1.5 py-1 rounded nodrag transition-colors ml-auto bg-[#e0e0e0] text-gray-500 hover:text-black"
            title="Delete node"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Contract Selector */}
      <div className="p-3 nodrag nowheel" style={{ maxHeight: '450px', overflowY: 'auto', scrollbarWidth: 'none' }}>
        {!selectedContract ? (
          <div className="space-y-2">
            <p className="text-xs text-gray-400 mb-3">Select a contract template to explore:</p>
            {CONTRACT_EXAMPLES.map((contract) => (
              <button
                key={contract.id}
                onClick={() => setSelectedContract(contract)}
                className="w-full text-left p-3 rounded-lg border border-[#e0e0e0] hover:border-black/30 hover:bg-black/5 transition-all duration-200"
              >
                <div className="text-sm font-medium text-black">{contract.name}</div>
                <div className="text-xs text-gray-400 mt-1">{contract.description}</div>
              </button>
            ))}
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-3">
              <button
                onClick={() => setSelectedContract(null)}
                className="text-xs text-gray-500 hover:text-black transition-colors flex items-center gap-1"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Back
              </button>
              <span className="text-xs font-medium text-black">{selectedContract.name}</span>
            </div>

            <div ref={codeRef} className="rounded-lg p-3 overflow-x-auto bg-white border border-[#e0e0e0]" style={{ maxHeight: '300px', overflowY: 'auto', scrollbarWidth: 'none' }}>
              <pre className="text-xs font-mono leading-relaxed">
                <code>
                  {selectedContract.code.split('\n').map((line, i) => (
                    <div key={i} className="flex">
                      <span className="text-gray-400 select-none w-6 text-right mr-3 flex-shrink-0">{i + 1}</span>
                      <span className="text-gray-800" dangerouslySetInnerHTML={{ __html: highlightPython(line) }} />
                    </div>
                  ))}
                </code>
              </pre>
            </div>

            <div className="flex gap-2 mt-3">
              <button
                onClick={handleCopy}
                className="flex-1 text-xs px-3 py-2 rounded-lg border border-[#e0e0e0] text-gray-600 hover:text-black hover:border-black/30 transition-all nodrag"
              >
                {copied ? '✓ Copied!' : 'Copy Code'}
              </button>
              <button
                onClick={handleAskAbout}
                className="flex-1 text-xs px-3 py-2 rounded-lg bg-black text-white hover:bg-gray-800 transition-all nodrag"
              >
                Ask AI About This
              </button>
            </div>
          </div>
        )}
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
}

// Simple Python syntax highlighter (monochrome)
function highlightPython(line) {
  const commentColor = '#9ca3af';
  const keywordWeight = 'font-weight:bold';
  
  return line
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/("[^"]*")/g, '<span style="opacity:0.7">$1</span>')
    .replace(/('[^']*')/g, '<span style="opacity:0.7">$1</span>')
    .replace(/(f"[^"]*")/g, '<span style="opacity:0.7">$1</span>')
    .replace(/(#.*)$/g, `<span style="color:${commentColor}">$1</span>`)
    .replace(/\b(class|def|async|await|from|import|return|if|else|elif|not|and|or|raise|for|in|True|False|None)\b/g, `<span style="${keywordWeight}">$1</span>`)
    .replace(/\b(self)\b/g, '<span style="opacity:0.6">$1</span>')
    .replace(/\b(str|int|dict|list|bool|float|Exception)\b/g, '<span style="text-decoration:underline">$1</span>')
    .replace(/\b(\d+)\b/g, `<span style="${keywordWeight}">$1</span>`);
}

export default ContractNode;
