import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

export const ai = genkit({
  plugins: [googleAI({apiKey: process.env.GEMINI_API_KEY})],
});

export function isApiKeyConfigured() {
    return !!process.env.GEMINI_API_KEY;
}
