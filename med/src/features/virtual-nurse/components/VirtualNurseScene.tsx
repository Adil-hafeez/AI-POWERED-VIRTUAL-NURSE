"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useVirtualNurseChat } from "../hooks/useVirtualNurseChat";
import { Volume2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function NurseModel() {
  const group = useRef<THREE.Group>(null);
  const gltf = useGLTF("/models/nurse-audio.glb");
  const { animations } = useGLTF("/models/animations.glb");
  const { actions } = useAnimations(animations, group);
  const [animation, setAnimation] = useState("Idle");

  const model = useMemo(() => {
    const clone = gltf.scene.clone();
    return clone;
  }, [gltf.scene]);

  useEffect(() => {
    try {
      // Stop all actions first
      Object.values(actions).forEach(action => {
        if (action) {
          action.stop();
          action.fadeOut(0.3);
        }
      });

      // Only allow Idle and Talking animations
      const allowedAnimations = ['Idle', 'Talking', 'Talk'];
      const actionToPlay = allowedAnimations.includes(animation) ? actions[animation] : actions['Idle'];
      
      if (actionToPlay) {
        actionToPlay.reset().fadeIn(0.3).play();
      }
      
      return () => {
        if (actionToPlay?.fadeOut) {
          actionToPlay.fadeOut(0.3);
        }
      };
    } catch (error) {
      console.error('Error playing animation:', error);
      return () => {};
    }
  }, [animation, actions]);

  return (
    <group ref={group} position={[0, -2.5, 0]} scale={2.5}>
      <primitive object={model} />
    </group>
  );
}

useGLTF.preload("/models/nurse-audio.glb");
useGLTF.preload("/models/animations.glb");

export default function VirtualNurseScene() {
  const { messages, loading, error, replayAudio, sendMessage } = useVirtualNurseChat();
  const [draft, setDraft] = useState("");
  const recentMessages = messages.slice(-3);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#fde6ee]">
      <Canvas camera={{ position: [0, 2, 1.2], fov: 85 }} shadows>
        <color attach="background" args={["#fde6ee"]} />
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[5, 10, 5]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <directionalLight position={[-3, 2, 2]} intensity={0.3} color="#ffebcd" />
        <Suspense fallback={null}>
          <NurseModel />
          <Environment preset="sunset" />
        <ContactShadows position={[0, 0, 0]} opacity={0.5} blur={2} far={5} width={8} height={8} />
        </Suspense>
      </Canvas>

      <div className="absolute inset-0 flex flex-col justify-between p-6">
        <div className="flex flex-col gap-3">
          {recentMessages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-xl rounded-[28px] border border-white/30 px-5 py-4 text-sm shadow-2xl backdrop-blur-xl ${
                msg.role === "user"
                  ? "self-end bg-white/85 text-slate-900"
                  : "self-start bg-white/50 text-slate-900"
              }`}
            >
              <p className="text-xs uppercase tracking-wide text-slate-600">
                {msg.role === "user" ? "You" : "Virtual Nurse"}
              </p>
              <p className="whitespace-pre-line leading-relaxed">{msg.content}</p>
              {msg.audioUrl && msg.role !== "user" && (
                <button
                  type="button"
                  onClick={() => replayAudio(msg.audioUrl)}
                  className="mt-2 inline-flex items-center gap-1 text-xs text-primary"
                >
                  <Volume2 className="h-3 w-3" /> Replay
                </button>
              )}
            </div>
          ))}
            {loading && (
            <div className="self-center rounded-[28px] bg-white/65 px-4 py-2 text-sm text-slate-700 shadow">
              Generating response…
            </div>
          )}
          {error && (
            <div className="self-center rounded-[28px] bg-destructive/80 px-4 py-2 text-sm text-destructive-foreground shadow">
              {error}
            </div>
          )}
        </div>

        <form
          className="pointer-events-auto flex flex-col gap-3 rounded-[28px] border border-white/40 bg-white/85 p-4 shadow-2xl backdrop-blur"
          onSubmit={(event) => {
            event.preventDefault();
            if (!draft.trim() || loading) return;
            void sendMessage(draft.trim());
            setDraft("");
          }}
        >
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Describe your symptoms or question"
            className="min-h-[78px] resize-none bg-transparent"
            disabled={loading}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={loading || !draft.trim()}>
              <Send className="mr-2 h-4 w-4" />
              Send
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
