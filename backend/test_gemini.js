const dotenv = require('dotenv');
const path = require('path');

// Load .env variables from the backend folder
dotenv.config({ path: path.join(__dirname, '.env') });

const { analyzeGrievanceText } = require('./utils/aiHelper');

const test = async () => {
  const rawText = "there is pathhle at tatt place request govermet to solve this isisue soon";
  console.log("Starting diagnostic test...");
  console.log("Loaded GEMINI_API_KEY:", process.env.GEMINI_API_KEY ? "EXISTS (length: " + process.env.GEMINI_API_KEY.length + ")" : "MISSING");
  
  try {
    const result = await analyzeGrievanceText(rawText);
    console.log("\nResult from analyzeGrievanceText:");
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error("\nDiagnostic Test Failed with Error:", error);
  }
};

test();
