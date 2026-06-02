import { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";

// Add global test function immediately
window.testMicrophoneGlobal = async () => {
  console.log('🧪 Global microphone test...');
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error('❌ Microphone not supported in this browser');
      return false;
    }
    
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    console.log('✅ Microphone access granted');
    
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunks.push(e.data);
        console.log(`🧪 Test chunk: ${e.data.size} bytes`);
      }
    };
    
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'audio/webm' });
      console.log(`🧪 Test recording complete: ${blob.size} bytes`);
      stream.getTracks().forEach(track => track.stop());
    };
    
    recorder.start();
    console.log('🧪 Recording for 2 seconds...');
    setTimeout(() => {
      recorder.stop();
      console.log('🧪 Test complete!');
    }, 2000);
    
    return true;
  } catch (error) {
    console.error('❌ Global microphone test failed:', error);
    return false;
  }
};

// Audio playback utility
const playAudio = async (audioPath) => {
  try {
    // Use the full URL if the path is relative
    const fullUrl = audioPath.startsWith('http') 
      ? audioPath 
      : `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${audioPath}`;
    
    const audio = new Audio(fullUrl);
    
    // Handle audio playback errors
    const errorHandler = (error) => {
      console.error('Audio playback error:', error);
      audio.removeEventListener('error', errorHandler);
    };
    
    audio.addEventListener('error', errorHandler);
    
    // Play the audio and return a promise that resolves when playback completes or fails
    return new Promise((resolve, reject) => {
      const handleEnded = () => {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', errorHandler);
        resolve();
      };
      
      audio.addEventListener('ended', handleEnded);
      
      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.error('Error playing audio:', error);
          audio.removeEventListener('ended', handleEnded);
          audio.removeEventListener('error', errorHandler);
          reject(error);
        });
      }
    });
  } catch (error) {
    console.error('Error initializing audio playback:', error);
    throw error;
  }
};

