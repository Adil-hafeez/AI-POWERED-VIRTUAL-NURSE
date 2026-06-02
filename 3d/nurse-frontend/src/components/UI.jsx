import { useRef, useState, useEffect } from "react";
import { useChat } from "../hooks/useChat";
import { Mic, StopCircle, Send, Loader2 } from 'lucide-react';
import { AudioPlayer } from "./AudioPlayer";

export const UI = () => {
  const [input, setInput] = useState("");
  const inputRef = useRef();
  
  console.log('🎤 UI component mounting...');
  
  const { 
    chat, 
    loading, 
    message, 
    onMessagePlayed,
    isRecording,
    startRecording,
    stopRecording,
    error
  } = useChat();

  console.log('🎤 UI component mounted, isRecording:', isRecording);

  // Remove the onInteraction effect since it's not needed
  // and was causing errors when not provided

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const userInput = input;
    setInput(""); // Clear input immediately for better UX
    try {
      await chat(userInput);
    } catch (error) {
      console.error('Chat error:', error);
    }
  };

  const toggleRecording = async () => {
    console.log('🎤 Toggle recording clicked, isRecording:', isRecording);
    console.log('🎤 startRecording function:', typeof startRecording);
    console.log('🎤 stopRecording function:', typeof stopRecording);
    
    if (isRecording) {
      console.log('🎤 Stopping recording...');
      await stopRecording();
    } else {
      console.log('🎤 Starting recording...');
      try {
        await startRecording();
      } catch (err) {
        console.error('❌ Recording error:', err);
      }
    }
  };


  return (
    <div className="h-full w-full flex flex-col justify-end p-4">
      <div className="w-full max-w-4xl mx-auto space-y-4 px-4">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4 rounded">
            <p>{error}</p>
          </div>
        )}

        {message && (
          <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 mb-4 shadow-lg max-w-2xl ml-auto animate-fade-in overflow-hidden">
            <div className="flex justify-between items-start gap-2">
              <p className="text-gray-800 flex-1 break-words max-w-full overflow-hidden text-ellipsis">{message.text}</p>
              <div className="flex items-center gap-2">
                {message.audioUrl && (
                  <AudioPlayer 
                    src={message.audioUrl} 
                    onEnded={onMessagePlayed}
                    className="text-blue-500 hover:text-blue-600"
                  />
                )}
                <button
                  onClick={onMessagePlayed}
                  className="text-gray-500 hover:text-gray-700 transition-colors p-1"
                  aria-label="Dismiss message"
                  disabled={loading}
                >
                  ×
                </button>
              </div>
            </div>
          </div>
        )}

        <form 
          onSubmit={handleSubmit}
          className={`flex items-center gap-2 bg-white/70 backdrop-blur-sm rounded-2xl p-2 shadow-xl pointer-events-auto transition-all duration-300 max-w-2xl mx-auto w-full`}
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything..."
            className="flex-1 px-4 py-3 bg-transparent outline-none text-gray-800 rounded-xl text-base"
            disabled={loading}
          />
          
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className={`p-2.5 rounded-xl transition-colors ${
                loading || !input.trim()
                  ? 'bg-gray-200 text-gray-400'
                  : 'bg-blue-500 text-white hover:bg-blue-600'
              }`}
              title="Send Message"
            >
              {loading ? (
                <Loader2 size={22} className="animate-spin" />
              ) : (
                <Send size={22} />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};