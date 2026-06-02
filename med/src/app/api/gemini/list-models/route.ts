import { NextRequest, NextResponse } from 'next/server';

// Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyC_8EHrXRosfO_2GIYAWFWoW0xamqSt7Ko';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export async function GET(request: NextRequest) {
  try {
    console.log("Fetching available Gemini models...");
    
    // Call Gemini API to list models
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Gemini API error:", errorData);
      return NextResponse.json({ 
        error: 'Failed to fetch models', 
        status: response.status,
        details: errorData 
      }, { status: 500 });
    }

    const result = await response.json();
    console.log("Available models:", result);

    // Filter for models that support generateContent
    const models = result.models || [];
    const generateContentModels = models.filter((model: any) => 
      model.supportedGenerationMethods && 
      model.supportedGenerationMethods.includes('generateContent')
    );

    // Separate vision models (ones that can handle images)
    const visionModels = generateContentModels.filter((model: any) => 
      model.name.includes('vision') || 
      model.name.includes('image') ||
      model.name.includes('multimodal') ||
      model.description?.toLowerCase().includes('image') ||
      model.description?.toLowerCase().includes('vision')
    );

    return NextResponse.json({
      totalModels: models.length,
      generateContentModels: generateContentModels.length,
      visionModels: visionModels.length,
      allModels: models.map((model: any) => ({
        name: model.name,
        displayName: model.displayName,
        description: model.description,
        supportedMethods: model.supportedGenerationMethods,
        isVision: visionModels.includes(model)
      })),
      generateContentModelNames: generateContentModels.map((model: any) => model.name),
      visionModelNames: visionModels.map((model: any) => model.name)
    });

  } catch (error) {
    console.error("Error fetching Gemini models:", error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch models', 
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