const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3001";

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  console.log('🎤 ChatProvider initializing...');
  
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cameraZoomed, setCameraZoomed] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const audioContextRef = useRef(null);

  console.log('🎤 ChatProvider state initialized');

  // Clear error after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  const processAudioInput = async (audioBlob) => {
    console.log('🎤 Starting audio processing...');
    console.log(`🎤 Audio blob: type=${audioBlob.type}, size=${audioBlob.size} bytes`);
    
    const formData = new FormData();
    
    // Use the original audio blob without conversion to avoid issues
    formData.append('audio', audioBlob, `recording-${Date.now()}.webm`);
    
    try {
      console.log('🔍 Sending audio to STT service...');
      const sttResponse = await fetch(`${backendUrl}/api/speech/stt`, {
        method: 'POST',
        body: formData,
      });
      
      if (!sttResponse.ok) {
        const errorData = await sttResponse.json().catch(() => ({}));
        console.error('❌ STT API Error:', errorData);
        
        // If it's a billing or API key issue, show a helpful message
        if (errorData.message?.includes('billing') || errorData.message?.includes('API key')) {
          throw new Error('Speech-to-text service is temporarily unavailable. Please use text input for now.');
        }
        throw new Error(errorData.error || 'Failed to transcribe audio');
      }
      
      const { text } = await sttResponse.json();
      console.log(`✅ Transcription result: "${text}"`);
      
      if (!text) {
        throw new Error('No speech was detected in the recording');
      }
      return text;
    } catch (error) {
      console.error('❌ Error processing audio input:', error);
      
      // Show a more user-friendly error message
      if (error.message.includes('billing') || error.message.includes('temporarily unavailable')) {
        setError('🎤 Voice processing is currently unavailable. Please type your message instead.');
      } else {
        setError(error.message || 'Failed to process audio');
      }
      throw error;
    }
  };

  const playAudioResponse = useCallback(async (audioUrl) => {
    if (!audioUrl) return Promise.resolve();
    
    try {
      await playAudio(audioUrl);
    } catch (error) {
      console.error('Error playing audio response:', error);
      // Continue even if audio fails
    }
  }, []);

  const chat = useCallback(async (input, isAudio = false) => {
    if (loading) return;
    
    setLoading(true);
    setError(null);
    
    try {
      let text = input;
      
      // Process audio if input is an audio blob
      if (isAudio) {
        console.log('🎤 Processing voice input...');
        text = await processAudioInput(input);
        if (!text) {
          throw new Error('No speech detected in recording');
        }
        console.log(`📝 You said: "${text}"`);
      }

      // Add user message to chat (show what was said for voice input)
      const userMessage = { text, isUser: true, timestamp: new Date().toISOString() };
      setMessages(prev => [...prev, userMessage]);
      
      // Get AI response
      const response = await fetch(`${backendUrl}/api/ai/chat`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Expires': '0'
        },
        body: JSON.stringify({ 
          message: text,
          conversationHistory: messages
            .filter(m => m.text)
            .map(m => ({
              role: m.isUser ? 'user' : 'assistant',
              parts: [{ text: m.text }]
            }))
        }),
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          errorData = { error: errorText };
        }
        throw new Error(errorData.error || 'Failed to get response from server');
      }
      
      const data = await response.json();
      
      if (!data || (!data.text && !data.audioUrl)) {
        throw new Error('Invalid response format from server');
      }
      
      // Clean the response text to remove special characters that might be read literally
      const cleanText = (text) => {
        if (!text) return '';
        // Remove markdown formatting, asterisks, and other special characters
        return text
          .replace(/\*\*(.*?)\*\*/g, '$1')  // Remove **bold**
          .replace(/\*(.*?)\*/g, '$1')      // Remove *italic*
          .replace(/`(.*?)`/g, '$1')         // Remove `code`
          .replace(/[\*_~`#\[\](){}<>]/g, '') // Remove other markdown characters
          .replace(/\s+/g, ' ')              // Replace multiple spaces with a single space
          .trim();
      };
      
      const responseText = cleanText(data.text || data.response || 'No response text');
      const audioUrl = data.audioUrl;
      
      // Create AI message with both text and audio
      const aiMessage = {
        text: responseText,
        audioUrl: audioUrl,
        isUser: false,
        timestamp: new Date().toISOString()
      };
      
      // Update state with the AI's response
      setMessages(prev => [...prev, aiMessage]);
      setMessage(aiMessage);
      
      // Keep the camera zoomed in during the conversation
      setCameraZoomed(true);
      
      // Play the audio response if available
      if (audioUrl) {
        try {
          // Play audio without affecting camera zoom
          await playAudio(audioUrl);
        } catch (audioError) {
          console.error('Error playing audio response:', audioError);
          // Continue even if audio playback fails
        }
      }
      
      return aiMessage;
    } catch (error) {
      console.error('Error in chat:', error);
      setError(error.message || 'Failed to process your request');
      throw error;
    } finally {
      setLoading(false);
    }
  }, [loading, playAudio, messages]);

  const startRecording = useCallback(async () => {
    console.log('🎤 ===== START RECORDING FUNCTION CALLED =====');
    try {
      setError(null);
      console.log('🎤 Starting recording...');
      
      // First, test if microphone is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Microphone not supported in this browser');
      }
      
      console.log('🎤 Browser supports microphone');
      
      // Test microphone permissions first
      try {
        const testStream = await navigator.mediaDevices.getUserMedia({ 
          audio: true 
        });
        console.log('🎤 Microphone permission granted');
        
        // Immediately close the test stream
        testStream.getTracks().forEach(track => track.stop());
      } catch (permError) {
        console.error('❌ Microphone permission error:', permError);
        if (permError.name === 'NotAllowedError') {
          throw new Error('Microphone access denied. Please allow microphone access and refresh the page.');
        } else if (permError.name === 'NotFoundError') {
          throw new Error('No microphone found. Please connect a microphone and try again.');
        } else {
          throw new Error('Microphone error: ' + permError.message);
        }
      }
      
      // Initialize audio context if not already done
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      
      // Resume audio context in case it was suspended
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }
      
      console.log('🎤 Getting microphone stream...');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000
        } 
      });
      
      console.log('🎤 Microphone stream obtained');
      console.log(`🎤 Stream active: ${stream.active}`);
      console.log(`🎤 Audio tracks: ${stream.getAudioTracks().length}`);
      
      // Try different MIME types in order of preference
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
        'audio/wav'
      ];
      
      let supportedMimeType = null;
      for (const mimeType of mimeTypes) {
        if (MediaRecorder.isTypeSupported(mimeType)) {
          supportedMimeType = mimeType;
          console.log(`🎤 Supported format found: ${mimeType}`);
          break;
        }
      }
      
      if (!supportedMimeType) {
        throw new Error('No supported audio format found for recording');
      }
      
      console.log(`🎤 Using audio format: ${supportedMimeType}`);
      
      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: supportedMimeType,
        audioBitsPerSecond: 128000
      });
      
      console.log('🎤 MediaRecorder created');
      console.log(`🎤 MediaRecorder state: ${mediaRecorderRef.current.state}`);
      
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        console.log(`🎤 ondataavailable: ${e.data.size} bytes`);
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
          console.log(`🎤 Audio chunk received: ${e.data.size} bytes, total chunks: ${audioChunksRef.current.length}`);
        }
      };

      mediaRecorderRef.current.onstop = async () => {
        console.log(`🎤 MediaRecorder stopped`);
        console.log(`🎤 Processing ${audioChunksRef.current.length} chunks...`);
        
        try {
          if (audioChunksRef.current.length === 0) {
            throw new Error('No audio data recorded');
          }
          
          const audioBlob = new Blob(audioChunksRef.current, { 
            type: supportedMimeType 
          });
          
          console.log(`🎤 Created audio blob: ${audioBlob.size} bytes, type: ${audioBlob.type}`);
          
          if (audioBlob.size === 0) {
            throw new Error('Audio blob is empty');
          }
          
          console.log('🎤 Sending to chat function...');
          await chat(audioBlob, true);
        } catch (error) {
          console.error('❌ Error processing recording:', error);
          setError('Failed to process recording: ' + error.message);
        } finally {
          // Clean up the stream
          stream.getTracks().forEach(track => track.stop());
          console.log('🎤 Stream tracks stopped');
        }
      };

      mediaRecorderRef.current.onerror = (event) => {
        console.error('❌ MediaRecorder error:', event.error);
        setError('Recording error: ' + (event.error?.message || 'Unknown error'));
        stopRecording();
      };

      mediaRecorderRef.current.onstart = () => {
        console.log('🎤 MediaRecorder started');
      };

      console.log('🎤 Starting MediaRecorder...');
      mediaRecorderRef.current.start(100); // Collect data every 100ms
      setIsRecording(true);
      setCameraZoomed(true);
      console.log('🎤 Recording started successfully');
      
      // Auto-stop after 30 seconds
      setTimeout(() => {
        if (mediaRecorderRef.current?.state === 'recording') {
          console.log('🎤 Auto-stopping recording after 30 seconds');
          stopRecording();
        }
      }, 30000);
      
    } catch (err) {
      console.error("❌ Error starting recording:", err);
      setIsRecording(false);
      
      if (err.name === 'NotAllowedError') {
        setError('🎤 Microphone access denied. Please allow microphone access and refresh the page.');
      } else if (err.name === 'NotFoundError') {
        setError('🎤 No microphone found. Please connect a microphone and try again.');
      } else if (err.name === 'NotReadableError') {
        setError('🎤 Microphone is already in use by another application.');
      } else {
        setError('🎤 Failed to start recording: ' + err.message);
      }
      throw err;
    }
  }, [chat]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current?.state === 'recording') {
      console.log('🎤 Manually stopping recording...');
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    
    // Clean up audio context
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(console.error);
      audioContextRef.current = null;
    }
  }, []);

  // Add a simple test function for debugging
  const testMicrophone = useCallback(async () => {
    console.log('🧪 Testing microphone...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('✅ Microphone test passed');
      
      // Test recording for 2 seconds
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
          console.log(`🧪 Test chunk: ${e.data.size} bytes`);
        }
      };
      
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        console.log(`🧪 Test recording complete: ${blob.size} bytes`);
        stream.getTracks().forEach(track => track.stop());
      };
      
      recorder.start();
      setTimeout(() => recorder.stop(), 2000);
      
    } catch (error) {
      console.error('❌ Microphone test failed:', error);
    }
  }, []);

  // Add test function to window for manual testing
  if (typeof window !== 'undefined') {
    window.testMicrophone = testMicrophone;
  }

  const onMessagePlayed = useCallback(() => {
    // Only clear the current message, keep the camera zoomed
    setMessage(null);
    // Don't reset camera zoom here to keep the 3D model visible
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.error);
      }
      
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return (
    <ChatContext.Provider
      value={{
        chat,
        messages,
        message,
        onMessagePlayed,
        loading,
        cameraZoomed,
        setCameraZoomed,
        isRecording,
        startRecording,
        stopRecording,
        testMicrophone,
        error
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
};