import { NextRequest, NextResponse } from 'next/server';
import { HealthAssessmentEngine, VitalSigns, VitalHistory } from '@/lib/health-assessment';

export async function POST(request: NextRequest) {
  try {
    const { vitals, history, instruction } = await request.json();
    
    console.log("Received evidence-based health analysis request");
    console.log("Current vitals:", vitals);
    
    // Validate input data
    if (!vitals || !history) {
      return NextResponse.json(
        { error: 'Vitals and history data are required for health analysis' },
        { status: 400 }
      );
    }

    // Convert timestamps to Date objects if they're strings
    const processedVitals: VitalSigns = {
      ...vitals,
      timestamp: new Date(vitals.timestamp)
    };

    const processedHistory: VitalHistory = {
      heartRate: history.heartRate || [],
      bloodPressure: {
        systolic: history.bloodPressure?.systolic || [],
        diastolic: history.bloodPressure?.diastolic || []
      },
      temperature: history.temperature || [],
      oxygenLevel: history.oxygenLevel || []
    };

    // Perform evidence-based health assessment
    const assessment = HealthAssessmentEngine.assessHealth(processedVitals, processedHistory);
    
    console.log("Evidence-based health analysis completed:", assessment);
    
    return NextResponse.json(assessment);
    
  } catch (error) {
    console.error("Evidence-based health analysis error:", error);
    
    // Fallback to basic analysis if advanced assessment fails
    console.log("Falling back to basic health assessment");
    
    const fallbackAssessment = {
      overallHealth: "good" as const,
      recommendations: ["Continue monitoring your vitals regularly", "Maintain a healthy lifestyle"],
      riskFactors: ["Limited data available for comprehensive analysis"],
      nextCheckTime: "2 hours",
      confidence: 0.4,
      medicalAlerts: ["Analysis limited - consider manual medical consultation"],
      clinicalInsights: ["Fallback assessment due to processing error"]
    };
    
    return NextResponse.json(fallbackAssessment);
  }
}
