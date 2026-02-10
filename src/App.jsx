import React from 'react';
import { GameProvider } from './context/GameContext';
import MainContent from './components/MainContent';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <GameProvider>
        <MainContent />
      </GameProvider>
    </ErrorBoundary>
  );
}

export default App;
