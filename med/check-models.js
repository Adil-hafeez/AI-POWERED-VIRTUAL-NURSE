import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = 'AIzaSyDE4S0PjZ2DOIU4ewzcS2R7zQomZTBbAqA';
const genAI = new GoogleGenerativeAI(apiKey);

fetch('https://generativelanguage.googleapis.com/v1beta/models?key=' + apiKey)
  .then(res => res.json())
  .then(data => {
    console.log('Available models:');
    data.models.forEach(model => {
      if (model.name.includes('tts') || model.name.includes('audio') || model.name.includes('speech')) {
        console.log('- ' + model.name + ' (' + model.displayName + ')');
      }
    });
  })
  .catch(err => console.error('Error:', err.message));
