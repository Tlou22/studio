import { genkit, ModelArgument } from 'genkit'; // Import ModelArgument
import { googleAI } from '@genkit-ai/googleai'; // Import gemini helper for model definition

export const ai = genkit({
  plugins: [
    googleAI({ apiKey: process.env.GEMINI_API_KEY }),
  ],
});

// Define the Gemini model instance explicitly here, ensuring no hidden configs
// The .model() helper from googleAI typically does not add promptLogging by default in modern versions.
export const geminiFlashModel: ModelArgument = googleAI.model('gemini-1.5-flash-latest');

export function isApiKeyConfigured() {
  return !!process.env.GEMINI_API_KEY;
}
