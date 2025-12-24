import dotenv from 'dotenv';
import { HttpsProxyAgent } from 'https-proxy-agent';
import fetch from 'node-fetch';

dotenv.config();

const proxyAgent = new HttpsProxyAgent('http://B211330:VQ33VE@studentnet.rgukt.ac.in:3128');

const fetchWithProxy = (url, options = {}) => {
  return fetch(url, {
    ...options,
    agent: proxyAgent
  });
};

async function listModels() {
  try {
    console.log('Fetching available models...');
    
    const response = await fetchWithProxy(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
    );

    const data = await response.json();
    
    if (data.error) {
      console.error('API Error:', data.error);
      return;
    }
    
    console.log('\nAvailable models:');
    data.models.forEach(model => {
      console.log(`- ${model.name}`);
      console.log(`  Supported methods: ${model.supportedGenerationMethods.join(', ')}`);
    });
  } catch (error) {
    console.error('Error:', error.message);
  }
}

listModels();