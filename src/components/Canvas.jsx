import React, { useState, useCallback, useRef } from 'react';
import {
  ReactFlow,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ChatNode from './ChatNode';
import ContractNode from './ContractNode';
import Dock from './Dock';
import Particles from './Particles';
import { sendMessageToAI } from '../utils/aiService';

const nodeTypes = { chatNode: ChatNode, contractNode: ContractNode };

const initialNodes = [
  {
    id: '1',
    type: 'chatNode',
    position: { x: 400, y: 200 },
    data: { messages: [], isLoading: false },
  },
];

function Canvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [mergeMode, setMergeMode] = useState(null);
  const [mergeSelected, setMergeSelected] = useState([]);
  const nodeIdCounter = useRef(2);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const getNextNodeId = () => {
    const id = String(nodeIdCounter.current);
    nodeIdCounter.current += 1;
    return id;
  };

  // Send message in a chat node
  const handleSendMessage = useCallback(async (nodeId, message) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === nodeId) {
          return {
            ...n,
            data: {
              ...n.data,
              messages: [...n.data.messages, { role: 'user', content: message }],
              isLoading: true,
            },
          };
        }
        return n;
      })
    );

    try {
      const currentNode = nodes.find((n) => n.id === nodeId);
      const history = currentNode?.data?.messages || [];
      const response = await sendMessageToAI(history, message);

      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === nodeId) {
            return {
              ...n,
              data: {
                ...n.data,
                messages: [...n.data.messages, { role: 'assistant', content: response }],
                isLoading: false,
              },
            };
          }
          return n;
        })
      );
    } catch (error) {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === nodeId) {
            return {
              ...n,
              data: {
                ...n.data,
                messages: [
                  ...n.data.messages,
                  { role: 'assistant', content: 'Sorry, there was an error processing your request.' },
                ],
                isLoading: false,
              },
            };
          }
          return n;
        })
      );
    }
  }, [nodes, setNodes]);

  // Create highlighted reply node
  const handleHighlightReply = useCallback((nodeId, selectedText) => {
    const sourceNode = nodes.find((n) => n.id === nodeId);
    if (!sourceNode) return;

    const newId = getNextNodeId();
    const newNode = {
      id: newId,
      type: 'chatNode',
      position: { x: sourceNode.position.x + 350, y: sourceNode.position.y + 50 },
      data: {
        messages: [{ role: 'system', content: `Context from another chat:\n"${selectedText}"`, isContext: true }],
        isLoading: false,
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setEdges((eds) => [
      ...eds,
      {
        id: `e${nodeId}-${newId}`,
        source: nodeId,
        target: newId,
        animated: true,
        style: { stroke: '#000000', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#000000' },
      },
    ]);
  }, [nodes, setNodes, setEdges]);

  // Merge nodes
  const handleMerge = useCallback((nodeId) => {
    if (!mergeMode) {
      setMergeMode(nodeId);
      setMergeSelected([nodeId]);
    } else if (mergeMode === nodeId) {
      setMergeMode(null);
      setMergeSelected([]);
    } else {
      const sourceNode = nodes.find((n) => n.id === mergeMode);
      const targetNode = nodes.find((n) => n.id === nodeId);
      if (sourceNode && targetNode) {
        const mergedMessages = [
          ...sourceNode.data.messages,
          { role: 'system', content: '--- Merged conversations ---', isMergeMarker: true },
          ...targetNode.data.messages,
        ];

        const newId = getNextNodeId();
        const newNode = {
          id: newId,
          type: 'chatNode',
          position: {
            x: (sourceNode.position.x + targetNode.position.x) / 2,
            y: Math.max(sourceNode.position.y, targetNode.position.y) + 250,
          },
          data: { messages: mergedMessages, isLoading: false },
        };

        setNodes((nds) => [...nds, newNode]);
        setEdges((eds) => [
          ...eds,
          {
            id: `e${mergeMode}-${newId}`,
            source: mergeMode,
            target: newId,
            animated: true,
            style: { stroke: '#000000', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#000000' },
          },
          {
            id: `e${nodeId}-${newId}`,
            source: nodeId,
            target: newId,
            animated: true,
            style: { stroke: '#000000', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#000000' },
          },
        ]);
      }
      setMergeMode(null);
      setMergeSelected([]);
    }
  }, [mergeMode, nodes, setNodes, setEdges]);

  // Delete node
  const handleDeleteNode = useCallback((nodeId) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    if (mergeMode === nodeId) {
      setMergeMode(null);
      setMergeSelected([]);
    }
  }, [setNodes, setEdges, mergeMode]);

  // Ask AI about a contract
  const handleAskAboutContract = useCallback((nodeId, question) => {
    const contractNode = nodes.find((n) => n.id === nodeId);
    if (!contractNode) return;

    const newId = getNextNodeId();
    const newNode = {
      id: newId,
      type: 'chatNode',
      position: { x: contractNode.position.x + 420, y: contractNode.position.y },
      data: {
        messages: [{ role: 'user', content: question }],
        isLoading: true,
      },
    };

    setNodes((nds) => [...nds, newNode]);
    setEdges((eds) => [
      ...eds,
      {
        id: `e${nodeId}-${newId}`,
        source: nodeId,
        target: newId,
        animated: true,
        style: { stroke: '#000000', strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#000000' },
      },
    ]);

    sendMessageToAI([], question).then((response) => {
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === newId) {
            return {
              ...n,
              data: {
                ...n.data,
                messages: [
                  ...n.data.messages,
                  { role: 'assistant', content: response },
                ],
                isLoading: false,
              },
            };
          }
          return n;
        })
      );
    });
  }, [nodes, setNodes, setEdges]);

  // Create contract node from Dock
  const handleCreateContract = useCallback(() => {
    const newId = getNextNodeId();
    const newNode = {
      id: newId,
      type: 'contractNode',
      position: { x: 100, y: 200 },
      data: {},
    };
    setNodes((nds) => [...nds, newNode]);
  }, [setNodes]);

  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            animated: true,
            style: { stroke: '#000000', strokeWidth: 2 },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#000000' },
          },
          eds
        )
      ),
    [setEdges]
  );

  // Double-click to add new node
  const onPaneDoubleClick = useCallback(
    (event) => {
      const bounds = event.target.getBoundingClientRect();
      const position = {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      };
      const newId = getNextNodeId();
      const newNode = {
        id: newId,
        type: 'chatNode',
        position,
        data: { messages: [], isLoading: false },
      };
      setNodes((nds) => [...nds, newNode]);
    },
    [setNodes]
  );

  // Pass callbacks to node data
  const nodesWithCallbacks = nodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      onSendMessage: (msg) => handleSendMessage(node.id, msg),
      onHighlightReply: (text) => handleHighlightReply(node.id, text),
      onMerge: () => handleMerge(node.id),
      onDelete: () => handleDeleteNode(node.id),
      onAskAboutContract: (q) => handleAskAboutContract(node.id, q),
      isMergeMode: mergeMode !== null,
      isSelectedForMerge: mergeSelected.includes(node.id),
    },
  }));

  return (
    <div className="w-full h-screen relative bg-white">
      {/* Particles background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <Particles
          className="w-full h-full"
          quantity={120}
          staticity={30}
          ease={80}
          size={0.4}
          color="#000000"
        />
      </div>

      {/* React Flow */}
      <div className="absolute inset-0 z-[1]">
        <ReactFlow
          nodes={nodesWithCallbacks}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onPaneClick={() => {
            if (mergeMode) {
              setMergeMode(null);
              setMergeSelected([]);
            }
          }}
          onDoubleClick={onPaneDoubleClick}
          nodeTypes={nodeTypes}
          fitView
          className="bg-transparent"
          proOptions={{ hideAttribution: true }}
        >
          <Controls
            className="!bg-white/80 !border-gray-200 !rounded-lg !shadow-lg [&>button]:!bg-white [&>button]:!border-gray-200 [&>button]:!text-black [&>button:hover]:!bg-gray-100"
          />
          <MiniMap
            className="!bg-white/80 !border-gray-200 !rounded-lg !shadow-lg"
            nodeColor="#e0e0e0"
            maskColor="rgba(0, 0, 0, 0.08)"
          />
        </ReactFlow>
      </div>

      {/* Logo - top left */}
      <div className="absolute top-4 left-4 z-10">
        <img
          src="/logo.png"
          alt="GenLayer"
          className="h-8 w-auto select-none pointer-events-none"
          draggable={false}
        />
      </div>

      {/* Dock */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10">
        <Dock onCreateContract={handleCreateContract} />
      </div>

      {/* Shortcuts toggle */}
      <button
        onClick={() => setShowShortcuts(!showShortcuts)}
        className="absolute top-4 right-4 z-10 w-8 h-8 rounded-lg flex items-center justify-center text-sm bg-white/80 border border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-black transition-colors"
        title="Keyboard shortcuts"
      >
        ?
      </button>

      {/* Shortcuts panel */}
      {showShortcuts && (
        <div className="absolute top-14 right-4 z-10 p-4 rounded-lg shadow-xl border text-sm w-64 bg-white/90 backdrop-blur border-gray-200 text-gray-800">
          <h3 className="font-semibold text-black mb-2">Shortcuts</h3>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between"><span>Double-click canvas</span><span className="text-gray-500">New chat</span></div>
            <div className="flex justify-between"><span>Select text + click ＋</span><span className="text-gray-500">Branch reply</span></div>
            <div className="flex justify-between"><span>Click Merge</span><span className="text-gray-500">Combine chats</span></div>
            <div className="flex justify-between"><span>Shift + Enter</span><span className="text-gray-500">New line</span></div>
            <div className="flex justify-between"><span>Contracts button</span><span className="text-gray-500">Code explorer</span></div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Canvas;
