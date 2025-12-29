import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, Text, Environment } from '@react-three/drei';
import { Vector3 } from 'three';
import { Player } from './Player';
import { GameState, Obstacle, GAME_SPEED_START, GRAVITY, JUMP_FORCE } from '../types';

// Fix for missing JSX types
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      group: any;
      mesh: any;
      boxGeometry: any;
      meshStandardMaterial: any;
      planeGeometry: any;
      gridHelper: any;
      fog: any;
      ambientLight: any;
      directionalLight: any;
      pointLight: any;
    }
  }
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      group: any;
      mesh: any;
      boxGeometry: any;
      meshStandardMaterial: any;
      planeGeometry: any;
      gridHelper: any;
      fog: any;
      ambientLight: any;
      directionalLight: any;
      pointLight: any;
    }
  }
}

interface GameSceneProps {
  gameState: GameState;
  setGameState: (state: GameState) => void;
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  onCollision: () => void;
}

const PLAYER_Z = 0;
const SPAWN_DISTANCE = 60;
const DESPAWN_Z = 10;

// --- CACTUS COMPONENT ---
const Cactus: React.FC<{ type: 'box' | 'tall' | 'wide' }> = ({ type }) => {
  const mainColor = "#00cc44"; 
  const flowerColor = type === 'tall' ? "#ff0066" : (type === 'wide' ? "#ffaa00" : "#0088ff");

  if (type === 'wide') {
    // Wide obstacle: A cluster of cacti
    return (
      <group>
        {/* Center */}
        <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 1.2, 0.5]} />
          <meshStandardMaterial color={mainColor} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
            <boxGeometry args={[0.2, 0.2, 0.2]} />
            <meshStandardMaterial color={flowerColor} emissive={flowerColor} emissiveIntensity={0.5} />
        </mesh>

        {/* Left */}
        <mesh position={[-0.6, 0.4, 0.1]} rotation={[0, 0, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[0.4, 0.8, 0.4]} />
          <meshStandardMaterial color={mainColor} />
        </mesh>
        
        {/* Right */}
        <mesh position={[0.6, 0.5, -0.1]} rotation={[0, 0, -0.2]} castShadow receiveShadow>
          <boxGeometry args={[0.45, 1.0, 0.45]} />
          <meshStandardMaterial color={mainColor} />
        </mesh>
         <mesh position={[0.7, 1.0, -0.1]}>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color={flowerColor} emissive={flowerColor} emissiveIntensity={0.5} />
        </mesh>
      </group>
    );
  }

  // Tall or Standard
  const height = type === 'tall' ? 2.2 : 1.1;
  const width = 0.45;

  return (
    <group>
      {/* Main Trunk */}
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, width]} />
        <meshStandardMaterial color={mainColor} />
      </mesh>
      
      {/* Detail Strips (Voxel style spines) */}
      <mesh position={[0, height/2, width/2 + 0.01]}>
         <boxGeometry args={[0.1, height - 0.2, 0.02]} />
         <meshStandardMaterial color="#00aa33" />
      </mesh>

      {/* Arms */}
      <group position={[0, height * 0.5, 0]}>
        <mesh position={[0.35, 0.1, 0]}>
           <boxGeometry args={[0.3, 0.15, 0.15]} />
           <meshStandardMaterial color={mainColor} />
        </mesh>
        <mesh position={[0.5, 0.35, 0]}>
           <boxGeometry args={[0.15, 0.5, 0.15]} />
           <meshStandardMaterial color={mainColor} />
        </mesh>
        
        {/* Flower on arm */}
         <mesh position={[0.5, 0.65, 0]}>
           <boxGeometry args={[0.12, 0.12, 0.12]} />
           <meshStandardMaterial color={flowerColor} emissive={flowerColor} emissiveIntensity={0.8} />
        </mesh>

        {type === 'tall' && (
            <>
             <mesh position={[-0.35, -0.2, 0]}>
                <boxGeometry args={[0.3, 0.15, 0.15]} />
                <meshStandardMaterial color={mainColor} />
             </mesh>
             <mesh position={[-0.5, 0.1, 0]}>
                <boxGeometry args={[0.15, 0.6, 0.15]} />
                <meshStandardMaterial color={mainColor} />
             </mesh>
            </>
        )}
      </group>

      {/* Top Flower */}
      <mesh position={[0, height + 0.05, 0]}>
         <boxGeometry args={[0.3, 0.3, 0.3]} />
         <meshStandardMaterial color={flowerColor} emissive={flowerColor} emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
};

