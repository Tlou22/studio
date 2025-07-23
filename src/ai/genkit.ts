import {genkit, genkitPlugin} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

// Custom plugin to check for API key, defined using the genkitPlugin factory.
const apiKeyCheckPlugin = genkitPlugin(
  'apiKeyChecker',
  async () => {
    return {
      async onInit() {
        if (!process.env.GEMINI_API_KEY) {
            console.warn(
                'The GEMINI_API_KEY environment variable is not set. The AI bot will not function.'
            );
        }
      },
    };
  }
);

export const ai = genkit({
  plugins: [apiKeyCheckPlugin, googleAI()],
  model: 'googleai/gemini-2.0-flash',
});

export function isApiKeyConfigured() {
    return !!process.env.GEMINI_API_KEY;
}
