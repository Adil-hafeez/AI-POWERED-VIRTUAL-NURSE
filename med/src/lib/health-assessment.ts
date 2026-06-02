/**
 * Evidence-based Health Assessment Algorithms
 * Based on medical guidelines and clinical research
 */

export interface VitalSigns {
  heartRate: number;
  bloodPressure: { systolic: number; diastolic: number };
  temperature: number;
  oxygenLevel: number;
  timestamp: Date;
}

export interface HealthAssessment {
  overallHealth: "excellent" | "good" | "fair" | "poor" | "critical";
  recommendations: string[];
  riskFactors: string[];
  nextCheckTime: string;
  confidence: number;
  medicalAlerts: string[];
  clinicalInsights: string[];
}

export interface VitalHistory {
  heartRate: number[];
  bloodPressure: { systolic: number[]; diastolic: number[] };
  temperature: number[];
  oxygenLevel: number[];
}

export class HealthAssessmentEngine {
  /**
   * Evidence-based vital signs ranges (based on AHA, WHO guidelines)
   */
  private static readonly VITAL_RANGES = {
    heartRate: {
      excellent: { min: 60, max: 80 },
      good: { min: 50, max: 90 },
      fair: { min: 40, max: 100 },
      poor: { min: 30, max: 110 },
      critical: { min: 0, max: 200 }
    },
    bloodPressure: {
      excellent: { systolic: { min: 90, max: 120 }, diastolic: { min: 60, max: 80 } },
      good: { systolic: { min: 90, max: 130 }, diastolic: { min: 60, max: 85 } },
      fair: { systolic: { min: 90, max: 140 }, diastolic: { min: 60, max: 90 } },
      poor: { systolic: { min: 90, max: 160 }, diastolic: { min: 60, max: 100 } },
      critical: { systolic: { min: 0, max: 200 }, diastolic: { min: 0, max: 130 } }
    },
    temperature: {
      excellent: { min: 97.0, max: 98.6 },
      good: { min: 96.5, max: 99.5 },
      fair: { min: 95.0, max: 100.4 },
      poor: { min: 94.0, max: 101.0 },
      critical: { min: 0, max: 106.0 }
    },
    oxygenLevel: {
      excellent: { min: 98, max: 100 },
      good: { min: 95, max: 100 },
      fair: { min: 90, max: 100 },
      poor: { min: 85, max: 100 },
      critical: { min: 0, max: 100 }
    }
  };

  /**
   * Calculate health score based on vital signs
   */
  private static calculateVitalScore(vital: keyof typeof HealthAssessmentEngine.VITAL_RANGES, value: number, secondaryValue?: number): number {
    const ranges = HealthAssessmentEngine.VITAL_RANGES[vital];
    
    if (vital === 'bloodPressure' && secondaryValue) {
      // Special handling for blood pressure (two values)
      const bpRanges = ranges as unknown as { excellent: { systolic: { min: number; max: number }; diastolic: { min: number; max: number } }; good: { systolic: { min: number; max: number }; diastolic: { min: number; max: number } }; fair: { systolic: { min: number; max: number }; diastolic: { min: number; max: number } }; poor: { systolic: { min: number; max: number }; diastolic: { min: number; max: number } }; critical: { systolic: { min: number; max: number }; diastolic: { min: number; max: number } } };
      const systolicScore = HealthAssessmentEngine.getRangeScore(value, bpRanges.excellent.systolic.min, bpRanges.excellent.systolic.max);
      const diastolicScore = HealthAssessmentEngine.getRangeScore(secondaryValue, bpRanges.excellent.diastolic.min, bpRanges.excellent.diastolic.max);
      return (systolicScore + diastolicScore) / 2;
    }
    
    const normalRanges = ranges as unknown as { min: number; max: number };
    return HealthAssessmentEngine.getRangeScore(value, normalRanges.min, normalRanges.max);
  }

