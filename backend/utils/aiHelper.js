const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialize Gemini API (Expects GEMINI_API_KEY in .env)
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not defined in your .env. Running in Mock Mode.');
    return null;
  }
  // Initialize GoogleGenerativeAI by passing the apiKey directly as a string
  const ai = new GoogleGenerativeAI(apiKey);
  return ai;
};

const analyzeGrievanceText = async (rawText) => {
  const ai = getGeminiClient();

  const prompt = `
  You are an expert municipal reporting consultant and linguistic editor.
  Your task is to analyze this raw voice transcription reported by a citizen, and return structured JSON.
  
  CRITICAL CONTEXT:
  The input text is generated from real-time Speech-to-Text translation. It contains severe phonetic spelling mistakes, slurred grammar, missing words, and conversational filler words. 
  You MUST read it contextually, deduce the actual civic problem, correct all spelling errors, translate any non-English terms, and structure it professionally.
  Do NOT copy the raw, misspelled transcription text into the final outputs. Rewrite it completely.

  INPUT TEXT: "${rawText}"

  INSTRUCTIONS:
  1. Title generation:
     - Create a highly professional, concise, and specific title.
     - Format: "[Specific Issue] at [Area/Landmark]" (e.g. "Clogged Sewer Drain at Lane 4" or "Flickering Streetlight near Public Park").
     - Correct all spelling mistakes present in the transcription.
  2. Description generation:
     - Do NOT just copy the raw transcription.
     - Write a completely refined, formal 3-5 sentence description.
     - Detail the visual impact (e.g. "large quantities of waste"), public risk factors (e.g. "breeding ground for mosquitoes", "safety hazard for motorists"), and civic implications.
  3. Classify the issue into one of the following exact categories:
     - HYGIENE (garbage, sewage, sanitation, dead animals)
     - ROADS (potholes, road cracks, blocks)
     - ELECTRICITY (broken streetlights, hanging wires)
     - WATER (drainage overflows, pipe leaks, water logging)
     - SAFETY (open manholes, tree falls, fires)
     - INFRA (broken public benches, damaged bridges)
     - OTHER (any other issue)
  4. Estimate urgency/severity as: 'Low', 'Medium', or 'High' (High urgency for safety risks, open wires, fire hazards).

  RETURN ONLY THE JSON BLOCK, WITH THIS STRUCTURE:
  {
    "title": "Generated clean professional title",
    "description": "Completely rewritten, expanded, and grammatically correct English description",
    "category": "HYGIENE | ROADS | ELECTRICITY | WATER | SAFETY | INFRA | OTHER",
    "severity": "Low | Medium | High"
  }
  `;

  // Fallback mock response in case GEMINI_API_KEY is missing
  const getMockResponse = (text) => {
    const textLower = text.toLowerCase();
    let category = 'HYGIENE';
    let severity = 'Medium';
    
    if (textLower.includes('light') || textLower.includes('wire') || textLower.includes('current')) {
      category = 'ELECTRICITY';
    } else if (textLower.includes('pothole') || textLower.includes('road') || textLower.includes('bridge')) {
      category = 'ROADS';
    } else if (textLower.includes('water') || textLower.includes('leak') || textLower.includes('drain')) {
      category = 'WATER';
    } else if (textLower.includes('danger') || textLower.includes('fire') || textLower.includes('manhole')) {
      category = 'SAFETY';
      severity = 'High';
    }

    return {
      title: `Civic Issue: ${text.slice(0, 30)}...`,
      description: `Reported issue detailing: ${text}. Verified by local system rules.`,
      category,
      severity,
    };
  };

  if (!ai) {
    return getMockResponse(rawText);
  }

  try {
    const model = ai.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Clean any markdown wrapper (e.g. ```json ... ```) to parse JSON
    const cleanJson = responseText.replace(/```json|```/gi, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error('Gemini API Error:', error.message);
    return getMockResponse(rawText); // Recover with mock analysis
  }
};

module.exports = { analyzeGrievanceText };
