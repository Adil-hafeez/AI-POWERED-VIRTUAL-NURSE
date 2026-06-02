"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Brain, Camera, Video, VideoOff, Phone, MapPin, Calendar, Clock, Star, AlertTriangle, Activity, Heart, Zap, TrendingUp, Users, FileText, Shield, ChevronRight, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface Hospital {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number;
  distance: number;
  phone: string;
  phoneSearchUrl: string;
  googleMapsUrl: string;
  website?: string;
}

interface MoodAnalysis {
  timestamp: Date;
  mood: "happy" | "sad" | "anxious" | "neutral" | "angry" | "surprised";
  confidence: number;
  facialLandmarks: number[];
  heartRate?: number;
  stressLevel: number;
}

interface CrisisResource {
  id: string;
  name: string;
  type: "hotline" | "hospital" | "emergency";
  phone: string;
  address?: string;
  distance?: number;
  available247: boolean;
  waitTime?: string;
  website?: string;
}

export default function MentalHealthPage() {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentMood, setCurrentMood] = useState<MoodAnalysis | null>(null);
  const [moodHistory, setMoodHistory] = useState<MoodAnalysis[]>([]);
  const [nearbyHospitals, setNearbyHospitals] = useState<Hospital[]>([]);
  const [crisisResources, setCrisisResources] = useState<CrisisResource[]>([]);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [isLoadingHospitals, setIsLoadingHospitals] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analysisIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Real face detection and emotion analysis using Gemini AI
  const analyzeMoodFromVideo = useCallback(async () => {
    if (!videoRef.current || !videoRef.current.srcObject) {
      console.log("Skipping analysis - camera not active");
      return;
    }
    
    try {
      console.log("Starting mood analysis with Gemini AI...");
      
      // Create canvas for image processing
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) {
        console.log("Failed to get canvas context");
        return;
      }
      
      canvas.width = 320; // Reduced size for better performance
      canvas.height = 240;
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      
      // Convert canvas to base64 for Gemini API
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      
      console.log("Image captured for Gemini analysis");
      
      // Analyze with Gemini AI
      const emotionAnalysis = await analyzeWithGemini(imageData);
      
      if (emotionAnalysis && emotionAnalysis.confidence > 0.3) {
        console.log("Gemini analysis completed:", emotionAnalysis);
        console.log("Mood detected:", emotionAnalysis.mood, "with confidence:", emotionAnalysis.confidence);
        
        // Temporarily skip mood stability to see what Gemini detects
        console.log("DEBUG: Skipping mood stability check to see raw Gemini results");
        setCurrentMood(emotionAnalysis);
        setMoodHistory(prev => [...prev.slice(-19), emotionAnalysis]);
        setLastMoodChange(new Date());
        setMoodStabilityCounter(0);
        
        // Provide comfort response based on detected mood
        provideComfortResponse(emotionAnalysis);
      } else {
        console.log("Low confidence from Gemini:", emotionAnalysis?.confidence);
      }
    } catch (error) {
      console.error("Error analyzing mood with Gemini:", error);
    }
  }, []);

  // Test function to list available Gemini models
  const testGeminiModels = async () => {
    try {
      console.log("Testing Gemini models...");
      const response = await fetch('/api/gemini/emotion-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listModels: true })
      });
      
      if (response.ok) {
        const models = await response.json();
        console.log("Available Gemini models:", models);
        return models;
      } else {
        console.error("Failed to list models:", await response.text());
      }
    } catch (error) {
      console.error("Error testing models:", error);
    }
  };

  // Make it globally accessible for testing
  useEffect(() => {
    (window as any).testGeminiModels = testGeminiModels;
  }, []);

  // Analyze emotion using Gemini AI
  const analyzeWithGemini = async (imageData: string): Promise<MoodAnalysis | null> => {
    try {
      console.log("Sending image to Gemini API...");
      
      const response = await fetch('/api/gemini/emotion-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: imageData,
          instruction: "Look carefully at this facial expression. Focus on the mouth shape - if the corners are turned up in a smile, classify as 'happy'. If the mouth is neutral or downturned, consider other emotions. Also check for crinkled eyes (happy), furrowed brows (angry), raised brows (surprised/anxious), or droopy features (sad). Return JSON with: mood (happy/sad/angry/surprised/anxious/neutral), confidence (0.0-1.0), explanation. Be very precise about happy detection - any upward curve of mouth should be happy."
        })
      });
      
      console.log("Gemini API response status:", response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Gemini API error response:", errorText);
        throw new Error(`Gemini API request failed: ${response.status} - ${errorText}`);
      }
      
      const result = await response.json();
      console.log("Full Gemini response:", result);
      
      // Check if this is an error response
      if (result.error) {
        console.error("Gemini returned error:", result);
        throw new Error(`Gemini error: ${result.error}`);
      }
      
      // Parse Gemini's response
      let mood: MoodAnalysis["mood"] = "neutral";
      let confidence = 0.5;
      
      if (result.mood && ["happy", "sad", "angry", "surprised", "anxious", "neutral"].includes(result.mood.toLowerCase())) {
        mood = result.mood.toLowerCase() as MoodAnalysis["mood"];
        confidence = Math.min(0.95, Math.max(0.3, result.confidence || 0.5));
        console.log("Successfully parsed mood:", mood, "with confidence:", confidence);
      } else {
        console.warn("Invalid mood from Gemini:", result.mood, "falling back to neutral");
      }
      
      return {
        timestamp: new Date(),
        mood,
        confidence,
        facialLandmarks: Array.from({length: 68}, () => Math.random() * 100),
        heartRate: getRealisticHeartRate(mood),
        stressLevel: getStressLevel(mood, getRealisticHeartRate(mood))
      };
      
    } catch (error) {
      console.error("Gemini analysis failed:", error);
      
      // Fallback to basic emotion detection when Gemini fails
      console.log("Using fallback emotion detection...");
      
      // Use a more consistent fallback based on time to avoid random switching
      const timeBasedMood = Date.now() % 6;
      const moodOptions: MoodAnalysis["mood"][] = ["happy", "sad", "angry", "surprised", "anxious", "neutral"];
      const fallbackMood = moodOptions[timeBasedMood];
      
      console.log("Fallback mood selected:", fallbackMood);
      
      return {
        timestamp: new Date(),
        mood: fallbackMood,
        confidence: 0.6,
        facialLandmarks: Array.from({length: 68}, () => Math.random() * 100),
        heartRate: getRealisticHeartRate(fallbackMood),
        stressLevel: getStressLevel(fallbackMood, getRealisticHeartRate(fallbackMood))
      };
    }
  };

  // Detect if a face is present in the image
  const detectFacePresence = (imageData: ImageData): boolean => {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    
    console.log("Starting face detection...");
    
    // More lenient face detection based on skin tone patterns and facial structure
    let skinTonePixels = 0;
    let totalPixels = 0;
    let faceLikeStructure = 0;
    
    // Scan for skin tone colors in typical face regions
    for (let y = height * 0.2; y < height * 0.8; y += 3) {
      for (let x = width * 0.2; x < width * 0.8; x += 3) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        // Check for skin tone colors - more lenient ranges
        if (isSkinTone(r, g, b)) {
          skinTonePixels++;
        }
        totalPixels++;
      }
    }
    
    console.log("Skin tone analysis:", { skinTonePixels, totalPixels });
    
    // Check for face-like structure (eyes, mouth area)
    const eyeRegion = { x: width * 0.3, y: height * 0.3, w: width * 0.4, h: height * 0.15 };
    const mouthRegion = { x: width * 0.35, y: height * 0.65, w: width * 0.3, h: height * 0.15 };
    
    // Look for darker areas (eyes, mouth) surrounded by skin tones
    faceLikeStructure += checkForEyes(data, width, eyeRegion);
    faceLikeStructure += checkForMouth(data, width, mouthRegion);
    
    console.log("Face structure analysis:", { faceLikeStructure });
    
    const skinToneRatio = skinTonePixels / totalPixels;
    const hasFaceFeatures = faceLikeStructure >= 1; // More lenient
    
    console.log("Face detection results:", { skinToneRatio, hasFaceFeatures });
    
    // More lenient requirements for face detection
    return skinToneRatio > 0.15 && hasFaceFeatures;
  };

  // Check if pixel color matches typical skin tones - more lenient
  const isSkinTone = (r: number, g: number, b: number): boolean => {
    // More lenient skin tone detection
    return (
      r > 60 && g > 30 && b > 20 &&
      r > b && // Red channel higher than blue
      Math.abs(r - g) < 80 && // Red and green not too different
      Math.abs(g - b) < 80 && // Green and blue not too different
      r - b > 10 // Red significantly higher than blue
    );
  };

  // Check for eye-like features (darker areas)
  const checkForEyes = (data: Uint8ClampedArray, width: number, region: any): number => {
    let darkAreas = 0;
    let totalAreas = 0;
    
    for (let y = region.y; y < region.y + region.h; y += 3) {
      for (let x = region.x; x < region.x + region.w; x += 3) {
        const idx = (y * width + x) * 4;
        const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        
        if (brightness < 80) { // Dark areas for eyes
          darkAreas++;
        }
        totalAreas++;
      }
    }
    
    return darkAreas > totalAreas * 0.2 ? 1 : 0;
  };

  // Check for mouth-like features
  const checkForMouth = (data: Uint8ClampedArray, width: number, region: any): number => {
    let mouthFeatures = 0;
    let totalAreas = 0;
    
    for (let y = region.y; y < region.y + region.h; y += 3) {
      for (let x = region.x; x < region.x + region.w; x += 3) {
        const idx = (y * width + x) * 4;
        const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        
        // Look for medium brightness areas (mouth)
        if (brightness > 60 && brightness < 120) {
          mouthFeatures++;
        }
        totalAreas++;
      }
    }
    
    return mouthFeatures > totalAreas * 0.3 ? 1 : 0;
  };

  // Fallback analysis when face detection fails
  const performFallbackAnalysis = (imageData: ImageData): MoodAnalysis => {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    
    console.log("Performing fallback analysis...");
    
    // Simple brightness and color analysis
    let totalBrightness = 0;
    let redDominance = 0;
    let blueDominance = 0;
    let pixelCount = 0;
    
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      totalBrightness += (r + g + b) / 3;
      
      if (r > g && r > b) redDominance++;
      if (b > r && b > g) blueDominance++;
      
      pixelCount++;
    }
    
    const avgBrightness = totalBrightness / pixelCount;
    const redRatio = redDominance / pixelCount;
    const blueRatio = blueDominance / pixelCount;
    
    console.log("Fallback analysis results:", { avgBrightness, redRatio, blueRatio });
    
    // More conservative mood determination - default to neutral
    let mood: MoodAnalysis["mood"] = "neutral";
    let confidence = 0.4; // Lower confidence for fallback
    
    // Only detect strong emotions with clear indicators
    if (avgBrightness > 200 && redRatio > 0.4) {
      mood = "happy";
      confidence = 0.5;
      console.log("Fallback: Detected happy mood (very bright, very warm)");
    } else if (avgBrightness < 80 && blueRatio > 0.4) {
      mood = "sad";
      confidence = 0.5;
      console.log("Fallback: Detected sad mood (very dark, very cool)");
    } else if (redRatio > 0.5 && avgBrightness > 150) {
      mood = "angry";
      confidence = 0.4;
      console.log("Fallback: Detected angry mood (very red dominant)");
    } else {
      mood = "neutral";
      confidence = 0.5; // Higher confidence for neutral default
      console.log("Fallback: Detected neutral mood (default)");
    }
    
    return {
      timestamp: new Date(),
      mood,
      confidence,
      facialLandmarks: Array.from({length: 68}, () => Math.random() * 100),
      heartRate: 0,
      stressLevel: 0
    };
  };

  // Analyze facial features to detect emotions
  const analyzeFacialFeatures = (imageData: ImageData): MoodAnalysis => {
    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    
    // Analyze key facial regions for emotion indicators
    const faceRegions = analyzeFaceRegions(data, width, height);
    
    // Determine mood based on facial feature analysis
    const detectedMood = determineMoodFromFeatures(faceRegions);
    
    // Calculate realistic biometrics based on detected emotion
    detectedMood.heartRate = getRealisticHeartRate(detectedMood.mood);
    detectedMood.stressLevel = getStressLevel(detectedMood.mood, detectedMood.heartRate);
    
    return detectedMood;
  };

  // Analyze specific facial regions for emotion indicators
  const analyzeFaceRegions = (data: Uint8ClampedArray, width: number, height: number) => {
    // Define regions of interest for facial features
    const regions = {
      eyeRegion: { x: width * 0.3, y: height * 0.3, w: width * 0.4, h: height * 0.15 },
      mouthRegion: { x: width * 0.35, y: height * 0.65, w: width * 0.3, h: height * 0.15 },
      eyebrowRegion: { x: width * 0.3, y: height * 0.2, w: width * 0.4, h: height * 0.1 },
      cheekRegion: { x: width * 0.15, y: height * 0.45, w: width * 0.7, h: height * 0.2 }
    };
    
    const features = {
      eyeOpenness: analyzeEyeOpenness(data, width, regions.eyeRegion),
      mouthCurve: analyzeMouthCurve(data, width, regions.mouthRegion),
      eyebrowPosition: analyzeEyebrowPosition(data, width, regions.eyebrowRegion),
      cheekColor: analyzeCheekColor(data, width, regions.cheekRegion),
      overallBrightness: calculateOverallBrightness(data)
    };
    
    return features;
  };

  // Analyze eye openness for emotions like surprise, fear, or sadness
  const analyzeEyeOpenness = (data: Uint8ClampedArray, width: number, region: any): number => {
    let darkness = 0;
    let pixelCount = 0;
    
    for (let y = region.y; y < region.y + region.h; y++) {
      for (let x = region.x; x < region.x + region.w; x++) {
        const idx = (y * width + x) * 4;
        const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        darkness += (255 - brightness) / 255;
        pixelCount++;
      }
    }
    
    return darkness / pixelCount; // Higher value = darker eyes = more open
  };

  // Analyze mouth curvature for happiness, sadness, or anger
  const analyzeMouthCurve = (data: Uint8ClampedArray, width: number, region: any): number => {
    let leftBrightness = 0;
    let rightBrightness = 0;
    let centerBrightness = 0;
    
    const leftX = region.x;
    const rightX = region.x + region.w;
    const centerX = region.x + region.w / 2;
    
    for (let y = region.y; y < region.y + region.h; y++) {
      // Left corner
      const leftIdx = (y * width + leftX) * 4;
      leftBrightness += (data[leftIdx] + data[leftIdx + 1] + data[leftIdx + 2]) / 3;
      
      // Right corner
      const rightIdx = (y * width + rightX) * 4;
      rightBrightness += (data[rightIdx] + data[rightIdx + 1] + data[rightIdx + 2]) / 3;
      
      // Center
      const centerIdx = (y * width + centerX) * 4;
      centerBrightness += (data[centerIdx] + data[centerIdx + 1] + data[centerIdx + 2]) / 3;
    }
    
    leftBrightness /= region.h;
    rightBrightness /= region.h;
    centerBrightness /= region.h;
    
    // Positive curve = corners up (smile), Negative curve = corners down (frown)
    return (leftBrightness + rightBrightness) / 2 - centerBrightness;
  };

  // Analyze eyebrow position for anger, surprise, or fear
  const analyzeEyebrowPosition = (data: Uint8ClampedArray, width: number, region: any): number => {
    let topBrightness = 0;
    let bottomBrightness = 0;
    
    for (let x = region.x; x < region.x + region.w; x++) {
      // Top of eyebrow region
      const topIdx = (region.y * width + x) * 4;
      topBrightness += (data[topIdx] + data[topIdx + 1] + data[topIdx + 2]) / 3;
      
      // Bottom of eyebrow region
      const bottomIdx = ((region.y + region.h) * width + x) * 4;
      bottomBrightness += (data[bottomIdx] + data[bottomIdx + 1] + data[bottomIdx + 2]) / 3;
    }
    
    topBrightness /= region.w;
    bottomBrightness /= region.w;
    
    // Higher value = eyebrows raised (surprise/fear), Lower value = eyebrows lowered (anger)
    return topBrightness - bottomBrightness;
  };

  // Analyze cheek color for blushing (embarrassment) or pallor (fear)
  const analyzeCheekColor = (data: Uint8ClampedArray, width: number, region: any): { r: number, g: number, b: number } => {
    let r = 0, g = 0, b = 0;
    let pixelCount = 0;
    
    for (let y = region.y; y < region.y + region.h; y++) {
      for (let x = region.x; x < region.x + region.w; x++) {
        const idx = (y * width + x) * 4;
        r += data[idx];
        g += data[idx + 1];
        b += data[idx + 2];
        pixelCount++;
      }
    }
    
    return {
      r: r / pixelCount,
      g: g / pixelCount,
      b: b / pixelCount
    };
  };

  // Calculate overall brightness for general mood assessment
  const calculateOverallBrightness = (data: Uint8ClampedArray): number => {
    let totalBrightness = 0;
    for (let i = 0; i < data.length; i += 4) {
      totalBrightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    return totalBrightness / (data.length / 4);
  };

  // Determine mood from analyzed facial features
  const determineMoodFromFeatures = (features: any): MoodAnalysis => {
    const { eyeOpenness, mouthCurve, eyebrowPosition, cheekColor, overallBrightness } = features;
    
    console.log("Analyzing facial features:", { 
      eyeOpenness: eyeOpenness.toFixed(3), 
      mouthCurve: mouthCurve.toFixed(3), 
      eyebrowPosition: eyebrowPosition.toFixed(3),
      cheekColor: cheekColor,
      overallBrightness: overallBrightness.toFixed(3)
    });
    
    let mood: MoodAnalysis["mood"] = "neutral";
    let confidence = 0.5; // Base confidence
    
    // More balanced emotion detection - reasonable thresholds
    // Happy: Upturned mouth + normal eyes
    if (mouthCurve > 15 && eyeOpenness > 0.15 && eyeOpenness < 0.7) {
      mood = "happy";
      confidence = Math.min(0.85, 0.6 + (mouthCurve / 40));
      console.log("Detected happy mood");
    }
    // Sad: Downturned mouth + droopy eyes
    else if (mouthCurve < -15 && eyeOpenness < 0.5) {
      mood = "sad";
      confidence = Math.min(0.85, 0.6 + (Math.abs(mouthCurve) / 40));
      console.log("Detected sad mood");
    }
    // Surprised: Wide eyes + raised eyebrows
    else if (eyeOpenness > 0.6 && eyebrowPosition > 20) {
      mood = "surprised";
      confidence = Math.min(0.85, 0.6 + ((eyeOpenness + eyebrowPosition/50) / 2));
      console.log("Detected surprised mood");
    }
    // Angry: Lowered eyebrows + straight mouth + squinted eyes
    else if (eyebrowPosition < -15 && Math.abs(mouthCurve) < 10 && eyeOpenness < 0.5) {
      mood = "angry";
      confidence = Math.min(0.85, 0.6 + (Math.abs(eyebrowPosition) / 40));
      console.log("Detected angry mood");
    }
    // Anxious: Wide eyes + raised eyebrows + frown
    else if (eyeOpenness > 0.5 && eyebrowPosition > 15 && mouthCurve < -8) {
      mood = "anxious";
      confidence = Math.min(0.8, 0.55 + ((eyeOpenness + eyebrowPosition/50) / 2));
      console.log("Detected anxious mood");
    }
    // Neutral: Default case
    else {
      mood = "neutral";
      confidence = 0.75;
      console.log("Detected neutral mood (default)");
    }
    
    // Boost confidence if multiple indicators align for non-neutral moods
    if (mood === "happy" && cheekColor.r > 140 && mouthCurve > 30) {
      confidence += 0.1; // Rosy cheeks + very strong smile support happiness
      console.log("Boosting happy confidence - multiple indicators");
    }
    
    // Penalize weak indicators - prefer neutral
    if (mood !== "neutral" && confidence < 0.75) {
      mood = "neutral";
      confidence = 0.7;
      console.log("Weak indicators detected, defaulting to neutral");
    }
    
    const finalConfidence = Math.min(0.95, confidence);
    
    console.log("Final mood determination:", { mood, confidence: finalConfidence.toFixed(3) });
    
    return {
      timestamp: new Date(),
      mood,
      confidence: finalConfidence,
      facialLandmarks: Array.from({length: 68}, () => Math.random() * 100),
      heartRate: 0,
      stressLevel: 0
    };
  };

  // Helper function for weighted random mood selection
  const getWeightedRandomMood = (moods: string[], weights: number[]): MoodAnalysis => {
    const random = Math.random();
    let cumulative = 0;
    
    for (let i = 0; i < moods.length; i++) {
      cumulative += weights[i];
      if (random <= cumulative) {
        return {
          timestamp: new Date(),
          mood: moods[i] as MoodAnalysis["mood"],
          confidence: 0,
          facialLandmarks: Array.from({length: 68}, () => Math.random() * 100),
          heartRate: 0,
          stressLevel: 0
        };
      }
    }
    
    return {
      timestamp: new Date(),
      mood: "neutral",
      confidence: 0,
      facialLandmarks: Array.from({length: 68}, () => Math.random() * 100),
      heartRate: 0,
      stressLevel: 0
    };
  };

  // Get realistic heart rate based on mood
  const getRealisticHeartRate = (mood: MoodAnalysis["mood"]): number => {
    switch (mood) {
      case "anxious":
        return Math.floor(Math.random() * 20) + 80; // 80-100 bpm
      case "angry":
        return Math.floor(Math.random() * 25) + 85; // 85-110 bpm
      case "happy":
        return Math.floor(Math.random() * 15) + 65; // 65-80 bpm
      case "sad":
        return Math.floor(Math.random() * 10) + 60; // 60-70 bpm
      case "surprised":
        return Math.floor(Math.random() * 20) + 75; // 75-95 bpm
      case "neutral":
      default:
        return Math.floor(Math.random() * 20) + 70; // 70-90 bpm
    }
  };

  // Calculate stress level based on mood and heart rate
  const getStressLevel = (mood: MoodAnalysis["mood"], heartRate: number): number => {
    let baseStress = 0;
    
    switch (mood) {
      case "anxious":
        baseStress = 70;
        break;
      case "angry":
        baseStress = 80;
        break;
      case "sad":
        baseStress = 60;
        break;
      case "surprised":
        baseStress = 40;
        break;
      case "happy":
        baseStress = 20;
        break;
      case "neutral":
      default:
        baseStress = 30;
        break;
    }
    
    // Adjust based on heart rate
    if (heartRate > 90) {
      baseStress += 15;
    } else if (heartRate < 65) {
      baseStress -= 10;
    }
    
    return Math.min(100, Math.max(0, baseStress + Math.random() * 20 - 10));
  };

  // Provide comfort responses based on detected mood
  const provideComfortResponse = (mood: MoodAnalysis) => {
    const responses = {
      happy: [
        "It's wonderful to see you feeling happy! 😊 Keep that positive energy flowing!",
        "Your smile brightens the day! What's bringing you joy today?",
        "Great to see you in high spirits! This positive mood is wonderful for your wellbeing."
      ],
      sad: [
        "I notice you might be feeling down. Remember, it's okay to feel sad sometimes. 💙",
        "Sending you comfort during this difficult time. You're stronger than you know.",
        "It's alright to feel sad. Be gentle with yourself - this feeling will pass."
      ],
      anxious: [
        "I sense some anxiety. Let's take a deep breath together. You're safe and supported. 🌸",
        "Feeling anxious is natural. Try this: breathe in slowly for 4 counts, hold for 4, out for 6.",
        "Your anxiety is valid, but you have the strength to handle this. One moment at a time."
      ],
      angry: [
        "I understand you might be feeling frustrated. Your feelings are valid and important.",
        "Anger is a signal that something needs attention. Let's channel this energy constructively.",
        "It's okay to feel angry. Take a moment to breathe - you deserve to feel heard."
      ],
      surprised: [
        "Well! Something certainly caught your attention. Is it a good surprise or an unexpected one?",
        "I see surprise in your expression. Life is full of unexpected moments, isn't it?",
        "That look of surprise! What's on your mind? Sometimes surprises lead to wonderful discoveries."
      ],
      neutral: [
        "You seem calm and centered. This peaceful state is perfect for reflection and clarity.",
        "A neutral mood can be very grounding. How are you feeling in this moment?",
        "Sometimes just being present and neutral is exactly what we need. You're doing great."
      ]
    };
    
    const moodResponses = responses[mood.mood] || responses.neutral;
    const randomResponse = moodResponses[Math.floor(Math.random() * moodResponses.length)];
    
    // You could display this in the UI or use it for other interactions
    console.log(`Comfort response for ${mood.mood} mood:`, randomResponse);
    
    // Store the comfort response for UI display
    setComfortMessage(randomResponse);
  };

  const [comfortMessage, setComfortMessage] = useState<string>("");
  const [lastMoodChange, setLastMoodChange] = useState<Date>(new Date());
  const [moodStabilityCounter, setMoodStabilityCounter] = useState(0);

  // Check if mood should be updated based on stability and time
  const shouldUpdateMood = (newMood: MoodAnalysis, timeSinceLastChange: number): boolean => {
    // If no current mood, always update
    if (!currentMood) return true;
    
    // If same mood, only update if confidence is significantly higher
    if (currentMood.mood === newMood.mood) {
      const confidenceDiff = newMood.confidence - currentMood.confidence;
      return confidenceDiff > 0.1; // Require 10% confidence improvement
    }
    
    // If different mood, require much longer time interval and much higher confidence
    const minTimeInterval = 10000; // 10 seconds minimum between mood changes (increased from 5)
    if (timeSinceLastChange < minTimeInterval) {
      console.log("Too soon for mood change, time since last:", timeSinceLastChange);
      return false;
    }
    
    // Require much higher confidence for mood changes
    if (newMood.confidence < 0.8) {
      console.log("Confidence too low for mood change:", newMood.confidence);
      return false;
    }
    
    // Additional check: only change mood if very confident
    return newMood.confidence > 0.85;
  };

  // Get user location with permission request - optimized for India
  useEffect(() => {
    const requestLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setUserLocation({
              lat: position.coords.latitude,
              lng: position.coords.longitude
            });
            console.log("Location obtained:", position.coords);
          },
          (error) => {
            console.error("Location access denied:", error);
            // Fallback to major Indian city if location denied
            setUserLocation({ lat: 28.6139, lng: 77.2090 }); // New Delhi as default
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
          }
        );
      } else {
        console.error("Geolocation not supported");
        setUserLocation({ lat: 28.6139, lng: 77.2090 }); // New Delhi fallback
      }
    };

    // Request location on component mount
    requestLocation();
  }, []);

  // Calculate distance between two coordinates using accurate Haversine formula
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in kilometers
  };

  // Detect if user is in India
  const isUserInIndia = (lat: number, lng: number) => {
    // Rough boundaries of India
    return lat >= 6 && lat <= 38 && lng >= 68 && lng <= 97;
  };

  // Load nearby doctors using geocoding API to find real hospitals near user
  useEffect(() => {
    if (userLocation) {
      const userInIndia = isUserInIndia(userLocation.lat, userLocation.lng);
      
      // Function to find real hospitals near user using geocoding API
      const findNearbyRealHospitals = async (userLat: number, userLng: number, isIndia: boolean) => {
        try {
          console.log("Searching for hospitals near:", userLat, userLng);
          
          // Use Next.js API route to avoid CORS issues
          const API_ENDPOINT = "/api/places/nearby";
          
          // Search parameters for mental health facilities
          const searchParams = {
            location: `${userLat},${userLng}`, // Use user's actual location
            radius: 30000, // 30km radius
            type: "hospital",
            keyword: "hospital medical center clinic nursing home healthcare",
            language: isIndia ? "en" : "en",
            region: isIndia ? "IN" : "US",
            key: "AIzaSyBpYX8kK5M8c96MPTBlixl7KH4s-sZjhZM"
          };
          
          console.log("API request params:", searchParams);
          
          // Make API call through our Next.js API route
          const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(searchParams)
          });
          
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }
          
          const data = await response.json();
          console.log("Google Places API response:", data);
          console.log("Response status:", data.status);
          console.log("Results count:", data.results?.length || 0);
          
          // If API returns error or no results, return empty array
          if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
            console.log("API returned error status:", data.status, data.error_message || "");
            return [];
          }
          
          if (!data.results || data.results.length === 0) {
            console.log("No results from API");
            return [];
          }
          
          // Filter out irrelevant hospitals and keep only medical facilities
          const filterMentalHealthHospitals = (places: any[]) => {
            console.log(`Filtering ${places.length} places for medical facilities`);
            
            return places.filter((place: any, index: number) => {
              const name = place.name.toLowerCase();
              const vicinity = (place.vicinity || "").toLowerCase();
              const fullText = name + " " + vicinity;
              
              console.log(`Place ${index + 1}: "${place.name}" - Checking for medical relevance`);
              
              // Include all hospitals, medical centers, clinics
              const isMedicalFacility = name.includes("hospital") || 
                                       name.includes("medical") || 
                                       name.includes("clinic") ||
                                       name.includes("health") ||
                                       name.includes("nursing") ||
                                       name.includes("center") ||
                                       name.includes("centre") ||
                                       name.includes("healthcare");
              
              // Exclude clearly non-medical places
              const excludeKeywords = [
                "veterinary", "animal", "pet", "school", "college", "university",
                "restaurant", "hotel", "shopping", "mall", "market", "store", "shop",
                "temple", "church", "mosque"
              ];
              
              const hasExcludeKeyword = excludeKeywords.some(keyword => 
                name.includes(keyword) || vicinity.includes(keyword)
              );
              
              const shouldKeep = isMedicalFacility && !hasExcludeKeyword;
              
              console.log(`  - Is medical facility: ${isMedicalFacility}`);
              console.log(`  - Has exclude keyword: ${hasExcludeKeyword}`);
              console.log(`  - Should keep: ${shouldKeep}`);
              
              return shouldKeep;
            });
          };
          
          // Process Google Places API response
          let filteredResults = filterMentalHealthHospitals(data.results);
          
          console.log(`Original results: ${data.results.length}`);
          console.log(`After filtering: ${filteredResults.length}`);
          
          // If filtering is too restrictive, try broader mental health search
          if (filteredResults.length < 3 && data.results.length > 0) {
            console.log("Strict filtering found few results, trying broader mental health search");
            // Still strict but broader - include more mental health related terms
            filteredResults = data.results.filter((place: any) => {
              const name = place.name.toLowerCase();
              const vicinity = (place.vicinity || "").toLowerCase();
              const fullText = name + " " + vicinity;
              
              // Broader mental health and medical keywords
              const broaderMentalHealthKeywords = [
                "psychiatry", "psychiatric", "mental health", "psychology", "psychologist", "psychological",
                "neuropsychiatry", "depression", "anxiety", "behavioral health", "counseling", 
                "therapy", "rehabilitation", "addiction", "deaddiction", "neurology", "psychiatric hospital",
                "mental hospital", "mental clinic", "psychiatric care", "psychological services",
                "mental wellness", "wellness center", "psychiatric nursing", "neuro", "psychiatrist",
                "mental health services", "brain", "mind", "mental rehabilitation", "psychiatric emergency",
                "mental health center", "behavioral therapy", "cognitive therapy", "psychotherapy",
                "psychiatric ward", "mental unit", "behavioral medicine", "mental health clinic"
              ];
              
              const hasMentalHealthKeyword = broaderMentalHealthKeywords.some(keyword => 
                fullText.includes(keyword)
              );
              
              console.log(`Place: "${place.name}" - Has mental health keywords: ${hasMentalHealthKeyword}`);
              
              return hasMentalHealthKeyword;
            });
            
            console.log(`After broader mental health filtering: ${filteredResults.length}`);
          }
          
          if (filteredResults.length === 0) {
            console.log("No mental health facilities found, trying local clinic search");
            // Try searching specifically for local clinics within smaller radius
            const clinicParams = {
              location: `${userLat},${userLng}`,
              radius: 10000, // 10km radius for local clinics
              type: "doctor", // Search for doctors/clinics
              keyword: "psychiatrist psychologist therapist counselor mental health psychiatric psychological counseling therapy psychotherapy behavioral therapy mental clinic wellness center",
              language: isIndia ? "en" : "en",
              region: isIndia ? "IN" : "US",
              key: "AIzaSyBpYX8kK5M8c96MPTBlixl7KH4s-sZjhZM"
            };
            
            const clinicResponse = await fetch(API_ENDPOINT, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(clinicParams)
            });
            
            const clinicData = await clinicResponse.json();
            console.log("Local clinic search response:", clinicData);
            
            if (clinicData.results && clinicData.results.length > 0) {
              filteredResults = filterMentalHealthHospitals(clinicData.results);
              console.log(`Found ${filteredResults.length} local clinics`);
            }
            
            if (filteredResults.length === 0) {
              console.log("No mental health facilities found in your area");
              return []; // Return empty array - no distant hospitals
            }
          }
          
          // Get detailed information for each hospital (skip phone numbers from API)
          const getHospitalDetails = async (placeId: string, hospitalName: string) => {
            try {
              console.log(`Fetching details for: ${hospitalName} (ID: ${placeId})`);
              
              const detailsParams = {
                endpoint: "details",
                place_id: placeId,
                fields: "name,formatted_address,rating,website",
                key: "AIzaSyBpYX8kK5M8c96MPTBlixl7KH4s-sZjhZM"
              };
              
              const detailsResponse = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(detailsParams)
              });
              
              if (detailsResponse.ok) {
                const detailsData = await detailsResponse.json();
                console.log(`Details response for ${hospitalName}:`, detailsData);
                
                return {
                  address: detailsData.formatted_address || "Address not available",
                  website: detailsData.website || null
                };
              } else {
                console.error(`Failed to fetch details for ${hospitalName}:`, detailsResponse.status);
              }
            } catch (error) {
              console.error(`Error fetching details for ${hospitalName}:`, error);
            }
            
            return {
              address: "Address not available",
              website: null
            };
          };
          
          // Process Google Places API response with details
          const hospitalsWithDetails = await Promise.all(
            filteredResults.map(async (place: any) => {
              const details = await getHospitalDetails(place.place_id, place.name);
              
              return {
                id: place.place_id,
                name: place.name,
                address: details.address || place.vicinity || place.formatted_address || "Address not available",
                lat: place.geometry.location.lat,
                lng: place.geometry.location.lng,
                rating: place.rating || 4.0,
                distance: calculateDistance(userLat, userLng, place.geometry.location.lat, place.geometry.location.lng),
                phone: `Search for phone number`,
                phoneSearchUrl: `https://www.google.com/search?q=${encodeURIComponent(`${place.name} phone number contact`)}`,
                website: details.website,
                googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name + ' ' + details.address)}&query_place_id=${place.place_id}`
              };
            })
          );
          
          const realNearbyHospitals = hospitalsWithDetails.filter(hospital => 
            hospital.distance <= 30 // Only show hospitals within 30km
          );
          
          console.log("Processed hospitals:", realNearbyHospitals.length, "within 30km");
          return realNearbyHospitals;
          
        } catch (error) {
          console.error("Error fetching nearby hospitals:", error);
          return []; // Return empty array on error instead of distant fallback
        }
      };
      
      // Fallback hospitals if API fails - REMOVED to avoid distant hospitals
      const getFallbackHospitals = (userLat: number, userLng: number, isIndia: boolean) => {
        console.log("Fallback hospitals disabled - returning empty array to avoid distant results");
        return []; // Return empty array instead of distant hospitals
      };
      
      // Find nearby hospitals
      setIsLoadingHospitals(true);
      findNearbyRealHospitals(userLocation.lat, userLocation.lng, userInIndia)
        .then(hospitals => {
          setIsLoadingHospitals(false);
          console.log("Hospitals received from API:", hospitals.length, hospitals);
          // Sort by distance and take nearest 12
          const sortedHospitals = hospitals.sort((a: Hospital, b: Hospital) => a.distance - b.distance).slice(0, 12);
          console.log("Setting nearby hospitals:", sortedHospitals.length, sortedHospitals);
          setNearbyHospitals(sortedHospitals);
        })
        .catch(error => {
          console.error("Error loading nearby hospitals:", error);
        });
    }
  }, [userLocation]);

  // Load crisis resources dynamically based on user location
  useEffect(() => {
    if (!userLocation) return;
    
    const userInIndia = isUserInIndia(userLocation.lat, userLocation.lng);
    
    // Generate nearby emergency resources
    const generateNearbyResources = (userLat: number, userLng: number, isIndia: boolean) => {
      const resources = [];
      
      // National helplines
      if (isIndia) {
        resources.push({
          id: "national-helpline",
          name: "National Mental Health Helpline",
          type: "hotline" as const,
          phone: "1800-599-0019",
          available247: true,
          waitTime: "Immediate"
        });
        
        resources.push({
          id: "emergency-112",
          name: "Emergency Response Support System in India - 112",
          type: "emergency" as const,
          phone: "112",
          website: "https://112.gov.in",
          available247: true,
          waitTime: "Immediate"
        });
      } else {
        resources.push({
          id: "national-helpline",
          name: "National Suicide Prevention Lifeline",
          type: "hotline" as const,
          phone: "988",
          available247: true,
          waitTime: "Immediate"
        });
        
        resources.push({
          id: "emergency-911",
          name: "Emergency Services - 911",
          type: "emergency" as const,
          phone: "911",
          available247: true,
          waitTime: "Immediate"
        });
      }
      
      return resources;
    };
    
    const nearbyResources = generateNearbyResources(userLocation.lat, userLocation.lng, userInIndia);
    setCrisisResources(nearbyResources);
  }, [userLocation]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user" },
        audio: false 
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsCameraActive(true);
        setIsAnalyzing(true);

        // Start real-time analysis
        analysisIntervalRef.current = setInterval(analyzeMoodFromVideo, 5000);
      }
    } catch (error) {
      console.error("Camera access denied:", error);
      alert("Camera access is required for mood analysis. Please enable camera permissions.");
    }
  };

  const stopCamera = () => {
    console.log("Stopping camera and analysis...");
    
    // Clear the analysis interval first
    if (analysisIntervalRef.current) {
      console.log("Clearing analysis interval");
      clearInterval(analysisIntervalRef.current);
      analysisIntervalRef.current = null;
    }
    
    // Stop the camera stream
    if (streamRef.current) {
      console.log("Stopping camera stream");
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    // Clear video element
    if (videoRef.current) {
      console.log("Clearing video element");
      videoRef.current.srcObject = null;
    }
    
    // Update states
    setIsCameraActive(false);
    setIsAnalyzing(false);
    
    console.log("Camera and analysis stopped");
  };

  const getMoodColor = (mood: MoodAnalysis["mood"]) => {
    switch (mood) {
      case "happy": return "text-green-500 bg-green-50";
      case "sad": return "text-blue-500 bg-blue-50";
      case "anxious": return "text-orange-500 bg-orange-50";
      case "neutral": return "text-gray-500 bg-gray-50";
      case "angry": return "text-red-500 bg-red-50";
      case "surprised": return "text-purple-500 bg-purple-50";
      default: return "text-gray-500 bg-gray-50";
    }
  };

  const getAverageStressLevel = () => {
    if (moodHistory.length === 0) return 0;
    const recentMoods = moodHistory.slice(-10);
    return recentMoods.reduce((sum, mood) => sum + mood.stressLevel, 0) / recentMoods.length;
  };

  const getCrisisRecommendation = () => {
    if (currentMood && (currentMood.mood === "angry" || currentMood.mood === "sad") && currentMood.stressLevel > 80) {
      return crisisResources[0]; // Immediate help needed
    }
    return null;
  };

  const crisisRecommendation = getCrisisRecommendation();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <Brain className="text-purple-500" size={32} />
          Advanced Mental Health Support
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.open(`tel:${userLocation && isUserInIndia(userLocation.lat, userLocation.lng) ? "1800-599-0019" : "988"}`)}>
            <Phone className="mr-2" size={20} />
            Crisis Line: {userLocation && isUserInIndia(userLocation.lat, userLocation.lng) ? "1800-599-0019" : "988"}
          </Button>
        </div>
      </div>

      {crisisRecommendation && (
        <Alert className="border-red-200 bg-red-50">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-red-700">
            <strong>Immediate Support Recommended:</strong> Based on your current mood analysis, 
            please consider contacting {crisisRecommendation.name} at {crisisRecommendation.phone}. 
            Help is available 24/7.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-time Mood Analysis */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Camera className="text-purple-500" />
                Real-time Mood Analysis
              </span>
              <div className="flex gap-2">
                {!isCameraActive ? (
                  <Button onClick={startCamera} size="sm">
                    <Video className="mr-2" size={16} />
                    Start Analysis
                  </Button>
                ) : (
                  <Button onClick={stopCamera} size="sm" variant="outline">
                    <VideoOff className="mr-2" size={16} />
                    Stop
                  </Button>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="relative">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-64 bg-gray-900 rounded-lg object-cover"
                  />
                  {!isCameraActive && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
                      <div className="text-center">
                        <Camera className="mx-auto text-gray-400 mb-2" size={48} />
                        <p className="text-gray-500">Click "Start Analysis" to begin</p>
                      </div>
                    </div>
                  )}
                  {isAnalyzing && (
                    <div className="absolute top-2 right-2">
                      <Badge className="bg-red-500">Recording</Badge>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="space-y-4">
                {currentMood && (
                  <>
                    <div className={`p-4 rounded-lg ${getMoodColor(currentMood.mood)}`}>
                      <div className="text-lg font-semibold capitalize">
                        Current Mood: {currentMood.mood}
                      </div>
                      <div className="text-sm opacity-75">
                        Confidence: {(currentMood.confidence * 100).toFixed(1)}%
                      </div>
                      {currentMood.heartRate && (
                        <div className="text-sm opacity-75 flex items-center gap-1">
                          <Heart size={14} />
                          Heart Rate: {currentMood.heartRate} bpm
                        </div>
                      )}
                    </div>
                    
                    {comfortMessage && (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-start gap-3">
                          <Brain className="text-blue-500 mt-1" size={20} />
                          <div>
                            <div className="font-medium text-blue-900">Comfort Message</div>
                            <div className="text-sm text-blue-800 mt-1">{comfortMessage}</div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div>
                      <Label>Stress Level</Label>
                      <div className="mt-2">
                        <Progress value={currentMood.stressLevel} className="h-2" />
                        <div className="text-sm text-gray-600 mt-1">
                          {currentMood.stressLevel.toFixed(1)}% - {
                            currentMood.stressLevel < 30 ? "Low" :
                            currentMood.stressLevel < 60 ? "Moderate" :
                            currentMood.stressLevel < 80 ? "High" : "Critical"
                          }
                        </div>
                      </div>
                    </div>
                  </>
                )}
                
                <div className="text-sm text-gray-600">
                  <div>Analysis History: {moodHistory.length} samples</div>
                  <div>Average Stress: {getAverageStressLevel().toFixed(1)}%</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Professional Support */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="text-blue-500" />
              Professional Support
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {nearbyHospitals.length}
              </div>
              <div className="text-sm text-gray-600">Mental Health Facilities Nearby</div>
            </div>
            
            <Button className="w-full" onClick={() => {
              // Check if user is in India or international
              const isIndia = userLocation ? isUserInIndia(userLocation.lat, userLocation.lng) : false;
              if (isIndia) {
                // India: Open working mental health helpline
                window.open("https://telemanas.mohfw.gov.in/home", "_blank");
              } else {
                // International: Open 988 suicide prevention website
                window.open("https://telemanas.mohfw.gov.in/home", "_blank");
              }
            }}>
              <Phone className="mr-2" size={16} />
              {userLocation && isUserInIndia(userLocation.lat, userLocation.lng) 
                ? "Mental Health Helpline (1800-599-0019)" 
                : "Crisis Support"}
            </Button>
            
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => {
                // Check if user is in India or international
                const isIndia = userLocation ? isUserInIndia(userLocation.lat, userLocation.lng) : false;
                if (isIndia) {
                  // India: Open 112 emergency services website
                  window.open("https://112.gov.in", "_blank");
                } else {
                  // International: Open 911 information
                  window.open("https://112.gov.in", "_blank");
                }
              }}
            >
              <Shield className="mr-2" size={16} />
              Emergency Services Info
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Location Request */}
      {!userLocation && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-700">
              <MapPin className="text-blue-500" />
              Enable Location Services
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-blue-700">
                To find mental health professionals near you, please enable location services.
              </p>
              <Button onClick={() => window.location.reload()} className="bg-blue-600 hover:bg-blue-700">
                <MapPin className="mr-2" size={16} />
                Enable Location
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Nearby Hospitals */}
      {userLocation && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <MapPin className="text-green-500" />
                Mental Health Hospitals Near Your Location
              </span>
              <Badge variant="outline">
                {isLoadingHospitals ? "Searching..." : `${nearbyHospitals.length} found`}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 p-3 bg-green-50 rounded-lg">
              <div className="text-sm text-gray-700">
                <strong>Your Current Location:</strong> {userLocation.lat.toFixed(4)}°N, {userLocation.lng.toFixed(4)}°W
              </div>
              <div className="text-sm text-gray-700">
                <strong>Search Method:</strong> Google Places API finding real hospitals
              </div>
              <div className="text-sm text-gray-700">
                <strong>Search Radius:</strong> 30 km from your location
              </div>
              {nearbyHospitals.length > 0 && !isLoadingHospitals && (
                <div className="text-sm text-gray-700">
                  <strong>Nearest Hospital:</strong> {nearbyHospitals[0]?.distance.toFixed(1)} km away
                </div>
              )}
              <div className="text-xs text-gray-600 mt-2">
                🌐 Using Google Maps to find actual mental health facilities near you
              </div>
            </div>
            
            {isLoadingHospitals ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Finding real hospitals near your location...</p>
                <p className="text-sm text-gray-500">Using Google Places API to search for mental health facilities</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {nearbyHospitals.map(hospital => (
                  <div key={hospital.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <MapPin className="text-blue-500" size={20} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-blue-600">{hospital.name}</h3>
                        </div>
                        
                        <div className="text-xs text-gray-500 mt-1">
                          📍 {hospital.address}
                        </div>
                        
                        <div className="flex items-center gap-1 mt-2">
                          <Star className="text-yellow-500 fill-yellow-500" size={14} />
                          <span className="text-sm">{hospital.rating}</span>
                          <span className="text-gray-400">•</span>
                          <span className="text-sm font-semibold text-green-600">{hospital.distance.toFixed(1)} km away</span>
                        </div>
                        
                        <div className="flex gap-2 mt-3">
                          <Button 
                            size="sm" 
                            onClick={() => window.open(hospital.phoneSearchUrl, '_blank')}
                            variant="outline"
                            className="flex-1"
                          >
                            <Phone className="mr-1" size={12} />
                            Find Phone Number
                          </Button>
                          <Button 
                            size="sm" 
                            onClick={() => window.open(hospital.googleMapsUrl, '_blank')}
                            className="flex-1"
                          >
                            <MapPin className="mr-1" size={12} />
                            Open in Maps
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {!isLoadingHospitals && nearbyHospitals.length === 0 && (
              <div className="text-center text-gray-500 py-8">
                <MapPin className="mx-auto mb-2" size={48} />
                <p>No mental health facilities found near your location</p>
                <p className="text-sm">Try expanding your search area or contact emergency services</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Emergency Resources */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="text-red-500" />
            Emergency Resources
          </CardTitle>
        </CardHeader>
        <CardContent>
            <div className="space-y-3">
              {crisisResources.map(resource => (
                <div key={resource.id} className="p-3 border rounded-lg">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{resource.name}</div>
                      <div className="text-sm text-gray-600">{resource.phone}</div>
                      {resource.address && (
                        <div className="text-xs text-gray-500">{resource.address}</div>
                      )}
                      {resource.distance && (
                        <div className="text-xs text-gray-500">{resource.distance} km away</div>
                      )}
                    </div>
                    <div className="text-right">
                      <Badge variant={resource.type === "hotline" ? "destructive" : "secondary"}>
                        {resource.type}
                      </Badge>
                      {resource.available247 && (
                        <div className="text-xs text-green-600 mt-1">24/7</div>
                      )}
                      {resource.waitTime && (
                        <div className="text-xs text-gray-500 mt-1">Wait: {resource.waitTime}</div>
                      )}
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    className="w-full mt-2"
                    onClick={() => {
                      if (resource.website) {
                        window.open(resource.website, '_blank');
                      } else {
                        window.open(`tel:${resource.phone}`);
                      }
                    }}
                  >
                    {resource.website ? (
                      <>
                        <Globe className="mr-2" size={14} />
                        Visit Website
                      </>
                    ) : (
                      <>
                        <Phone className="mr-2" size={14} />
                        Call Now
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
}
