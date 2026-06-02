import { useRef, useState, useEffect } from "react";
import { useChat } from "../hooks/useChat";
import { Mic, StopCircle, Send, Loader2, ArrowLeft, Home, User, Settings, BarChart3, MessageSquare, Heart, Pill, Brain, Apple } from 'lucide-react';
import { AudioPlayer } from "./AudioPlayer";

export const UI = () => {
  const [input, setInput] = useState("");
  const [activeFeature, setActiveFeature] = useState("chat");
  const inputRef = useRef();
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
    if (isRecording) {
      await stopRecording();
    } else {
      try {
        await startRecording();
      } catch (err) {
        console.error('Recording error:', err);
      }
    }
  };

  // Feature Components
  const VitalsMonitoring = () => (
    <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 shadow-lg max-w-2xl mx-auto">
      <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Heart className="text-blue-500" size={24} />
        Vital Signs Monitoring
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white/50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Heart Rate</div>
          <div className="text-2xl font-bold text-blue-500">72 bpm</div>
          <div className="text-xs text-green-500">Normal</div>
        </div>
        <div className="bg-white/50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Blood Pressure</div>
          <div className="text-2xl font-bold text-blue-500">120/80</div>
          <div className="text-xs text-green-500">Normal</div>
        </div>
        <div className="bg-white/50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Temperature</div>
          <div className="text-2xl font-bold text-orange-500">98.6°F</div>
          <div className="text-xs text-green-500">Normal</div>
        </div>
        <div className="bg-white/50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Oxygen Level</div>
          <div className="text-2xl font-bold text-purple-500">98%</div>
          <div className="text-xs text-green-500">Normal</div>
        </div>
      </div>
      <button className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
        Update Vitals
      </button>
    </div>
  );

  const MedicationManagement = () => (
    <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 shadow-lg max-w-2xl mx-auto">
      <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Pill className="text-blue-500" size={24} />
        Medication Management
      </h3>
      <div className="space-y-3">
        <div className="bg-white/50 rounded-lg p-3 flex justify-between items-center">
          <div>
            <div className="font-semibold">Aspirin</div>
            <div className="text-sm text-gray-600">100mg - Once daily</div>
          </div>
          <button className="bg-green-500 text-white px-3 py-1 rounded text-sm">Taken</button>
        </div>
        <div className="bg-white/50 rounded-lg p-3 flex justify-between items-center">
          <div>
            <div className="font-semibold">Vitamin D</div>
            <div className="text-sm text-gray-600">1000 IU - Twice daily</div>
          </div>
          <button className="bg-yellow-500 text-white px-3 py-1 rounded text-sm">Due</button>
        </div>
        <div className="bg-white/50 rounded-lg p-3 flex justify-between items-center">
          <div>
            <div className="font-semibold">Metformin</div>
            <div className="text-sm text-gray-600">500mg - With meals</div>
          </div>
          <button className="bg-gray-400 text-white px-3 py-1 rounded text-sm">Upcoming</button>
        </div>
      </div>
      <button className="mt-4 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
        Add Medication
      </button>
    </div>
  );

  const MentalHealthSupport = () => (
    <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 shadow-lg max-w-2xl mx-auto">
      <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Brain className="text-purple-500" size={24} />
        Mental Health Support
      </h3>
      <div className="space-y-4">
        <div className="bg-white/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 mb-2">Today's Mood</div>
          <div className="flex gap-2">
            {['😊', '😐', '😔', '😰', '😴'].map((mood, i) => (
              <button key={i} className="text-2xl hover:scale-110 transition-transform">{mood}</button>
            ))}
          </div>
        </div>
        <div className="bg-white/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 mb-2">Stress Level</div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div className="bg-yellow-500 h-3 rounded-full" style={{width: '40%'}}></div>
          </div>
          <div className="text-xs text-gray-500 mt-1">Moderate</div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button className="bg-purple-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-purple-600 transition-colors">
            Breathing Exercise
          </button>
          <button className="bg-blue-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-600 transition-colors">
            Meditation Guide
          </button>
        </div>
      </div>
    </div>
  );

  const NutritionDiet = () => (
    <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 shadow-lg max-w-2xl mx-auto">
      <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Apple className="text-green-500" size={24} />
        Nutrition & Diet
      </h3>
      <div className="space-y-4">
        <div className="bg-white/50 rounded-lg p-4">
          <div className="text-sm text-gray-600 mb-2">Today's Calories</div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div className="bg-green-500 h-3 rounded-full" style={{width: '65%'}}></div>
          </div>
          <div className="text-xs text-gray-500 mt-1">1,300 / 2,000 cal</div>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="bg-white/50 rounded p-2">
            <div className="text-xs text-gray-600">Protein</div>
            <div className="font-bold text-blue-500">45g</div>
          </div>
          <div className="bg-white/50 rounded p-2">
            <div className="text-xs text-gray-600">Carbs</div>
            <div className="font-bold text-orange-500">180g</div>
          </div>
          <div className="bg-white/50 rounded p-2">
            <div className="text-xs text-gray-600">Fat</div>
            <div className="font-bold text-yellow-500">55g</div>
          </div>
          <div className="bg-white/50 rounded p-2">
            <div className="text-xs text-gray-600">Water</div>
            <div className="font-bold text-cyan-500">6 cups</div>
          </div>
        </div>
        <div className="space-y-2">
          <div className="text-sm font-semibold text-gray-700">Recommended Meals:</div>
          <div className="bg-white/50 rounded p-2 text-sm">🥗 Mixed Green Salad with Grilled Chicken</div>
          <div className="bg-white/50 rounded p-2 text-sm">🍎 Apple with Almond Butter</div>
          <div className="bg-white/50 rounded p-2 text-sm">🥣 Quinoa Bowl with Vegetables</div>
        </div>
      </div>
    </div>
  );

  const renderFeature = () => {
    switch(activeFeature) {
      case "vitals":
        return <VitalsMonitoring />;
      case "medication":
        return <MedicationManagement />;
      case "mental":
        return <MentalHealthSupport />;
      case "nutrition":
        return <NutritionDiet />;
      default:
        return null;
    }
  };


  return (
    <div className="h-screen w-full flex">
      {/* Left Sidebar Navigation */}
      <div className="w-16 h-full bg-white/80 backdrop-blur-sm shadow-lg flex flex-col items-center py-4 space-y-4 z-20 pointer-events-auto">
        <button
          onClick={() => window.open('http://localhost:9002/ar-interface', '_self')}
          className="p-3 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors"
          title="Back to AR Interface"
        >
          <ArrowLeft size={20} />
        </button>
        
        <div className="h-px w-10 bg-gray-300 my-2"></div>
        
        <button
          onClick={() => window.open('http://localhost:9002/dashboard', '_self')}
          className="p-3 rounded-lg hover:bg-gray-100 transition-colors"
          title="Dashboard"
        >
          <Home size={20} />
        </button>
        
        <button
          onClick={() => window.open('http://localhost:9002/vitals', '_self')}
          className="p-3 rounded-lg hover:bg-gray-100 transition-colors"
          title="Vital Signs"
        >
          <Heart size={20} />
        </button>
        
        <button
          onClick={() => window.open('http://localhost:9002/medication', '_self')}
          className="p-3 rounded-lg hover:bg-gray-100 transition-colors"
          title="Medication"
        >
          <Pill size={20} />
        </button>
        
        <button
          onClick={() => window.open('http://localhost:9002/mental-health', '_self')}
          className="p-3 rounded-lg hover:bg-gray-100 transition-colors"
          title="Mental Health"
        >
          <Brain size={20} />
        </button>
        
        <button
          onClick={() => window.open('http://localhost:9002/nutrition', '_self')}
          className="p-3 rounded-lg hover:bg-gray-100 transition-colors"
          title="Nutrition & Diet"
        >
          <Apple size={20} />
        </button>
        
        <div className="h-px w-10 bg-gray-300 my-2"></div>
        
        <button
          onClick={() => window.open('http://localhost:9002/consultation', '_self')}
          className="p-3 rounded-lg hover:bg-gray-100 transition-colors"
          title="Consultation"
        >
          <MessageSquare size={20} />
        </button>
        
        <button
          onClick={() => window.open('http://localhost:9002/profile', '_self')}
          className="p-3 rounded-lg hover:bg-gray-100 transition-colors"
          title="Profile"
        >
          <User size={20} />
        </button>
      </div>

      {/* Main Content - Chat Interface */}
      <div className="flex-1 flex flex-col justify-end p-4 overflow-hidden">
        <div className="w-full max-w-2xl mx-auto space-y-4 h-full flex flex-col justify-end pointer-events-auto">
          {error && (
            <div className="bg-blue-100 border-l-4 border-blue-500 text-blue-700 p-4 rounded">
              <p>{error}</p>
            </div>
          )}

          {message && (
            <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 shadow-lg animate-fade-in overflow-hidden">
              <div className="flex justify-between items-start gap-2">
                <p className="text-gray-800 flex-1 break-words max-w-full overflow-hidden text-ellipsis">{message.text}</p>
                <div className="flex items-center gap-2">
                  {message.audio && (
                    <AudioPlayer 
                      src={`data:audio/mp3;base64,${message.audio}`}
                      onEnded={onMessagePlayed}
                      className="text-blue-500 hover:text-blue-600"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          <form 
            onSubmit={handleSubmit}
            className={`flex items-center gap-2 bg-white/70 backdrop-blur-sm rounded-2xl p-3 shadow-xl transition-all duration-300 ${
              isRecording ? 'ring-2 ring-blue-500' : ''
            }`}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              className="flex-1 bg-transparent border-0 focus:ring-0 focus:outline-none px-3 py-2"
              disabled={loading || isRecording}
            />
            <button
              type="button"
              onClick={toggleRecording}
              className={`p-2 rounded-full transition-colors ${
                isRecording 
                  ? 'bg-blue-500 text-white hover:bg-blue-600' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
              disabled={loading}
              style={{ pointerEvents: 'auto' }}
            >
              {isRecording ? (
                <StopCircle size={24} />
              ) : (
                <Mic size={24} />
              )}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || loading || isRecording}
              className="p-2 rounded-full text-white bg-blue-500 hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ pointerEvents: 'auto' }}
            >
              {loading ? <Loader2 size={24} className="animate-spin" /> : <Send size={24} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UI;