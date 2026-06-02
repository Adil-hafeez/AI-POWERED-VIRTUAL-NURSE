"use client";

import { useState, useEffect } from "react";
import { AlertTriangle, Info, CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface MedicalDisclaimerProps {
  onAccept: () => void;
  onDecline: () => void;
}

export default function MedicalDisclaimer({ onAccept, onDecline }: MedicalDisclaimerProps) {
  const [hasReadDisclaimer, setHasReadDisclaimer] = useState(false);
  const [timeToAccept, setTimeToAccept] = useState(15); // 15 seconds minimum read time

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeToAccept((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleAccept = () => {
    if (hasReadDisclaimer && timeToAccept === 0) {
      onAccept();
    }
  };

  const canAccept = hasReadDisclaimer && timeToAccept === 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="text-orange-500" size={24} />
              <h2 className="text-xl font-bold text-gray-800">Medical Disclaimer & Consent</h2>
            </div>
            <Button variant="ghost" size="sm" onClick={onDecline}>
              <X size={20} />
            </Button>
          </div>

          <div className="space-y-4">
            <Alert className="border-orange-200 bg-orange-50">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              <AlertDescription>
                <strong>IMPORTANT:</strong> This health monitoring system is for informational purposes only and is NOT a substitute for professional medical advice, diagnosis, or treatment.
              </AlertDescription>
            </Alert>

            <div className="bg-gray-50 p-4 rounded-lg space-y-3">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <Info className="text-blue-500" size={20} />
                What This System Does
              </h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Allows manual entry of vital signs with professional input forms</li>
                <li>Provides evidence-based health insights and recommendations</li>
                <li>Connects to Bluetooth-enabled wearable devices for real-time data</li>
                <li>Offers trend analysis and personalized health monitoring</li>
                <li>Helps you track changes in your vital signs over time</li>
              </ul>
            </div>

            <div className="bg-red-50 p-4 rounded-lg space-y-3">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <AlertTriangle className="text-red-500" size={20} />
                What This System Does NOT Do
              </h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Provide medical diagnosis or treatment recommendations</li>
                <li>Replace professional medical evaluation or consultation</li>
                <li>Detect all medical conditions or emergencies</li>
                <li>Guarantee accuracy of vital signs measurements</li>
                <li>Handle medical emergencies - call 911 for emergencies</li>
              </ul>
            </div>

            <div className="bg-blue-50 p-4 rounded-lg space-y-3">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <CheckCircle className="text-green-500" size={20} />
                Accuracy & Limitations
              </h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Manual entry accuracy depends on proper measurement techniques</li>
                <li>Wearable device data may vary from medical-grade equipment</li>
                <li>AI insights are based on general medical guidelines</li>
                <li>Individual health conditions may affect recommendations</li>
                <li>Always verify critical readings with medical devices</li>
                <li>Results should be discussed with healthcare professionals</li>
              </ul>
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg space-y-3">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <Info className="text-yellow-600" size={20} />
                Privacy & Data Usage
              </h3>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Health data is processed locally when possible</li>
                <li>Wearable device connections use secure Bluetooth protocols</li>
                <li>Health data is stored according to privacy policy</li>
                <li>You can delete your data at any time</li>
                <li>Data is used to provide personalized health insights</li>
                <li>No camera or visual data is collected or processed</li>
              </ul>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-semibold text-gray-800 mb-2">Emergency Instructions</h3>
              <Alert className="border-red-200 bg-red-50">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <AlertDescription>
                  <strong>If you experience any of the following, stop using this system and seek immediate medical attention:</strong>
                  <ul className="mt-2 list-disc list-inside text-sm">
                    <li>Chest pain, pressure, or discomfort</li>
                    <li>Difficulty breathing or shortness of breath</li>
                    <li>Sudden severe headache or vision changes</li>
                    <li>Loss of consciousness or confusion</li>
                    <li>Any other severe or concerning symptoms</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </div>

            <div className="bg-gray-100 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">User Responsibility</h3>
              <p className="text-sm text-gray-600">
                By using this system, you acknowledge that you understand its limitations and agree to:
              </p>
              <ul className="text-sm text-gray-600 mt-2 space-y-1 list-disc list-inside">
                <li>Use the system as an informational tool only</li>
                <li>Consult healthcare professionals for medical concerns</li>
                <li>Not make medical decisions based solely on this system</li>
                <li>Take responsibility for your health and well-being</li>
                <li>Follow up with appropriate medical care when needed</li>
              </ul>
            </div>

            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
              <input
                type="checkbox"
                id="read-disclaimer"
                checked={hasReadDisclaimer}
                onChange={(e) => setHasReadDisclaimer(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="read-disclaimer" className="text-sm text-gray-700">
                I have read and understand the medical disclaimer, limitations, and my responsibilities
              </label>
            </div>

            {timeToAccept > 0 && (
              <div className="text-center text-sm text-gray-500">
                Please read the disclaimer carefully ({timeToAccept}s remaining)
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                onClick={handleAccept}
                disabled={!canAccept}
                className="flex-1"
                variant={canAccept ? "default" : "secondary"}
              >
                {canAccept ? "I Understand & Accept" : "Please Read Disclaimer"}
              </Button>
              <Button onClick={onDecline} variant="outline">
                Decline
              </Button>
            </div>

            <div className="text-xs text-gray-500 text-center">
              Last updated: {new Date().toLocaleDateString()}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
