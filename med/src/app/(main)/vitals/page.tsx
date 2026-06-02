"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Heart, Plus, TrendingUp, TrendingDown, Minus, Camera, CameraOff, AlertTriangle, Activity, Thermometer, Wind, Brain, Shield, Clock, Zap, Smartphone, Watch, Stethoscope, Droplet, Target, BarChart3, Lightbulb, ChevronRight, Info, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MedicalDisclaimer from "@/components/medical-disclaimer";
import { wearableManager, WearableDevice, WearableVitals } from "@/lib/wearable-integration";

interface VitalSign {
  heartRate: number;
  bloodPressure: { systolic: number; diastolic: number };
  temperature: number;
  oxygenLevel: number;
  timestamp: Date;
  source: "camera" | "manual" | "wearable" | "sensor";
  confidence: number;
}

interface VitalHistory {
  heartRate: number[];
  bloodPressure: { systolic: number[]; diastolic: number[] };
  temperature: number[];
  oxygenLevel: number[];
}

interface HealthInsight {
  type: "warning" | "info" | "success" | "critical";
  title: string;
  description: string;
  timestamp: Date;
  vitalsInvolved: string[];
}

interface AIAnalysis {
  overallHealth: "excellent" | "good" | "fair" | "poor" | "critical";
  recommendations: string[];
  riskFactors: string[];
  nextCheckTime: string;
  confidence: number;
  medicalAlerts: string[];
  clinicalInsights: string[];
}

