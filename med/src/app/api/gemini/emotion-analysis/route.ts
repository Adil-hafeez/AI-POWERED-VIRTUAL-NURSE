import { NextRequest, NextResponse } from 'next/server';

// Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyC_8EHrXRosfO_2GIYAWFWoW0xamqSt7Ko';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const GEMINI_LIST_MODELS_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export async function POST(request: NextRequest) {
  try {
    const { image, instruction, listModels } = await request.json();

    // If requesting to list models, return available models
    if (listModels) {
      console.log("Fetching available Gemini models...");
      
      const response = await fetch(`${GEMINI_LIST_MODELS_URL}?key=${GEMINI_API_KEY}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        const errorData = await response.text();
        return NextResponse.json({ error: 'Failed to fetch models', details: errorData }, { status: 500 });
      }

      const result = await response.json();
      const models = result.models || [];
      
      return NextResponse.json({
        totalModels: models.length,
        models: models.map((model: any) => ({
          name: model.name,
          displayName: model.displayName,
          description: model.description,
          supportedMethods: model.supportedGenerationMethods
        }))
      });
    }

    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    console.log("Received image, length:", image.length);

    // Validate base64 image
    let base64Data;
    if (typeof image === 'string' && image.includes(',')) {
      base64Data = image.split(',')[1];
    } else if (typeof image === 'string') {
      base64Data = image;
    } else {
      return NextResponse.json({ error: 'Invalid image format' }, { status: 400 });
    }

    // Prepare the request for Gemini with simplified structure
    const requestBody = {
      contents: [{
        parts: [
          {
            text: instruction || "Analyze the facial expression in this image. Return ONLY a JSON object with: mood (happy/sad/angry/surprised/anxious/neutral), confidence (0.0-1.0), explanation (brief)."
          },
          {
            inline_data: {
              mime_type: "image/jpeg",
              data: base64Data
            }
          }
        ]
      }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 500
      }
    };

    console.log("Sending request to Gemini API...");

    // Call Gemini API
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Gemini API error:", errorData);
      return NextResponse.json({ 
        error: 'Gemini API error', 
        status: response.status,
        details: errorData 
      }, { status: 500 });
    }

    const result = await response.json();
    console.log("Gemini API response:", result);

    // Extract the generated text - handle different response structures
    let generatedText = '';
    
    if (result.candidates && result.candidates.length > 0) {
      const candidate = result.candidates[0];
      console.log("Candidate structure:", candidate);
      
      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        generatedText = candidate.content.parts[0].text;
        console.log("Generated text from parts:", generatedText);
      } else if (candidate.content && candidate.content.text) {
        generatedText = candidate.content.text;
        console.log("Generated text from content.text:", generatedText);
      } else if (candidate.text) {
        generatedText = candidate.text;
        console.log("Generated text from candidate.text:", generatedText);
      } else {
        console.error("Invalid candidate structure:", candidate);
        console.log("Content keys:", candidate.content ? Object.keys(candidate.content) : "No content");
        return NextResponse.json({ error: 'Invalid response structure from Gemini' }, { status: 500 });
      }
    } else if (result.text) {
      generatedText = result.text;
      console.log("Generated text from result.text:", generatedText);
    } else {
      console.error("No candidates or text in response:", result);
      return NextResponse.json({ error: 'Invalid response structure from Gemini' }, { status: 500 });
    }

    // Parse the JSON response
    let parsedResponse;
    try {
      console.log("Attempting to parse Gemini response...");
      
      // Clean the response text to extract JSON
      let jsonText = generatedText;
      
      // Try to find JSON in the response
      const jsonMatch = generatedText.match(/\{[^{}]*\{[^{}]*\}[^{}]*\}|\{[^{}]*\}/g);
      if (jsonMatch) {
        // Try the largest JSON object found
        const largestJson = jsonMatch.reduce((largest: string, current: string) => 
          current.length > largest.length ? current : largest
        );
        jsonText = largestJson;
        console.log("Found JSON in response:", jsonText);
      }
      
      parsedResponse = JSON.parse(jsonText);
      console.log("Successfully parsed JSON:", parsedResponse);
      
    } catch (parseError) {
      console.error("Failed to parse Gemini response as JSON:", parseError);
      console.log("Original text was:", generatedText);
      
      // Fallback: try to extract mood from text using regex
      const moodMatch = generatedText.toLowerCase().match(/(happy|sad|angry|surprised|anxious|neutral)/i);
      const confidenceMatch = generatedText.toLowerCase().match(/confidence[:\s]*(0?\.\d+|1\.0|1)/i);
      
      parsedResponse = {
        mood: moodMatch ? moodMatch[1].toLowerCase() : 'neutral',
        confidence: confidenceMatch ? parseFloat(confidenceMatch[1]) : 0.5,
        explanation: generatedText.substring(0, 100)
      };
      
      console.log("Using fallback parsing:", parsedResponse);
    }

    console.log("Parsed response:", parsedResponse);

    // Validate and sanitize the response
    const validMoods = ['happy', 'sad', 'angry', 'surprised', 'anxious', 'neutral'];
    const mood = validMoods.includes(parsedResponse.mood?.toLowerCase()) ? parsedResponse.mood.toLowerCase() : 'neutral';
    const confidence = typeof parsedResponse.confidence === 'number' ? Math.max(0.1, Math.min(1.0, parsedResponse.confidence)) : 0.5;
    const explanation = typeof parsedResponse.explanation === 'string' ? parsedResponse.explanation.substring(0, 200) : 'No explanation';

    return NextResponse.json({
      mood,
      confidence,
      explanation
    });

  } catch (error) {
    console.error("Error in Gemini emotion analysis:", error);
    return NextResponse.json(
      { 
        error: 'Failed to analyze emotion', 
        details: error instanceof Error ? error.message : 'Unknown error',
        fallback: {
          mood: 'neutral',
          confidence: 0.3,
          explanation: 'Analysis failed, using neutral fallback'
        }
      },
      { status: 500 }
    );
  }
}
