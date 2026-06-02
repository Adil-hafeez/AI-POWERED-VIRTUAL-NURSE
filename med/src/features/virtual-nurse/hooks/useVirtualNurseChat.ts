"use client";

import React, { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

export type VirtualNurseMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  audioUrl?: string;
};

export interface VirtualNurseChatState {
  messages: VirtualNurseMessage[];
  loading: boolean;
  error: string | null;
  engaged: boolean;
  sendMessage: (content: string) => Promise<void>;
  dismissError: () => void;
  replayAudio: (audioUrl?: string) => void;
}

const introMessage: VirtualNurseMessage = {
  id: "intro",
  role: "assistant",
  content:
    "Hello, I'm Aura, your virtual nurse. You can ask me about symptoms, medications, or general health questions. I'm listening!",
};

const VirtualNurseChatContext = createContext<VirtualNurseChatState | null>(null);

export function useVirtualNurseChat(): VirtualNurseChatState {
  const context = useContext(VirtualNurseChatContext);
  if (!context) {
    throw new Error("useVirtualNurseChat must be used within VirtualNurseChatProvider");
  }
  return context;
}

type ProviderProps = {
  children: ReactNode;
};

export function VirtualNurseChatProvider({ children }: ProviderProps) {
  const [messages, setMessages] = useState<VirtualNurseMessage[]>([introMessage]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [engaged, setEngaged] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playAudio = useCallback((audioUrl?: string) => {
    if (!audioUrl) return;
    try {
      audioRef.current?.pause();
      audioRef.current = new Audio(audioUrl);
      audioRef.current.play().catch((err) => {
        console.warn("Audio playback failed", err);
      });
    } catch (err) {
      console.warn("Failed to initialize audio", err);
    }
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return;

    const trimmed = content.trim();
    const userMessage: VirtualNurseMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMessage]);
    setEngaged(true);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/virtual-nurse/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error || "Virtual nurse is unavailable right now.");
      }

      const assistantMessage: VirtualNurseMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: payload.text,
        audioUrl: payload.audio,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      playAudio(payload.audio);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error occured.");
    } finally {
      setLoading(false);
    }
  }, [playAudio]);

  const dismissError = useCallback(() => setError(null), []);

  const replayAudio = useCallback(
    (audioUrl?: string) => {
      playAudio(audioUrl);
    },
    [playAudio],
  );

  const value: VirtualNurseChatState = {
    messages,
    loading,
    error,
    engaged,
    sendMessage,
    dismissError,
    replayAudio,
  };

  return React.createElement(VirtualNurseChatContext.Provider, { value }, children);
}
