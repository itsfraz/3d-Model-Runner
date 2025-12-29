import React, { useState, useEffect } from 'react';
import { GameScene } from './components/GameScene';
import { GameState } from './types';
import { getGameCommentary } from './services/geminiService';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.START);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [commentary, setCommentary] = useState<string>("");
  const [loadingCommentary, setLoadingCommentary] = useState(false);

  // Load high score
  useEffect(() => {
    const saved = localStorage.getItem('neonRunnerHighScore');
    if (saved) setHighScore(parseInt(saved, 10));
  }, []);

  const handleGameOver = async () => {
    setGameState(GameState.GAME_OVER);
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('neonRunnerHighScore', score.toString());
    }
    
    // Fetch AI commentary
    setLoadingCommentary(true);
    const comment = await getGameCommentary(score);
    setCommentary(comment);
    setLoadingCommentary(false);
  };

  const restartGame = () => {
    setGameState(GameState.START);
    setCommentary("");
    setScore(0);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden select-none">
      {/* 3D Game Layer */}
      <GameScene 
        gameState={gameState} 
        setGameState={setGameState} 
        score={score} 
        setScore={setScore}
        onCollision={handleGameOver}
      />

      {/* UI Overlay Layer */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex flex-col justify-between p-6">
        
        {/* HUD */}
        <div className="flex justify-between items-start font-mono text-white text-shadow-md">
          <div className="text-2xl font-bold bg-black/30 p-2 rounded border border-cyan-500/50 backdrop-blur-sm">
            SCORE: {score.toString().padStart(5, '0')}
          </div>
          <div className="text-xl opacity-80 bg-black/30 p-2 rounded border border-pink-500/50 backdrop-blur-sm">
            HI: {highScore.toString().padStart(5, '0')}
          </div>
        </div>

        {/* Start Screen */}
        {gameState === GameState.START && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 pointer-events-auto backdrop-blur-sm z-50">
            <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-pink-500 mb-8 transform -skew-x-12 animate-pulse drop-shadow-[0_0_15px_rgba(0,255,255,0.5)]">
              NEON RUNNER
            </h1>
            <div className="bg-gray-900/80 p-8 rounded-2xl border-2 border-cyan-500 shadow-[0_0_30px_rgba(0,210,255,0.3)] text-center max-w-md">
               <p className="text-white text-xl mb-6">Avoid the obstacles.</p>
               <div className="flex gap-4 justify-center text-sm text-gray-400 mb-8">
                  <span className="border border-gray-600 px-3 py-1 rounded">SPACE to Jump</span>
                  <span className="border border-gray-600 px-3 py-1 rounded">Mobile Tap</span>
               </div>
               <button 
                onClick={() => setGameState(GameState.PLAYING)}
                className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-full text-xl hover:scale-105 transition-transform shadow-lg hover:shadow-cyan-500/50"
               >
                 START RUN
               </button>
            </div>
          </div>
        )}

        {/* Game Over Screen */}
        {gameState === GameState.GAME_OVER && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 pointer-events-auto backdrop-blur-md z-50">
            <h2 className="text-6xl font-black text-red-500 mb-2 drop-shadow-[0_0_10px_rgba(255,0,0,0.8)] transform rotate-2">
              GAME OVER
            </h2>
            <p className="text-3xl text-white font-mono mb-8">
              Final Score: <span className="text-yellow-400">{score}</span>
            </p>

            {/* AI Commentary Section */}
            <div className="mb-8 max-w-lg w-full px-4">
              <div className="bg-gray-800/90 border border-purple-500 rounded-lg p-6 relative">
                 <div className="absolute -top-3 left-4 bg-purple-600 text-xs text-white px-2 py-1 rounded uppercase font-bold tracking-wider">
                    AI Coach Analysis
                 </div>
                 {loadingCommentary ? (
                    <div className="flex items-center justify-center space-x-2 animate-pulse text-purple-300">
                       <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                       <div className="w-2 h-2 bg-purple-400 rounded-full animation-delay-200"></div>
                       <div className="w-2 h-2 bg-purple-400 rounded-full animation-delay-400"></div>
                       <span>Analyzing performance...</span>
                    </div>
                 ) : (
                    <p className="text-purple-100 italic text-center text-lg leading-relaxed">
                      "{commentary}"
                    </p>
                 )}
              </div>
            </div>

            <button 
              onClick={restartGame}
              className="px-10 py-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold rounded-full text-xl hover:scale-105 transition-transform shadow-lg hover:shadow-pink-500/50"
            >
              TRY AGAIN
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
