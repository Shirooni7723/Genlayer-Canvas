// src/components/Canvas.jsx
import React, { useState, useCallback, useRef } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ChatNode from './ChatNode';
import { sendMessageToAI } from '../utils/aiService';

const nodeTypes = {
  chatNode: ChatNode,
};

function Canvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [nodeIdCounter, setNodeIdCounter] = useState(2);
  const [mergeMode, setMergeMode] = useState(false);
  const [selectedNodeForMerge, setSelectedNodeForMerge] = useState(null);

  // wrapper ref (kept for future improvements)
  const wrapperRef = useRef(null);

  // Initialize first node (run only once) - centered on screen
  React.useEffect(() => {
    // Get viewport dimensions for centering
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // Center the node (accounting for node width of ~384px)
    const centerX = (viewportWidth / 2) - 192; // Half of node width
    const centerY = (viewportHeight / 2) - 200; // Slight offset from center
    
    setNodes([
      {
        id: '1',
        type: 'chatNode',
        position: { x: centerX, y: centerY },
        data: { messages: [] },
      },
    ]);
    setNodeIdCounter(2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  // Ctrl/Cmd + Click → create new node
  const handlePaneClick = useCallback(
    (event) => {
      if (event.ctrlKey || event.metaKey) {
        // Simple, reliable placement: offset from top-left / spread by counter
        const newPos = {
          x: 250 + nodeIdCounter * 20,
          y: 100 + nodeIdCounter * 20,
        };

        const newNode = {
          id: `${nodeIdCounter}`,
          type: 'chatNode',
          position: newPos,
          data: {
            messages: [],
          },
        };

        setNodes((nds) => [...nds, newNode]);
        setNodeIdCounter((c) => c + 1);
      }
    },
    [nodeIdCounter, setNodes]
  );

  // Send message + update node
  const handleSendMessage = useCallback(
    async (nodeId, message) => {
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === nodeId) {
            return {
              ...node,
              data: {
                ...node.data,
                messages: [...(node.data.messages || []), { role: 'user', content: message }],
                isLoading: true,
              },
            };
          }
          return node;
        })
      );

      try {
        // find the node to gather conversation history
        const node = nodes.find((n) => n.id === nodeId);
        const conversationHistory = (node?.data?.messages || [])
          .filter((m) => !m.isContext && !m.isMergeMarker)
          .map((m) => ({ role: m.role, content: m.content }));

        conversationHistory.push({ role: 'user', content: message });

        const aiResponse = await sendMessageToAI(conversationHistory, message);

        // put the AI response back into node
        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === nodeId) {
              return {
                ...n,
                data: {
                  ...n.data,
                  messages: [...(n.data.messages || []), { role: 'assistant', content: aiResponse }],
                  isLoading: false,
                },
              };
            }
            return n;
          })
        );
      } catch (err) {
        console.error('Error sending message:', err);
        setNodes((nds) =>
          nds.map((n) => {
            if (n.id === nodeId) {
              return {
                ...n,
                data: {
                  ...n.data,
                  messages: [...(n.data.messages || []), { role: 'assistant', content: 'Sorry, there was an error.' }],
                  isLoading: false,
                },
              };
            }
            return n;
          })
        );
      }
    },
    // NOTE: nodes referenced here — keep updated nodes via callback if needed
    [nodes, setNodes]
  );

  // highlight -> reply creates new node to the right
  const handleHighlightReply = useCallback(
    (nodeId, selectedText) => {
      setNodes((nds) => {
        const sourceNode = nds.find((n) => n.id === nodeId);
        if (!sourceNode) return nds;

        const newPosition = {
          x: sourceNode.position.x + 450,
          y: sourceNode.position.y,
        };

        const newNode = {
          id: `${nodeIdCounter}`,
          type: 'chatNode',
          position: newPosition,
          data: {
            messages: [{ role: 'assistant', content: `Context: "${selectedText}"`, isContext: true }],
          },
        };

        setNodeIdCounter((c) => c + 1);
        return [...nds, newNode];
      });

      setEdges((eds) => [
        ...eds,
        {
          id: `e${nodeId}-${nodeIdCounter}`,
          source: nodeId,
          target: `${nodeIdCounter}`,
          type: 'smoothstep',
          animated: true,
        },
      ]);
    },
    [nodeIdCounter, setNodes, setEdges]
  );

  // Merge nodes handler
  const handleMergeNodes = useCallback(
    (nodeId) => {
      if (!mergeMode) {
        setMergeMode(true);
        setSelectedNodeForMerge(nodeId);
        return;
      }

      // If in merge mode and second node clicked
      if (selectedNodeForMerge && selectedNodeForMerge !== nodeId) {
        setNodes((nds) => {
          const sourceNode = nds.find((n) => n.id === selectedNodeForMerge);
          const targetNode = nds.find((n) => n.id === nodeId);
          if (!sourceNode || !targetNode) return nds;

          const combinedMessages = [
            ...(sourceNode.data.messages || []),
            { role: 'system', content: '--- Merged Conversation ---', isMergeMarker: true },
            ...(targetNode.data.messages || []),
          ];

          return nds
            .filter((n) => n.id !== selectedNodeForMerge)
            .map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, messages: combinedMessages } } : n));
        });

        // remove edges connecting to removed node
        setEdges((eds) => eds.filter((e) => e.source !== selectedNodeForMerge && e.target !== selectedNodeForMerge));
      }

      setMergeMode(false);
      setSelectedNodeForMerge(null);
    },
    [mergeMode, selectedNodeForMerge, setNodes, setEdges]
  );

  // add handler functions into node.data for each node
  const nodesWithHandlers = React.useMemo(() => {
    return nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        onSendMessage: (msg) => handleSendMessage(node.id, msg),
        onHighlightReply: (sel) => handleHighlightReply(node.id, sel),
        onMerge: () => handleMergeNodes(node.id),
        isMergeMode: mergeMode,
        isSelectedForMerge: selectedNodeForMerge === node.id,
      },
    }));
  }, [nodes, handleSendMessage, handleHighlightReply, handleMergeNodes, mergeMode, selectedNodeForMerge]);

  return (
    <div ref={wrapperRef} className="w-screen h-screen">
      {mergeMode && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg">
          Click on another node to merge conversations
        </div>
      )}

      <ReactFlow
        nodes={nodesWithHandlers}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onPaneClick={handlePaneClick}
        nodeTypes={nodeTypes}
        noDragClassName="nodrag"
        zoomOnScroll={false}
        zoomOnPinch={true}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        fitView
        className="bg-dark-bg"
      >
        <Controls className="bg-dark-card border border-dark-border" />
        <MiniMap className="bg-dark-card border border-dark-border" />
        <Background color="#2a2a2a" gap={16} />
      </ReactFlow>

      <div
        className="absolute bottom-4 left-4 bg-dark-card border border-dark-border rounded-lg p-4 text-sm text-gray-400"
        style={{ animation: 'slideAndFade 5s ease-out forwards' }}
      >
        <div className="font-semibold text-white mb-2">Keyboard Shortcuts:</div>
        <div>• <span className="text-white">Ctrl + Click</span> - Create new node</div>
        <div>• <span className="text-white">Select text + Enter</span> - Reply to selection</div>
      </div>
    </div>
  );
}

export default Canvas;
