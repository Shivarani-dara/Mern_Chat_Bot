import dotenv from 'dotenv';
import { HttpsProxyAgent } from 'https-proxy-agent';
import fetch from 'node-fetch';

dotenv.config();

// Configure proxy (needed for hostel network)
const proxyAgent = new HttpsProxyAgent('http://B211330:VQ33VE@studentnet.rgukt.ac.in:3128');

const fetchWithProxy = (url, options = {}) => {
    return fetch(url, {
        ...options,
        agent: proxyAgent
    });
};

const getGeminiResponse = async (message) => {
    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            contents: [{
                parts: [{
                    text: message
                }]
            }]
        })
    };
    
    try {
        const response = await fetchWithProxy(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, 
            options
        );
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message);
        }
        
        return data.candidates[0].content.parts[0].text;
    }
    catch (error) {
        console.error('Error:', error.message);
        throw error; // Re-throw so the caller can handle it
    }
};

export default getGeminiResponse;