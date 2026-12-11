const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });

const { GoogleGenerativeAI } = require('@google/generative-ai');

const testModels = async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("API Key missing!");
    return;
  }

  const ai = new GoogleGenerativeAI(apiKey);
  const models = [
    'gemini-1.5-flash',
    'gemini-1.5-flash-latest',
    'gemini-1.5-pro',
    'gemini-pro',
  ];

  for (const m of models) {
    try {
      console.log(`Testing model: ${m}...`);
      const model = ai.getGenerativeModel({ model: m });
      const result = await model.generateContent("Say hello");
      console.log(`  Success for ${m}! Response: ${result.response.text().trim()}`);
      break; // Stop on first working model
    } catch (err) {
      console.log(`  Failed for ${m}: ${err.message}`);
    }
  }
};

testModels();
