import {
  CameraControls,
  ContactShadows,
  Environment,
  Text,
} from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";
import { useChat } from "../hooks/useChat";
import { Avatar } from "./Avatar";
import gsap from 'gsap';

const Dots = (props) => {
  const { loading } = useChat();
  const [loadingText, setLoadingText] = useState("");
  useEffect(() => {
    if (loading) {
      const interval = setInterval(() => {
        setLoadingText((loadingText) => {
          if (loadingText.length > 2) {
            return ".";
          }
          return loadingText + ".";
        });
      }, 800);
      return () => clearInterval(interval);
    } else {
      setLoadingText("");
    }
  }, [loading]);
  if (!loading) return null;
  return (
    <group {...props}>
      <Text fontSize={0.14} anchorX={"left"} anchorY={"bottom"}>
        {loadingText}
        <meshBasicMaterial attach="material" color="black" />
      </Text>
    </group>
  );
};

export const Experience = ({ cameraRef }) => {
  const { cameraZoomed } = useChat();
  const groupRef = useRef();
  const animationRef = useRef();

  // Handle camera animations when zooming
  useEffect(() => {
    if (!cameraRef.current) return;
    
    // Kill any ongoing animations
    if (animationRef.current) {
      animationRef.current.kill();
    }
    
    const targetPosition = cameraZoomed 
      ? { x: 0, y: 1.6, z: 1.0 }   // Zoomed in for talking (face focus)
      : { x: 0, y: 1.6, z: 1.4 };  // Default view (upper body focus) - slightly zoomed out
    
    // Use GSAP for smooth camera animation
    animationRef.current = gsap.to(cameraRef.current.position, {
      ...targetPosition,
      duration: 1,
      ease: 'power2.inOut',
      onUpdate: () => {
        // Look at the center of the model, slightly higher for better face focus
        cameraRef.current.lookAt(0, 1.7, 0);
      }
    });
    
    return () => {
      if (animationRef.current) {
        animationRef.current.kill();
      }
    };
  }, [cameraZoomed]);

  return (
    <group ref={groupRef}>
      <Environment preset="sunset" />
      <ambientLight intensity={1.0} />
      <directionalLight 
        position={[10, 10, 5]} 
        intensity={1.5} 
        castShadow 
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      
      {/* Reset position and scale to default */}
      <group 
        position={[0, 0.2, 0]}
        scale={[1, 1, 1]}
        rotation={[0, 0, 0]}
      >
        <Avatar />
      </group>
      
      <ContactShadows 
        position={[0, -0.5, 0]}
        opacity={0.3}  // Lighter shadow
        width={5}
        height={5}
        blur={1}
        far={3}
      />
    </group>
  );
};
