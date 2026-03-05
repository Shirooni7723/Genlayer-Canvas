import React, { useState } from 'react';
import Canvas from './components/Canvas';
import LoadingScreen from './components/LoadingScreen';

function App() {
  const [isLoading, setIsLoading] = useState(true);

  return (
    <LoadingScreen onComplete={() => setIsLoading(false)}>
      <Canvas />
    </LoadingScreen>
  );
}

export default App;