  /**
   * Get score based on how close value is to ideal range
   */
  private static getRangeScore(value: number, idealMin: number, idealMax: number): number {
    if (value >= idealMin && value <= idealMax) {
      return 1.0; // Perfect score
    }
    
    // Calculate distance from ideal range
    const distance = value < idealMin ? idealMin - value : value - idealMax;
    const maxDistance = Math.max(idealMin, 100 - idealMax); // Normalize to 0-100 scale
    
    return Math.max(0, 1.0 - (distance / maxDistance));
  }

  /**
   * Analyze heart rate patterns
   */
  private static analyzeHeartRate(current: number, history: number[]): {
    status: string;
    insights: string[];
    alerts: string[];
  } {
    const insights: string[] = [];
    const alerts: string[] = [];
    let status = "normal";

    // Current assessment
    if (current < 60) {
      status = "bradycardia";
      insights.push("Heart rate is below normal range (bradycardia)");
      if (current < 50) {
        alerts.push("Significantly low heart rate - medical evaluation recommended");
      }
    } else if (current > 100) {
      status = "tachycardia";
      insights.push("Heart rate is elevated (tachycardia)");
      if (current > 120) {
        alerts.push("Significantly elevated heart rate - seek medical attention");
      }
    }

    // Trend analysis
    if (history.length >= 3) {
      const recent = history.slice(-3);
      const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const trend = current - avg;

      if (Math.abs(trend) > 10) {
        insights.push(`Heart rate trend: ${trend > 0 ? 'increasing' : 'decreasing'} by ${Math.abs(Math.round(trend))} bpm`);
      }

      // Variability analysis
      const variability = Math.sqrt(recent.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / recent.length);
      if (variability > 15) {
        insights.push("High heart rate variability detected - may indicate stress or irregular rhythm");
      }
    }

    return { status, insights, alerts };
  }

  /**
   * Analyze blood pressure patterns
   */
  private static analyzeBloodPressure(systolic: number, diastolic: number, history: { systolic: number[]; diastolic: number[] }): {
    status: string;
    insights: string[];
    alerts: string[];
  } {
    const insights: string[] = [];
    const alerts: string[] = [];
    let status = "normal";

    // Current assessment based on AHA guidelines
    if (systolic >= 180 || diastolic >= 120) {
      status = "hypertensive_crisis";
      alerts.push("Hypertensive crisis - seek immediate medical attention");
    } else if (systolic >= 140 || diastolic >= 90) {
      status = "stage2_hypertension";
      insights.push("Stage 2 hypertension detected");
      alerts.push("High blood pressure - medical consultation recommended");
    } else if (systolic >= 130 || diastolic >= 80) {
      status = "stage1_hypertension";
      insights.push("Stage 1 hypertension detected");
    } else if (systolic < 90 || diastolic < 60) {
      status = "hypotension";
      insights.push("Low blood pressure (hypotension) detected");
      if (systolic < 80 || diastolic < 50) {
        alerts.push("Significantly low blood pressure - medical evaluation recommended");
      }
    }

    // Pulse pressure analysis
    const pulsePressure = systolic - diastolic;
    if (pulsePressure > 60) {
      insights.push("Wide pulse pressure detected - may indicate arterial stiffness");
    } else if (pulsePressure < 30) {
      insights.push("Narrow pulse pressure detected - may indicate reduced cardiac output");
    }

    // Trend analysis
    if (history.systolic.length >= 3) {
      const recentSystolic = history.systolic.slice(-3);
      const recentDiastolic = history.diastolic.slice(-3);
      
      const avgSystolic = recentSystolic.reduce((a, b) => a + b, 0) / recentSystolic.length;
      const avgDiastolic = recentDiastolic.reduce((a, b) => a + b, 0) / recentDiastolic.length;
      
      const systolicTrend = systolic - avgSystolic;
      const diastolicTrend = diastolic - avgDiastolic;
      
      if (Math.abs(systolicTrend) > 10 || Math.abs(diastolicTrend) > 8) {
        insights.push(`Blood pressure trend: ${systolicTrend > 0 ? 'rising' : 'falling'}`);
      }
    }

    return { status, insights, alerts };
  }

