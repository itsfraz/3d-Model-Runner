import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, MathUtils } from 'three';
import { GameState } from '../types';

// Fix for missing JSX types
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      group: any;
      mesh: any;
      boxGeometry: any;
      meshStandardMaterial: any;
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
    }
  }
}

interface PlayerProps {
  position: [number, number, number];
  gameState: GameState;
  isJumping: boolean;
}

export const Player: React.FC<PlayerProps> = ({ position, gameState, isJumping }) => {
  const groupRef = useRef<Group>(null);
  const bodyGroupRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);
  const leftArmGroupRef = useRef<Group>(null);
  const rightArmGroupRef = useRef<Group>(null);
  const leftLegGroupRef = useRef<Group>(null);
  const rightLegGroupRef = useRef<Group>(null);

  // Animation State
  const prevY = useRef(0);
  const landingTime = useRef(0);
  const wasJumping = useRef(false);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // 1. Calculate Physics/Motion Delta
    const currentY = position[1];
    const dy = currentY - prevY.current; // Velocity Y proxy
    prevY.current = currentY;

    // Detect Landing impact
    if (wasJumping.current && !isJumping) {
        landingTime.current = state.clock.elapsedTime;
    }
    wasJumping.current = isJumping;

    // Update global position
    groupRef.current.position.set(position[0], position[1], position[2]);

    const time = state.clock.elapsedTime;
    const runSpeed = 20;

    // --- SQUASH & STRETCH LOGIC ---
    let targetScaleY = 1;
    let targetScaleXZ = 1;

    // Landing Impact (Squash)
    if (state.clock.elapsedTime - landingTime.current < 0.15) {
        targetScaleY = 0.85;
        targetScaleXZ = 1.15;
    } 
    // Takeoff (Stretch)
    else if (isJumping && dy > 0.1) {
        targetScaleY = 1.15;
        targetScaleXZ = 0.9;
    }

    if (bodyGroupRef.current) {
        const lerpSpeed = 15 * delta;
        bodyGroupRef.current.scale.y = MathUtils.lerp(bodyGroupRef.current.scale.y, targetScaleY, lerpSpeed);
        bodyGroupRef.current.scale.x = MathUtils.lerp(bodyGroupRef.current.scale.x, targetScaleXZ, lerpSpeed);
        bodyGroupRef.current.scale.z = MathUtils.lerp(bodyGroupRef.current.scale.z, targetScaleXZ, lerpSpeed);
    }

    // --- ANIMATION STATES ---
    if (gameState === GameState.PLAYING) {
      if (isJumping) {
        // === JUMP STATE ===
        const isFalling = dy < -0.01;
        const lerpFactor = 10 * delta;

        // Body Rotation
        if (bodyGroupRef.current) {
          // Lean forward into the jump, straighten on fall
          const targetRotX = isFalling ? 0.1 : 0.4;
          bodyGroupRef.current.rotation.x = MathUtils.lerp(bodyGroupRef.current.rotation.x, targetRotX, lerpFactor);
          bodyGroupRef.current.position.y = 0; // Reset local bob
        }

        // Arms: Reach up on launch, balance on fall
        if (leftArmGroupRef.current && rightArmGroupRef.current) {
             const armRotX = isFalling ? -2.5 : -2.0; // Falling = arms straight up/back, Rising = arms forward/up
             leftArmGroupRef.current.rotation.x = MathUtils.lerp(leftArmGroupRef.current.rotation.x, armRotX, lerpFactor);
             rightArmGroupRef.current.rotation.x = MathUtils.lerp(rightArmGroupRef.current.rotation.x, armRotX, lerpFactor);
             
             // Flail out slightly
             leftArmGroupRef.current.rotation.z = MathUtils.lerp(leftArmGroupRef.current.rotation.z, -0.4, lerpFactor);
             rightArmGroupRef.current.rotation.z = MathUtils.lerp(rightArmGroupRef.current.rotation.z, 0.4, lerpFactor);
        }

        // Legs: Mario Jump (One tucked, one straight) -> Extension for landing
        if (leftLegGroupRef.current && rightLegGroupRef.current) {
             if (isFalling) {
                 // Prepare for landing (legs down)
                 leftLegGroupRef.current.rotation.x = MathUtils.lerp(leftLegGroupRef.current.rotation.x, -0.2, lerpFactor);
                 rightLegGroupRef.current.rotation.x = MathUtils.lerp(rightLegGroupRef.current.rotation.x, 0.2, lerpFactor);
             } else {
                 // Launch pose (High knees / tuck)
                 leftLegGroupRef.current.rotation.x = MathUtils.lerp(leftLegGroupRef.current.rotation.x, -1.5, lerpFactor);
                 rightLegGroupRef.current.rotation.x = MathUtils.lerp(rightLegGroupRef.current.rotation.x, -0.5, lerpFactor);
             }
        }
        
        // Head: Look up slightly
        if (headRef.current) {
            headRef.current.rotation.x = MathUtils.lerp(headRef.current.rotation.x, -0.4, lerpFactor);
        }

      } else {
        // === RUN STATE ===
        
        // Body Bobbing & Sway
        if (bodyGroupRef.current) {
            bodyGroupRef.current.position.y = Math.abs(Math.sin(time * runSpeed)) * 0.15; // Increased bounce
            bodyGroupRef.current.rotation.x = MathUtils.lerp(bodyGroupRef.current.rotation.x, 0.25, 0.1); // Forward lean
            bodyGroupRef.current.rotation.z = Math.cos(time * runSpeed * 0.5) * 0.08; // Sway
        }

        // Arm Swing (Opposite to legs)
        if (leftArmGroupRef.current) {
            leftArmGroupRef.current.rotation.x = Math.sin(time * runSpeed + Math.PI) * 1.5;
            leftArmGroupRef.current.rotation.z = -0.1; 
        }
        if (rightArmGroupRef.current) {
            rightArmGroupRef.current.rotation.x = Math.sin(time * runSpeed) * 1.5;
            rightArmGroupRef.current.rotation.z = 0.1;
        }

        // Leg Swing
        if (leftLegGroupRef.current) leftLegGroupRef.current.rotation.x = Math.sin(time * runSpeed) * 1.4;
        if (rightLegGroupRef.current) rightLegGroupRef.current.rotation.x = Math.sin(time * runSpeed + Math.PI) * 1.4;

        // Head stabilization (counter bob)
        if (headRef.current) {
            headRef.current.rotation.y = Math.sin(time * runSpeed * 0.5) * 0.15; // Look into the sway
            headRef.current.rotation.x = MathUtils.lerp(headRef.current.rotation.x, 0, 0.1);
        }
      }
    } else {
      // === IDLE / START ===
      const idleSpeed = 2;
      if (bodyGroupRef.current) {
          bodyGroupRef.current.rotation.set(0, 0, 0);
          bodyGroupRef.current.scale.set(1, 1, 1);
          bodyGroupRef.current.position.y = Math.sin(time * idleSpeed) * 0.05;
      }
      if (leftArmGroupRef.current) {
          leftArmGroupRef.current.rotation.set(0, 0, -0.1);
          leftArmGroupRef.current.rotation.z = Math.sin(time * idleSpeed) * 0.05 - 0.1;
      }
      if (rightArmGroupRef.current) {
          rightArmGroupRef.current.rotation.set(0, 0, 0.1);
          rightArmGroupRef.current.rotation.z = -Math.sin(time * idleSpeed) * 0.05 + 0.1;
      }
      if (leftLegGroupRef.current) leftLegGroupRef.current.rotation.set(0, 0, 0);
      if (rightLegGroupRef.current) rightLegGroupRef.current.rotation.set(0, 0, 0);
      if (headRef.current) headRef.current.rotation.set(0, 0, 0);
    }
  });

  // Theme Colors
  const skinColor = "#ffccaa"; // Skin
  const neonBlue = "#00f3ff"; // Shirt Main
  const neonPink = "#ff00aa"; // Pants/Accents
  const neonYellow = "#ccff00"; // Shoes/Accents
  const darkColor = "#1a1a2e"; // Eyes/Details

  return (
    <group ref={groupRef} rotation={[0, Math.PI, 0]}>
      <group ref={bodyGroupRef}>
        
        {/* --- TORSO --- */}
        <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.7, 0.25]} />
          <meshStandardMaterial color={neonBlue} />
        </mesh>
        
        {/* Logo/Detail on Shirt */}
        <mesh position={[0, 0.9, 0.13]}>
           <boxGeometry args={[0.2, 0.2, 0.02]} />
           <meshStandardMaterial color={neonYellow} emissive={neonYellow} emissiveIntensity={0.5} />
        </mesh>

        {/* --- HEAD GROUP --- */}
        <group ref={headRef} position={[0, 1.4, 0]}>
             {/* Main Head */}
            <mesh castShadow>
                <boxGeometry args={[0.35, 0.35, 0.35]} />
                <meshStandardMaterial color={skinColor} />
            </mesh>
            {/* Sweatband */}
            <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[0.37, 0.06, 0.37]} />
                <meshStandardMaterial color={neonPink} />
            </mesh>
            {/* Eyes */}
            <mesh position={[-0.08, 0.02, 0.18]}>
                <boxGeometry args={[0.06, 0.06, 0.02]} />
                <meshStandardMaterial color={darkColor} />
            </mesh>
             <mesh position={[0.08, 0.02, 0.18]}>
                <boxGeometry args={[0.06, 0.06, 0.02]} />
                <meshStandardMaterial color={darkColor} />
            </mesh>
        </group>

        {/* --- LEFT ARM GROUP (Pivot at Shoulder) --- */}
        <group ref={leftArmGroupRef} position={[-0.32, 1.15, 0]}>
             {/* Sleeve */}
             <mesh position={[0, -0.1, 0]}>
                <boxGeometry args={[0.16, 0.25, 0.16]} />
                <meshStandardMaterial color={neonBlue} />
             </mesh>
             {/* Arm Skin */}
             <mesh position={[0, -0.3, 0]} castShadow>
                <boxGeometry args={[0.14, 0.5, 0.14]} />
                <meshStandardMaterial color={skinColor} />
             </mesh>
             {/* Hand */}
             <mesh position={[0, -0.6, 0]}>
                 <boxGeometry args={[0.16, 0.15, 0.16]} />
                 <meshStandardMaterial color={skinColor} />
             </mesh>
        </group>

        {/* --- RIGHT ARM GROUP (Pivot at Shoulder) --- */}
        <group ref={rightArmGroupRef} position={[0.32, 1.15, 0]}>
             {/* Sleeve */}
             <mesh position={[0, -0.1, 0]}>
                <boxGeometry args={[0.16, 0.25, 0.16]} />
                <meshStandardMaterial color={neonBlue} />
             </mesh>
             {/* Arm Skin */}
             <mesh position={[0, -0.3, 0]} castShadow>
                <boxGeometry args={[0.14, 0.5, 0.14]} />
                <meshStandardMaterial color={skinColor} />
             </mesh>
             {/* Hand */}
             <mesh position={[0, -0.6, 0]}>
                 <boxGeometry args={[0.16, 0.15, 0.16]} />
                 <meshStandardMaterial color={skinColor} />
             </mesh>
        </group>

        {/* --- LEFT LEG GROUP (Pivot at Hip) --- */}
        <group ref={leftLegGroupRef} position={[-0.15, 0.55, 0]}>
            {/* Leg */}
            <mesh position={[0, -0.35, 0]} castShadow>
                <boxGeometry args={[0.18, 0.7, 0.18]} />
                <meshStandardMaterial color={neonPink} />
            </mesh>
            {/* Shoe */}
            <mesh position={[0, -0.75, 0.05]}>
                <boxGeometry args={[0.2, 0.15, 0.3]} />
                <meshStandardMaterial color={neonYellow} />
            </mesh>
            {/* Shoe Detail */}
            <mesh position={[0, -0.82, 0.05]}>
                <boxGeometry args={[0.21, 0.02, 0.31]} />
                <meshStandardMaterial color="#333" />
            </mesh>
        </group>

        {/* --- RIGHT LEG GROUP (Pivot at Hip) --- */}
        <group ref={rightLegGroupRef} position={[0.15, 0.55, 0]}>
            {/* Leg */}
            <mesh position={[0, -0.35, 0]} castShadow>
                <boxGeometry args={[0.18, 0.7, 0.18]} />
                <meshStandardMaterial color={neonPink} />
            </mesh>
             {/* Shoe */}
            <mesh position={[0, -0.75, 0.05]}>
                <boxGeometry args={[0.2, 0.15, 0.3]} />
                <meshStandardMaterial color={neonYellow} />
            </mesh>
             {/* Shoe Detail */}
            <mesh position={[0, -0.82, 0.05]}>
                <boxGeometry args={[0.21, 0.02, 0.31]} />
                <meshStandardMaterial color="#333" />
            </mesh>
        </group>

      </group>
    </group>
  );
};