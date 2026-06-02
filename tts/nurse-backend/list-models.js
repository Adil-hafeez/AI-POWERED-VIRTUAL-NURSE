import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

async function listModels() {
  try {
    console.log('🔍 Listing available models...');
    
    const apiKey = process.env.GOOGLE_AI_API_KEY;
    
    // Use REST API directly to list models
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    
    if (response.ok) {
      const data = await response.json();
      console.log('\n✅ Available Models:');
      data.models.forEach(model => {
        console.log(`- ${model.name} (${model.displayName})`);
        console.log(`  Supported methods: ${model.supportedGenerationMethods?.join(', ') || 'None'}`);
        console.log('');
      });
    } else {
      console.error('❌ Failed to list models:', response.status, response.statusText);
      const errorData = await response.text();
      console.error('Error details:', errorData);
    }
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  }
}

listModels();