  /**
   * Analyze temperature patterns
   */
  private static analyzeTemperature(current: number, history: number[]): {
    status: string;
    insights: string[];
    alerts: string[];
  } {
    const insights: string[] = [];
    const alerts: string[] = [];
    let status = "normal";

    // Current assessment
    if (current >= 103.0) {
      status = "hyperpyrexia";
      alerts.push("Dangerously high temperature - seek immediate medical attention");
    } else if (current >= 101.0) {
      status = "high_fever";
      alerts.push("High fever - medical evaluation recommended");
    } else if (current >= 100.4) {
      status = "fever";
      insights.push("Fever detected - may indicate infection");
    } else if (current < 95.0) {
      status = "hypothermia";
      alerts.push("Low temperature - may indicate hypothermia");
      insights.push("Body temperature below normal range");
    }

    // Trend analysis
    if (history.length >= 3) {
      const recent = history.slice(-3);
      const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const trend = current - avg;

      if (Math.abs(trend) > 1.0) {
        insights.push(`Temperature trend: ${trend > 0 ? 'rising' : 'falling'} by ${Math.abs(Number(trend.toFixed(1)))}°F`);
      }
    }

    return { status, insights, alerts };
  }

  /**
   * Analyze oxygen saturation patterns
   */
  private static analyzeOxygenLevel(current: number, history: number[]): {
    status: string;
    insights: string[];
    alerts: string[];
  } {
    const insights: string[] = [];
    const alerts: string[] = [];
    let status = "normal";

    // Current assessment
    if (current < 88) {
      status = "severe_hypoxia";
      alerts.push("Severe hypoxia - seek immediate medical attention");
    } else if (current < 92) {
      status = "moderate_hypoxia";
      alerts.push("Moderate hypoxia - medical evaluation recommended");
      insights.push("Oxygen level below normal range");
    } else if (current < 95) {
      status = "mild_hypoxia";
      insights.push("Mildly reduced oxygen saturation");
    }

    // Trend analysis
    if (history.length >= 3) {
      const recent = history.slice(-3);
      const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
      const trend = current - avg;

      if (trend < -2) {
        insights.push("Oxygen level declining - monitor closely");
        if (trend < -5) {
          alerts.push("Rapid oxygen decline - seek medical attention");
        }
      }
    }

    return { status, insights, alerts };
  }

