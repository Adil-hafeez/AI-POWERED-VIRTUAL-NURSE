"use client";

import { MessageSquare, Heart, Pill, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AINursePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
        <MessageSquare className="text-cyan-500" size={32} />
        AI Nurse Assistant
      </h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="h-[600px] flex flex-col">
            <CardHeader>
              <CardTitle>Chat with AI Nurse</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              <div className="flex-1 bg-gray-50 rounded-lg p-4 mb-4 overflow-auto">
                <div className="space-y-4">
                  <div className="flex justify-start">
                    <div className="bg-blue-500 text-white p-3 rounded-lg max-w-xs">
                      Hello! I'm your AI nurse assistant. How can I help you today?
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-gray-200 p-3 rounded-lg max-w-xs">
                      I have been feeling headache lately
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-blue-500 text-white p-3 rounded-lg max-w-xs">
                      I understand you're experiencing headaches. Can you tell me more about when they started and their frequency?
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Type your message..." 
                  className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <Button>Send</Button>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start">
                <Heart className="mr-2" size={16} />
                Symptom Checker
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Pill className="mr-2" size={16} />
                Drug Information
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Brain className="mr-2" size={16} />
                Mental Health
              </Button>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Health Tips</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="p-2 bg-blue-50 rounded">💧 Stay hydrated - drink 8 glasses of water daily</div>
                <div className="p-2 bg-green-50 rounded">🚶‍♀️ Take a 10-minute walk every hour</div>
                <div className="p-2 bg-purple-50 rounded">😴 Practice good sleep hygiene</div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Emergency</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button variant="destructive" className="w-full">🚨 Call Emergency</Button>
                <Button variant="outline" className="w-full">📞 Contact Doctor</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