const GameLogic: React.FC<GameSceneProps> = ({ gameState, setGameState, setScore, onCollision }) => {
  // Game Refs (Mutable state for loop)
  const playerY = useRef(0);
  const velocityY = useRef(0);
  const isJumping = useRef(false);
  const obstacles = useRef<Obstacle[]>([]);
  const speed = useRef(GAME_SPEED_START);
  const lastSpawnTime = useRef(0);
  const scoreRef = useRef(0);

  // Reset Game
  useEffect(() => {
    if (gameState === GameState.START) {
      playerY.current = 0;
      velocityY.current = 0;
      isJumping.current = false;
      obstacles.current = [];
      speed.current = GAME_SPEED_START;
      scoreRef.current = 0;
      setScore(0);
    }
  }, [gameState, setScore]);

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === GameState.PLAYING) {
        if ((e.code === 'Space' || e.code === 'ArrowUp') && !isJumping.current) {
          velocityY.current = JUMP_FORCE;
          isJumping.current = true;
        }
      } else if (gameState === GameState.START && e.code === 'Space') {
        setGameState(GameState.PLAYING);
      }
    };
    
    // Touch support for mobile
    const handleTouchStart = () => {
       if (gameState === GameState.PLAYING && !isJumping.current) {
          velocityY.current = JUMP_FORCE;
          isJumping.current = true;
        } else if (gameState === GameState.START) {
          setGameState(GameState.PLAYING);
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
    };
  }, [gameState, setGameState]);

  useFrame((state, delta) => {
    if (gameState !== GameState.PLAYING) return;

    // 1. Update Physics (Player)
    playerY.current += velocityY.current * delta;
    velocityY.current -= GRAVITY * delta;

    if (playerY.current <= 0) {
      playerY.current = 0;
      velocityY.current = 0;
      isJumping.current = false;
    }

    // 2. Update Score
    scoreRef.current += speed.current * delta;
    setScore(Math.floor(scoreRef.current));
    
    // Increase speed slightly over time
    speed.current += delta * 0.1;

    // 3. Obstacle Spawning
    if (state.clock.elapsedTime - lastSpawnTime.current > (20 / speed.current)) {
      const typeRand = Math.random();
      let type: 'box' | 'tall' | 'wide' = 'box';
      if (typeRand > 0.7) type = 'tall';
      else if (typeRand > 0.4) type = 'wide';

      obstacles.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: 0, // Keep in center lane for now
        z: -SPAWN_DISTANCE, // Spawn far ahead
        type,
        passed: false
      });
      lastSpawnTime.current = state.clock.elapsedTime;
    }

    // 4. Update Obstacles
    const playerBox = {
        minX: -0.3, maxX: 0.3,
        minY: playerY.current, maxY: playerY.current + 1.5,
        minZ: PLAYER_Z - 0.2, maxZ: PLAYER_Z + 0.2
    };

    obstacles.current.forEach(obs => {
      obs.z += speed.current * delta;

      // Collision Detection (AABB)
      let obsWidth = 0.8; 
      let obsHeight = 1.2;
      
      if (obs.type === 'tall') obsHeight = 2.2;
      if (obs.type === 'wide') obsWidth = 1.8;

      const obsBox = {
        minX: obs.x - obsWidth / 2, maxX: obs.x + obsWidth / 2,
        minY: 0, maxY: obsHeight,
        minZ: obs.z - 0.4, maxZ: obs.z + 0.4
      };

      if (
        playerBox.minX <= obsBox.maxX &&
        playerBox.maxX >= obsBox.minX &&
        playerBox.minY <= obsBox.maxY &&
        playerBox.maxY >= obsBox.minY &&
        playerBox.minZ <= obsBox.maxZ &&
        playerBox.maxZ >= obsBox.minZ
      ) {
        onCollision();
      }
    });

    // Cleanup obstacles
    obstacles.current = obstacles.current.filter(obs => obs.z < DESPAWN_Z);
  });

  return (
    <>
      <Player position={[0, playerY.current, PLAYER_Z]} gameState={gameState} isJumping={isJumping.current} />
      
      {/* Obstacles Rendering */}
      {obstacles.current.map(obs => (
        <group key={obs.id} position={[obs.x, 0, obs.z]}>
          <Cactus type={obs.type} />
        </group>
      ))}

      {/* Moving Ground - Visual Trick */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[100, 100, 20, 20]} />
        <meshStandardMaterial color="#220033" wireframe wireframeLinewidth={2} />
      </mesh>
      
       {/* Infinite Grid floor effect */}
      <gridHelper args={[200, 50, 0xff00ff, 0x440088]} position={[0, 0.01, 0]} />
    </>
  );
};

export const GameScene: React.FC<GameSceneProps> = (props) => {
  return (
    <div className="w-full h-full absolute inset-0 bg-gray-900">
      <Canvas shadows camera={{ position: [5, 5, 10], fov: 50 }}>
        <fog attach="fog" args={['#1a0b2e', 10, 50]} />
        <ambientLight intensity={0.5} />
        <directionalLight 
          position={[-5, 10, -5]} 
          intensity={1} 
          castShadow 
          shadow-mapSize={[1024, 1024]} 
        />
        
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        {/* Colorful lighting environment */}
        <pointLight position={[10, 5, 5]} color="#00d2ff" intensity={2} distance={20} />
        <pointLight position={[-10, 5, -5]} color="#ff0080" intensity={2} distance={20} />

        <GameLogic {...props} />
        
        <OrbitControls 
            enableZoom={false} 
            enablePan={false} 
            maxPolarAngle={Math.PI / 2 - 0.1}
            minPolarAngle={Math.PI / 3}
        />
      </Canvas>
    </div>
  );
};