export default function VitalsPage() {
  const [currentVitals, setCurrentVitals] = useState<VitalSign>({
    heartRate: 0,
    bloodPressure: { systolic: 0, diastolic: 0 },
    temperature: 0,
    oxygenLevel: 0,
    timestamp: new Date(),
    source: "manual",
    confidence: 0
  });

  const [history, setHistory] = useState<VitalHistory>({
    heartRate: [],
    bloodPressure: { systolic: [], diastolic: [] },
    temperature: [],
    oxygenLevel: []
  });

  const [wearableConnected, setWearableConnected] = useState(false);
  const [connectedDevices, setConnectedDevices] = useState<WearableDevice[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [wearableError, setWearableError] = useState<string | null>(null);
  const [insights, setInsights] = useState<HealthInsight[]>([]);
  const [showUpdateForm, setShowUpdateForm] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<string>("all");

  // Update history with new vitals
  const updateHistory = (vitals: VitalSign) => {
    console.log("Updating history with vitals:", vitals);
    setHistory(prev => {
      const newHistory = {
        heartRate: [...prev.heartRate.slice(-4), vitals.heartRate],
        bloodPressure: {
          systolic: [...prev.bloodPressure.systolic.slice(-4), vitals.bloodPressure.systolic],
          diastolic: [...prev.bloodPressure.diastolic.slice(-4), vitals.bloodPressure.diastolic]
        },
        temperature: [...prev.temperature.slice(-4), vitals.temperature],
        oxygenLevel: [...prev.oxygenLevel.slice(-4), vitals.oxygenLevel]
      };
      console.log("New history:", newHistory);
      return newHistory;
    });
  };

  // Generate health insights based on vitals
  const generateInsights = (vitals: VitalSign) => {
    console.log("Generating insights for vitals:", vitals);
    const newInsights: HealthInsight[] = [];

    // Heart rate insights
    if (vitals.heartRate > 100) {
      newInsights.push({
        type: "warning",
        title: "Elevated Heart Rate",
        description: "Your heart rate is above normal range. Consider relaxation techniques.",
        timestamp: new Date(),
        vitalsInvolved: ["heartRate"]
      });
    } else if (vitals.heartRate < 60) {
      newInsights.push({
        type: "info",
        title: "Low Heart Rate",
        description: "Your heart rate is below normal. This can be normal for athletes but monitor closely.",
        timestamp: new Date(),
        vitalsInvolved: ["heartRate"]
      });
    }

    // Blood pressure insights
    if (vitals.bloodPressure.systolic > 140) {
      newInsights.push({
        type: "critical",
        title: "High Blood Pressure",
        description: "Your systolic pressure is elevated. Consider consulting a healthcare provider.",
        timestamp: new Date(),
        vitalsInvolved: ["bloodPressure"]
      });
    }

    // Temperature insights
    if (vitals.temperature > 99.5) {
      newInsights.push({
        type: "warning",
        title: "Elevated Temperature",
        description: "Your temperature is slightly elevated. Monitor for fever symptoms.",
        timestamp: new Date(),
        vitalsInvolved: ["temperature"]
      });
    }

    // Oxygen level insights
    if (vitals.oxygenLevel < 95) {
      newInsights.push({
        type: "critical",
        title: "Low Oxygen Level",
        description: "Your oxygen saturation is below normal. Seek medical attention if persistent.",
        timestamp: new Date(),
        vitalsInvolved: ["oxygenLevel"]
      });
    }

    console.log("Generated insights:", newInsights);
    setInsights(prev => [...newInsights, ...prev].slice(0, 5));
  };

  // Manual vitals update with validation and health tips
  const handleManualUpdate = async (formData: any) => {
    const newVitals: VitalSign = {
      heartRate: parseInt(formData.heartRate) || currentVitals.heartRate,
      bloodPressure: {
        systolic: parseInt(formData.systolic) || currentVitals.bloodPressure.systolic,
        diastolic: parseInt(formData.diastolic) || currentVitals.bloodPressure.diastolic
      },
      temperature: parseFloat(formData.temperature) || currentVitals.temperature,
      oxygenLevel: parseInt(formData.oxygenLevel) || currentVitals.oxygenLevel,
      timestamp: new Date(),
      source: "manual",
      confidence: 0.9 // High confidence for manual input
    };

    console.log("Manual vitals update:", newVitals);
    setCurrentVitals(newVitals);
    updateHistory(newVitals);
    generateInsights(newVitals);
    
    // Clear form
    if (typeof document !== 'undefined') {
      const heartRateInput = document.getElementById('heartRate') as HTMLInputElement;
      const systolicInput = document.getElementById('systolic') as HTMLInputElement;
      const diastolicInput = document.getElementById('diastolic') as HTMLInputElement;
      const temperatureInput = document.getElementById('temperature') as HTMLInputElement;
      const oxygenLevelInput = document.getElementById('oxygenLevel') as HTMLInputElement;
      
      if (heartRateInput?.value) heartRateInput.value = '';
      if (systolicInput?.value) systolicInput.value = '';
      if (diastolicInput?.value) diastolicInput.value = '';
      if (temperatureInput?.value) temperatureInput.value = '';
      if (oxygenLevelInput?.value) oxygenLevelInput.value = '';
    }
  };

  // Quick vitals templates for common scenarios
  const getQuickVitalsTemplates = () => [
    {
      name: "Resting/Normal",
      icon: "😌",
      vitals: { heartRate: 72, systolic: 120, diastolic: 80, temperature: 98.6, oxygenLevel: 98 },
      description: "Typical resting values"
    },
    {
      name: "After Exercise", 
      icon: "🏃",
      vitals: { heartRate: 120, systolic: 140, diastolic: 85, temperature: 99.0, oxygenLevel: 97 },
      description: "Post-workout readings"
    },
    {
      name: "Stressed/Anxious",
      icon: "😰", 
      vitals: { heartRate: 95, systolic: 130, diastolic: 85, temperature: 98.8, oxygenLevel: 96 },
      description: "During stress response"
    },
    {
      name: "Relaxed/Meditating",
      icon: "🧘",
      vitals: { heartRate: 65, systolic: 115, diastolic: 75, temperature: 98.4, oxygenLevel: 99 },
      description: "Calm state measurements"
    }
  ];

  // Apply quick template
  const applyQuickTemplate = (template: any) => {
    const newVitals: VitalSign = {
      heartRate: template.vitals.heartRate,
      bloodPressure: { 
        systolic: template.vitals.systolic, 
        diastolic: template.vitals.diastolic 
      },
      temperature: template.vitals.temperature,
      oxygenLevel: template.vitals.oxygenLevel,
      timestamp: new Date(),
      source: "manual",
      confidence: 0.85
    };

    setCurrentVitals(newVitals);
    updateHistory(newVitals);
    generateInsights(newVitals);
  };

  // Real wearable device connection
  const connectWearable = async () => {
    try {
      setIsScanning(true);
      setWearableError(null);
      
      console.log("Scanning for wearable devices...");
      
      if (!wearableManager.isBluetoothSupported()) {
        throw new Error("Bluetooth is not supported in this browser. Please use Chrome, Edge, or Opera.");
      }
      
      const devices = await wearableManager.scanForDevices();
      console.log("Found devices:", devices);
      
      if (devices.length === 0) {
        throw new Error("No wearable devices found. Make sure your device is nearby and Bluetooth is enabled.");
      }
      
      // Connect to the first device found
      const device = devices[0];
      const connected = await wearableManager.connectDevice(device.id);
      
      if (connected) {
        setWearableConnected(true);
        setConnectedDevices([device]);
        
        // Start monitoring vitals from the device
        await wearableManager.startMonitoring(device.id, handleWearableVitalsUpdate);
        
        console.log("Successfully connected to wearable device:", device.name);
      }
      
    } catch (error) {
      console.error("Error connecting to wearable:", error);
      setWearableError(error instanceof Error ? error.message : "Failed to connect to wearable device");
    } finally {
      setIsScanning(false);
    }
  };

  // Handle vitals updates from wearable devices
  const handleWearableVitalsUpdate = (wearableVitals: WearableVitals) => {
    console.log("Received vitals from wearable:", wearableVitals);
    
    // Update current vitals with wearable data
    const newVitals: VitalSign = {
      heartRate: wearableVitals.heartRate || currentVitals.heartRate,
      bloodPressure: wearableVitals.bloodPressure || currentVitals.bloodPressure,
      temperature: wearableVitals.temperature || currentVitals.temperature,
      oxygenLevel: wearableVitals.oxygenLevel || currentVitals.oxygenLevel,
      timestamp: wearableVitals.timestamp,
      source: "wearable",
      confidence: 0.95 // High confidence for medical devices
    };
    
    setCurrentVitals(newVitals);
    updateHistory(newVitals);
    generateInsights(newVitals);
  };

  // Disconnect wearable device
  const disconnectWearable = async () => {
    try {
      const devices = wearableManager.getConnectedDevices();
      
      for (const device of devices) {
        await wearableManager.stopMonitoring(device.id);
        await wearableManager.disconnectDevice(device.id);
      }
      
      setWearableConnected(false);
      setConnectedDevices([]);
      console.log("Disconnected from all wearable devices");
      
    } catch (error) {
      console.error("Error disconnecting wearable:", error);
    }
  };

  const getVitalStatus = (vital: string, value: number) => {
    // Handle zero values as "No data"
    if (value === 0) {
      return { status: "No data", color: "text-gray-400", trend: "stable" };
    }
    
    switch (vital) {
      case "heartRate":
        if (value < 60) return { status: "Low", color: "text-blue-500", trend: "down" };
        if (value > 100) return { status: "High", color: "text-red-500", trend: "up" };
        return { status: "Normal", color: "text-green-500", trend: "stable" };
      case "bloodPressure":
        if (value < 90) return { status: "Low", color: "text-blue-500", trend: "down" };
        if (value > 140) return { status: "High", color: "text-red-500", trend: "up" };
        return { status: "Optimal", color: "text-green-500", trend: "stable" };
      case "temperature":
        if (value < 97) return { status: "Low", color: "text-blue-500", trend: "down" };
        if (value > 99) return { status: "High", color: "text-red-500", trend: "up" };
        return { status: "Normal", color: "text-green-500", trend: "stable" };
      case "oxygenLevel":
        if (value < 95) return { status: "Low", color: "text-orange-500", trend: "down" };
        return { status: "Excellent", color: "text-green-500", trend: "stable" };
      default:
        return { status: "Unknown", color: "text-gray-500", trend: "stable" };
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case "up": return <TrendingUp className="w-4 h-4" />;
      case "down": return <TrendingDown className="w-4 h-4" />;
      default: return <Minus className="w-4 h-4" />;
    }
  };

  const getSourceIcon = (source: string) => {
    switch (source) {
      case "camera": return <Camera className="w-4 h-4" />;
      case "wearable": return <Watch className="w-4 h-4" />;
      case "manual": return <Plus className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getHealthScoreColor = (health: string) => {
    switch (health) {
      case "excellent": return "text-green-600 bg-green-50";
      case "good": return "text-blue-600 bg-blue-50";
      case "fair": return "text-yellow-600 bg-yellow-50";
      case "poor": return "text-orange-600 bg-orange-50";
      case "critical": return "text-red-600 bg-red-50";
      default: return "text-gray-600 bg-gray-50";
    }
  };

  // Initialize insights when vitals data is available
  useEffect(() => {
    if (currentVitals.heartRate > 0) {
      generateInsights(currentVitals);
    }
  }, [currentVitals.heartRate]);

  const heartRateStatus = getVitalStatus("heartRate", currentVitals.heartRate);
  const bpStatus = getVitalStatus("bloodPressure", currentVitals.bloodPressure.systolic);
  const tempStatus = getVitalStatus("temperature", currentVitals.temperature);
  const oxygenStatus = getVitalStatus("oxygenLevel", currentVitals.oxygenLevel);

  return (
    <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
              <Heart className="text-red-500" size={32} />
              Professional Health Monitoring
            </h1>
            <div className="flex gap-2">
              <Button onClick={wearableConnected ? disconnectWearable : connectWearable} variant={wearableConnected ? "secondary" : "outline"}>
                <Watch className="mr-2" size={20} />
                {isScanning ? "Scanning..." : wearableConnected ? `Connected (${connectedDevices[0]?.name})` : "Connect Real Wearable"}
              </Button>
            </div>
          </div>

          {/* Medical Alert Banner */}
          <Alert className="border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-500" />
            <AlertDescription>
              <strong>Professional Health Monitoring:</strong> This system provides manual vitals entry with evidence-based medical analysis and personalized health recommendations.
            </AlertDescription>
          </Alert>

          {/* Wearable Error Display */}
          {wearableError && (
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <AlertDescription>
                <strong>Wearable Connection Error:</strong> {wearableError}
              </AlertDescription>
            </Alert>
          )}

      {/* Health Insights */}
      {insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="text-orange-500" size={20} />
              Health Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {insights.map((insight, index) => (
                <Alert key={index} className={
                  insight.type === "critical" ? "border-red-200 bg-red-50" :
                  insight.type === "warning" ? "border-orange-200 bg-orange-50" :
                  insight.type === "info" ? "border-blue-200 bg-blue-50" :
                  "border-green-200 bg-green-50"
                }>
                  <div className="flex items-start gap-2">
                    {insight.type === "critical" && <XCircle className="w-5 h-5 text-red-500 mt-0.5" />}
                    {insight.type === "warning" && <AlertTriangle className="w-5 h-5 text-orange-500 mt-0.5" />}
                    {insight.type === "info" && <Info className="w-5 h-5 text-blue-500 mt-0.5" />}
                    {insight.type === "success" && <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />}
                    <div>
                      <div className="font-medium">{insight.title}</div>
                      <AlertDescription>{insight.description}</AlertDescription>
                      <div className="text-xs text-gray-500 mt-1">
                        {insight.timestamp.toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

  {/* Vital Signs Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              Heart Rate
              {getTrendIcon(heartRateStatus.trend)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${heartRateStatus.color}`}>
              {currentVitals.heartRate > 0 ? `${currentVitals.heartRate} bpm` : '--'}
            </div>
            <div className={`text-sm ${heartRateStatus.color}`}>{heartRateStatus.status}</div>
            <div className="mt-4 h-20">
              <div className="h-full bg-red-100 rounded-lg flex items-center justify-center">
                <Heart className="text-red-500 animate-pulse" size={24} />
              </div>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-xs text-gray-500">
                {getSourceIcon(currentVitals.source)}
                {currentVitals.source}
              </div>
              <div className="text-xs text-gray-500">
                {Math.round(currentVitals.confidence * 100)}% confidence
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              Blood Pressure
              {getTrendIcon(bpStatus.trend)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${bpStatus.color}`}>
              {currentVitals.bloodPressure.systolic > 0 ? `${currentVitals.bloodPressure.systolic}/${currentVitals.bloodPressure.diastolic}` : '--/--'}
            </div>
            <div className={`text-sm ${bpStatus.color}`}>{bpStatus.status}</div>
            <div className="mt-4 h-20">
              <div className="h-full bg-blue-100 rounded-lg flex items-center justify-center">
                <div className="text-blue-500 text-xs">Systolic/Diastolic</div>
              </div>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-xs text-gray-500">
                {getSourceIcon(currentVitals.source)}
                {currentVitals.source}
              </div>
              <div className="text-xs text-gray-500">
                {Math.round(currentVitals.confidence * 100)}% confidence
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              Temperature
              {getTrendIcon(tempStatus.trend)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${tempStatus.color}`}>
              {currentVitals.temperature > 0 ? `${currentVitals.temperature.toFixed(1)}°F` : '--.-°F'}
            </div>
            <div className={`text-sm ${tempStatus.color}`}>{tempStatus.status}</div>
            <div className="mt-4 h-20">
              <div className="h-full bg-orange-100 rounded-lg flex items-center justify-center">
                <div className="text-orange-500 text-xs">{((currentVitals.temperature - 32) * 5/9).toFixed(1)}°C</div>
              </div>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-xs text-gray-500">
                {getSourceIcon(currentVitals.source)}
                {currentVitals.source}
              </div>
              <div className="text-xs text-gray-500">
                {Math.round(currentVitals.confidence * 100)}% confidence
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center justify-between">
              Oxygen Level
              {getTrendIcon(oxygenStatus.trend)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${oxygenStatus.color}`}>
              {currentVitals.oxygenLevel > 0 ? `${currentVitals.oxygenLevel}%` : '--%'}
            </div>
            <div className={`text-sm ${oxygenStatus.color}`}>{oxygenStatus.status}</div>
            <div className="mt-4 h-20">
              <div className="h-full bg-purple-100 rounded-lg flex items-center justify-center">
                <Wind className="text-purple-500" size={24} />
              </div>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-xs text-gray-500">
                {getSourceIcon(currentVitals.source)}
                {currentVitals.source}
              </div>
              <div className="text-xs text-gray-500">
                {Math.round(currentVitals.confidence * 100)}% confidence
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trends and Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="text-blue-600" size={20} />
            Health Trends & Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="trends" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="trends">Trends</TabsTrigger>
              <TabsTrigger value="manual">Manual Entry</TabsTrigger>
              <TabsTrigger value="devices">Devices</TabsTrigger>
            </TabsList>
            
            <TabsContent value="trends" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Heart Rate</span>
                    <span>{history.heartRate.length > 0 ? history.heartRate.join(" → ") : "No data yet"} bpm</span>
                  </div>
                  {history.heartRate.length > 0 && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-red-500 h-2 rounded-full transition-all duration-500" style={{width: `${(history.heartRate[history.heartRate.length - 1] / 120) * 100}%`}}></div>
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Blood Pressure</span>
                    <span>{history.bloodPressure.systolic.length > 0 ? history.bloodPressure.systolic.map((s, i) => `${s}/${history.bloodPressure.diastolic[i]}`).join(" → ") : "No data yet"}</span>
                  </div>
                  {history.bloodPressure.systolic.length > 0 && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-blue-500 h-2 rounded-full transition-all duration-500" style={{width: `${(history.bloodPressure.systolic[history.bloodPressure.systolic.length - 1] / 180) * 100}%`}}></div>
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Temperature</span>
                    <span>{history.temperature.length > 0 ? history.temperature.join(" → ") : "No data yet"}°F</span>
                  </div>
                  {history.temperature.length > 0 && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-orange-500 h-2 rounded-full transition-all duration-500" style={{width: `${((history.temperature[history.temperature.length - 1] - 95) / 10) * 100}%`}}></div>
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Oxygen Level</span>
                    <span>{history.oxygenLevel.length > 0 ? history.oxygenLevel.join(" → ") : "No data yet"}%</span>
                  </div>
                  {history.oxygenLevel.length > 0 && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div className="bg-purple-500 h-2 rounded-full transition-all duration-500" style={{width: `${history.oxygenLevel[history.oxygenLevel.length - 1]}%`}}></div>
                    </div>
                  )}
                </div>
                {history.heartRate.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    <Activity size={48} className="mx-auto mb-2 text-gray-300" />
                    <p>No vitals data yet. Start by using the camera or entering manual readings.</p>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="manual" className="space-y-4">
              {/* Quick Templates */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="text-yellow-500" size={20} />
                    Quick Vitals Templates
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {getQuickVitalsTemplates().map((template, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        className="h-auto p-3 flex flex-col items-center gap-2"
                        onClick={() => applyQuickTemplate(template)}
                      >
                        <div className="text-2xl">{template.icon}</div>
                        <div className="text-xs font-medium">{template.name}</div>
                        <div className="text-xs text-gray-500 text-center">{template.description}</div>
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Manual Input Form */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="text-blue-500" size={20} />
                    Manual Vitals Entry
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <div>
                      <Label htmlFor="heartRate">Heart Rate (bpm)</Label>
                      <Input id="heartRate" type="number" placeholder="72" min="40" max="200" />
                      <div className="text-xs text-gray-500 mt-1">Normal: 60-100</div>
                    </div>
                    <div>
                      <Label htmlFor="systolic">Systolic BP</Label>
                      <Input id="systolic" type="number" placeholder="120" min="70" max="200" />
                      <div className="text-xs text-gray-500 mt-1">Normal: 90-120</div>
                    </div>
                    <div>
                      <Label htmlFor="diastolic">Diastolic BP</Label>
                      <Input id="diastolic" type="number" placeholder="80" min="40" max="130" />
                      <div className="text-xs text-gray-500 mt-1">Normal: 60-80</div>
                    </div>
                    <div>
                      <Label htmlFor="temperature">Temperature (°F)</Label>
                      <Input id="temperature" type="number" placeholder="98.6" min="95" max="104" step="0.1" />
                      <div className="text-xs text-gray-500 mt-1">Normal: 97.8-99.1</div>
                    </div>
                    <div>
                      <Label htmlFor="oxygenLevel">Oxygen (%)</Label>
                      <Input id="oxygenLevel" type="number" placeholder="98" min="70" max="100" />
                      <div className="text-xs text-gray-500 mt-1">Normal: 95-100</div>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={() => {
                      const formData = {
                        heartRate: (document.getElementById('heartRate') as HTMLInputElement)?.value,
                        systolic: (document.getElementById('systolic') as HTMLInputElement)?.value,
                        diastolic: (document.getElementById('diastolic') as HTMLInputElement)?.value,
                        temperature: (document.getElementById('temperature') as HTMLInputElement)?.value,
                        oxygenLevel: (document.getElementById('oxygenLevel') as HTMLInputElement)?.value
                      };
                      handleManualUpdate(formData);
                    }}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Vitals Reading
                  </Button>
                </CardContent>
              </Card>

              {/* Health Tips */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="text-green-500" size={20} />
                    Health Tips & Guidelines
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Heart Health</h4>
                      <div className="space-y-2 text-xs text-gray-600">
                        <div>• Measure resting heart rate in morning</div>
                        <div>• Normal range: 60-100 bpm</div>
                        <div>• Athletes may have 40-60 bpm</div>
                        <div>• Track changes over time</div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Blood Pressure</h4>
                      <div className="space-y-2 text-xs text-gray-600">
                        <div>• Measure at same time daily</div>
                        <div>• Sit quietly for 5 minutes first</div>
                        <div>• Normal: &lt;120/80 mmHg</div>
                        <div>• Avoid caffeine 30 mins prior</div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Temperature</h4>
                      <div className="space-y-2 text-xs text-gray-600">
                        <div>• Use same thermometer consistently</div>
                        <div>• Normal: 97.8-99.1°F (36.5-37.3°C)</div>
                        <div>• Fever: &gt;100.4°F (38°C)</div>
                        <div>• Measure when feeling unwell</div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">Oxygen Level</h4>
                      <div className="space-y-2 text-xs text-gray-600">
                        <div>• Use pulse oximeter if available</div>
                        <div>• Normal: 95-100%</div>
                        <div>• Concerning: &lt;94%</div>
                        <div>• Warm hands for accurate reading</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
              <TabsContent value="devices" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Watch className="text-green-600" size={24} />
                      <div>
                        <div className="font-medium">Real Wearable Devices</div>
                        <div className="text-sm text-gray-600">
                          {wearableConnected 
                            ? `Connected to ${connectedDevices[0]?.name || 'device'}` 
                            : isScanning 
                              ? "Scanning for devices..." 
                              : wearableManager.isBluetoothSupported()
                                ? "Connect your Bluetooth-enabled smartwatch or fitness tracker"
                                : "Bluetooth not supported in this browser"
                          }
                        </div>
                        {connectedDevices.length > 0 && (
                          <div className="text-xs text-gray-500 mt-1">
                            Capabilities: {connectedDevices[0]?.capabilities.join(', ') || 'Unknown'}
                          </div>
                        )}
                      </div>
                    </div>
                    <Button 
                      onClick={wearableConnected ? disconnectWearable : connectWearable} 
                      variant={wearableConnected ? "secondary" : "outline"}
                      disabled={isScanning}
                      className="w-full mt-3"
                    >
                      {isScanning ? "Scanning..." : wearableConnected ? "Disconnect" : "Connect Device"}
                    </Button>
                    {!wearableManager.isBluetoothSupported() && (
                      <div className="text-xs text-orange-600 mt-2">
                        Use Chrome, Edge, or Opera for Bluetooth support
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
