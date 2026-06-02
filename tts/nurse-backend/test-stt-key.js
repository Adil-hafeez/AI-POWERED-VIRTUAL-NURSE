import dotenv from 'dotenv';
import { speechToText } from './services/speechService.js';
import { readFileSync } from 'fs';

// Load environment variables
dotenv.config();

// Test the STT API key
async function testSTT() {
  try {
    console.log('🔑 Testing STT API key...');
    console.log('🔑 STT Key present:', process.env.GOOGLE_STT_API_KEY ? 'Yes' : 'No');
    
    // Create a small test audio buffer (1 second of silence)
    const testAudioBuffer = Buffer.alloc(16000 * 2); // 16kHz, 16-bit, 1 second
    
    const result = await speechToText(testAudioBuffer, {
      encoding: 'LINEAR16',
      sampleRateHertz: 16000,
      languageCode: 'en-US'
    });
    
    console.log('✅ STT API key is working');
    console.log('Result:', result);
    
  } catch (error) {
    console.error('❌ STT API key test failed:', error.message);
    
    if (error.message.includes('API key')) {
      console.error('🔑 Please check your GOOGLE_STT_API_KEY in the .env file');
    } else if (error.message.includes('quota')) {
      console.error('💳 API quota exceeded or billing not enabled');
    } else if (error.message.includes('permission')) {
      console.error('🔒 API key does not have permission to access Speech-to-Text API');
    }
  }
}

testSTT();