  /**
   * Comprehensive health assessment
   */
  static assessHealth(vitals: VitalSigns, history: VitalHistory): HealthAssessment {
    const recommendations: string[] = [];
    const riskFactors: string[] = [];
    const medicalAlerts: string[] = [];
    const clinicalInsights: string[] = [];

    // Analyze each vital sign
    const heartRateAnalysis = HealthAssessmentEngine.analyzeHeartRate(vitals.heartRate, history.heartRate);
    const bloodPressureAnalysis = HealthAssessmentEngine.analyzeBloodPressure(
      vitals.bloodPressure.systolic, 
      vitals.bloodPressure.diastolic, 
      history.bloodPressure
    );
    const temperatureAnalysis = HealthAssessmentEngine.analyzeTemperature(vitals.temperature, history.temperature);
    const oxygenAnalysis = HealthAssessmentEngine.analyzeOxygenLevel(vitals.oxygenLevel, history.oxygenLevel);

    // Collect insights and alerts
    clinicalInsights.push(...heartRateAnalysis.insights);
    clinicalInsights.push(...bloodPressureAnalysis.insights);
    clinicalInsights.push(...temperatureAnalysis.insights);
    clinicalInsights.push(...oxygenAnalysis.insights);

    medicalAlerts.push(...heartRateAnalysis.alerts);
    medicalAlerts.push(...bloodPressureAnalysis.alerts);
    medicalAlerts.push(...temperatureAnalysis.alerts);
    medicalAlerts.push(...oxygenAnalysis.alerts);

    // Calculate overall health score
    const heartRateScore = HealthAssessmentEngine.calculateVitalScore('heartRate', vitals.heartRate);
    const bloodPressureScore = HealthAssessmentEngine.calculateVitalScore('bloodPressure', vitals.bloodPressure.systolic, vitals.bloodPressure.diastolic);
    const temperatureScore = HealthAssessmentEngine.calculateVitalScore('temperature', vitals.temperature);
    const oxygenScore = HealthAssessmentEngine.calculateVitalScore('oxygenLevel', vitals.oxygenLevel);

    const overallScore = (heartRateScore + bloodPressureScore + temperatureScore + oxygenScore) / 4;

    // Determine overall health status
    let overallHealth: "excellent" | "good" | "fair" | "poor" | "critical";
    if (medicalAlerts.length > 0) {
      if (oxygenAnalysis.status === "severe_hypoxia" || 
          bloodPressureAnalysis.status === "hypertensive_crisis" ||
          temperatureAnalysis.status === "hyperpyrexia") {
        overallHealth = "critical";
      } else {
        overallHealth = "poor";
      }
    } else if (overallScore >= 0.9) {
      overallHealth = "excellent";
    } else if (overallScore >= 0.7) {
      overallHealth = "good";
    } else if (overallScore >= 0.5) {
      overallHealth = "fair";
    } else {
      overallHealth = "poor";
    }

    // Generate evidence-based recommendations
    if (heartRateAnalysis.status !== "normal") {
      if (heartRateAnalysis.status === "tachycardia") {
        recommendations.push("Practice deep breathing and relaxation techniques");
        recommendations.push("Reduce caffeine intake and stress");
        riskFactors.push("Elevated heart rate");
      } else if (heartRateAnalysis.status === "bradycardia") {
        recommendations.push("Monitor for dizziness or fatigue");
        recommendations.push("Ensure adequate hydration");
      }
    }

    if (bloodPressureAnalysis.status !== "normal") {
      if (bloodPressureAnalysis.status.includes("hypertension")) {
        recommendations.push("Reduce sodium intake and follow DASH diet");
        recommendations.push("Engage in regular aerobic exercise");
        recommendations.push("Monitor blood pressure daily");
        riskFactors.push("High blood pressure");
      } else if (bloodPressureAnalysis.status === "hypotension") {
        recommendations.push("Increase fluid intake");
        recommendations.push("Rise slowly from sitting/lying positions");
      }
    }

    if (temperatureAnalysis.status === "fever" || temperatureAnalysis.status === "high_fever") {
      recommendations.push("Rest and increase fluid intake");
      recommendations.push("Monitor for additional symptoms");
      riskFactors.push("Fever - possible infection");
    }

    if (oxygenAnalysis.status !== "normal") {
      recommendations.push("Ensure proper positioning and breathing");
      recommendations.push("Consider supplemental oxygen if available");
      riskFactors.push("Reduced oxygen saturation");
    }

    // Add general health recommendations
    if (recommendations.length === 0) {
      recommendations.push("Continue current health maintenance routine");
      recommendations.push("Maintain regular physical activity");
      recommendations.push("Follow balanced nutrition guidelines");
    }

    // Determine next check time based on clinical status
    let nextCheckTime = "4 hours";
    if (overallHealth === "critical") {
      nextCheckTime = "15 minutes";
    } else if (overallHealth === "poor") {
      nextCheckTime = "30 minutes";
    } else if (overallHealth === "fair") {
      nextCheckTime = "1 hour";
    } else if (overallHealth === "good") {
      nextCheckTime = "4 hours";
    } else {
      nextCheckTime = "8 hours";
    }

    // Calculate confidence based on data quality and consistency
    let confidence = 0.8;
    if (history.heartRate.length >= 5) {
      confidence += 0.1; // More data increases confidence
    }
    if (medicalAlerts.length > 0) {
      confidence -= 0.1; // Critical findings reduce confidence
    }
    confidence = Math.min(0.95, Math.max(0.3, confidence));

    return {
      overallHealth,
      recommendations,
      riskFactors,
      nextCheckTime,
      confidence,
      medicalAlerts,
      clinicalInsights
    };
  }
}
