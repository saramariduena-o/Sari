import React, { useState } from 'react';
import GameEngine from './components/GameEngine';
import InfoModal from './components/InfoModal';
import { GameState, EducationalFact } from './types';
import { LEVELS } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [trashCount, setTrashCount] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [currentFact, setCurrentFact] = useState<EducationalFact | null>(null);
  const [isFactLoading, setIsFactLoading] = useState(false);

  const startGame = () => {
    setGameState(GameState.PLAYING);
    setScore(0);
    setTrashCount(0);
    setCurrentLevel(0);
  };

  const restartLevel = () => {
    setGameState(GameState.PLAYING);
    // Score keeps accumulating or resets per level? Let's keep score but reset pos
  };

  const quitToMenu = () => {
    setGameState(GameState.MENU);
    setCurrentLevel(0);
    setScore(0);
  };

  const nextLevel = () => {
    if (currentLevel < LEVELS.length - 1) {
      setCurrentLevel(prev => prev + 1);
      // Brief pause handled by state transition usually, but here immediate
    } else {
      setGameState(GameState.VICTORY);
    }
  };

  const handleShowFact = (fact: EducationalFact) => {
    setCurrentFact(fact);
  };

  const closeFact = () => {
    setCurrentFact(null);
    setGameState(GameState.PLAYING); // Resume game
  };

  return (
    <div className="min-h-screen bg-teal-50 flex flex-col items-center justify-center p-4">
      {/* Header / HUD */}
      <div className="w-full max-w-[800px] flex justify-between items-center mb-4 px-4 py-2 bg-teal-700 rounded-lg shadow-lg text-white border-b-4 border-teal-900">
        <div className="flex flex-col">
          <span className="pixel-font text-[10px] text-teal-300">AGENTE KAWI</span>
          <span className="font-bold text-yellow-300 tracking-wider">NIVEL {currentLevel + 1} / {LEVELS.length}</span>
        </div>
        <div className="flex gap-6">
          <div className="flex flex-col items-center bg-teal-800 px-3 py-1 rounded">
            <span className="pixel-font text-[8px] text-teal-200">SEMILLAS</span>
            <span className="font-bold text-lg text-green-300">{score}</span>
          </div>
          <div className="flex flex-col items-center bg-teal-800 px-3 py-1 rounded">
            <span className="pixel-font text-[8px] text-teal-200">BASURA</span>
            <span className="font-bold text-lg text-red-300">{trashCount}</span>
          </div>
        </div>
        
        {gameState === GameState.PLAYING && (
          <button 
            onClick={quitToMenu}
            className="ml-4 text-xs bg-red-500 hover:bg-red-600 px-2 py-1 rounded font-bold border-b-2 border-red-800 active:mt-1 active:border-b-0"
          >
            SALIR
          </button>
        )}
      </div>

      {/* Main Game Container */}
      <div className="relative group">
        <GameEngine 
          gameState={gameState} 
          setGameState={setGameState}
          setScore={setScore}
          setTrashCount={setTrashCount}
          onShowFact={handleShowFact}
          setFactLoading={setIsFactLoading}
          currentLevel={currentLevel}
          onLevelComplete={nextLevel}
        />

        {/* Start Menu Overlay */}
        {gameState === GameState.MENU && (
          <div className="absolute inset-0 bg-teal-900/90 flex flex-col items-center justify-center text-white rounded-lg backdrop-blur-sm z-20">
            <div className="text-6xl mb-2 animate-bounce">🐢</div>
            <h1 className="text-4xl md:text-5xl font-bold mb-4 text-yellow-400 pixel-font text-center leading-relaxed drop-shadow-md">
              GUARDIANES DE<br/>GALÁPAGOS
            </h1>
            <p className="mb-8 text-center max-w-md px-4 text-teal-100 font-medium">
              ¡Únete a Kawi en una misión épica para proteger las islas encantadas!
            </p>
            <div className="bg-white/10 p-6 rounded-xl mb-8 text-sm border border-white/20">
              <h3 className="font-bold text-yellow-300 mb-2">CONTROLES</h3>
              <div className="grid grid-cols-2 gap-4 text-left">
                <div>⬅️ ➡️ Moverse</div>
                <div>⬆️ Saltar</div>
              </div>
            </div>
            <button 
              onClick={startGame}
              className="bg-yellow-500 hover:bg-yellow-400 text-teal-900 font-bold py-4 px-10 rounded-full shadow-[0_6px_0_rgb(180,83,9)] active:shadow-[0_0px_0_rgb(180,83,9)] active:translate-y-1 transition-all pixel-font text-lg border-2 border-yellow-600"
            >
              ¡COMENZAR AVENTURA!
            </button>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === GameState.GAME_OVER && (
          <div className="absolute inset-0 bg-red-900/90 flex flex-col items-center justify-center text-white rounded-lg backdrop-blur-sm z-20">
            <div className="text-5xl mb-4">⚠️</div>
            <h2 className="text-4xl font-bold mb-4 pixel-font text-red-200">¡CUIDADO!</h2>
            <p className="mb-8 text-xl">Kawi necesita un descanso.</p>
            
            <div className="flex gap-4">
              <button 
                onClick={restartLevel}
                className="bg-white text-red-900 font-bold py-3 px-6 rounded hover:bg-gray-200 pixel-font shadow-lg"
              >
                REINTENTAR NIVEL
              </button>
              <button 
                onClick={quitToMenu}
                className="bg-transparent border-2 border-white text-white font-bold py-3 px-6 rounded hover:bg-white/10 pixel-font"
              >
                RETIRARSE
              </button>
            </div>
          </div>
        )}

        {/* Victory Overlay */}
        {gameState === GameState.VICTORY && (
          <div className="absolute inset-0 bg-green-800/95 flex flex-col items-center justify-center text-white rounded-lg animate-pulse-slow backdrop-blur-sm z-20">
            <div className="text-6xl mb-4">🌟</div>
            <h2 className="text-4xl font-bold mb-4 pixel-font text-yellow-300 text-center">¡MISIÓN<br/>COMPLETA!</h2>
            <p className="mb-6 text-xl text-center max-w-md">¡Has protegido todas las islas y asegurado el futuro de la biodiversidad!</p>
            
            <div className="bg-black/20 p-4 rounded-lg mb-8 w-64">
              <div className="flex justify-between mb-2">
                <span>Puntaje Final:</span>
                <span className="font-bold text-yellow-300">{score}</span>
              </div>
              <div className="flex justify-between">
                <span>Basura Recogida:</span>
                <span className="font-bold text-yellow-300">{trashCount}</span>
              </div>
            </div>

            <div className="flex flex-col gap-3 w-64">
              <button 
                onClick={startGame}
                className="bg-yellow-500 text-green-900 font-bold py-3 px-6 rounded hover:bg-yellow-400 pixel-font shadow-[0_4px_0_rgb(161,98,7)] active:shadow-none active:translate-y-1"
              >
                JUGAR DE NUEVO
              </button>
              <button 
                onClick={quitToMenu}
                className="bg-green-700 text-green-100 font-bold py-3 px-6 rounded hover:bg-green-600 pixel-font"
              >
                RETIRARSE AL MENÚ
              </button>
            </div>
          </div>
        )}

        {/* Info Modal for Facts */}
        <InfoModal 
          fact={currentFact} 
          onClose={closeFact} 
          isLoading={isFactLoading} 
        />
      </div>

      <div className="mt-6 text-center text-teal-800 text-sm max-w-2xl bg-white/50 p-4 rounded-lg">
        <p className="font-bold mb-1">🌍 DATO RÁPIDO</p>
        <p className="italic">Las Islas Galápagos son Patrimonio de la Humanidad desde 1978.</p>
      </div>
    </div>
  );
};

export default App;