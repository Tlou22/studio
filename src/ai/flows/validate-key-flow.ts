
'use server';
/**
 * @fileOverview A simple flow to validate the Gemini API key.
 *
 * - validateApiKey - A function that checks if the API key is valid by listing models.
 */

import {ai} from '@/ai/genkit';
import {z} from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const validateApiKeyFlow = ai.defineFlow(
  {
    name: 'validateApiKeyFlow',
    inputSchema: z.void(),
    outputSchema: z.object({
      valid: z.boolean(),
      message: z.string(),
    }),
  },
  async () => {
    if (!process.env.GEMINI_API_KEY) {
      return {
        valid: false,
        message:
          'GEMINI_API_KEY is not set in your environment. Please add it to the .env file.',
      };
    }
    try {
      // A lightweight call to check if the API key is valid.
      // We ask it a simple question and expect a short response.
      await ai.generate({
        model: googleAI.model('gemini-1.5-flash-latest'),
        prompt: 'Is the sky blue?',
      });
      return {valid: true, message: 'API Key is valid.'};
    } catch (error: any) {
      console.error('API Key validation failed:', error);
      // Check for common error messages indicating an invalid key
      const errorMessage =
        error.message || 'An unknown error occurred during validation.';
      if (errorMessage.includes('API key not valid')) {
        return {
          valid: false,
          message:
            'The provided GEMINI_API_KEY is invalid. Please check the key and try again.',
        };
      }
      if (errorMessage.includes('not found')) {
        return {
            valid: false,
            message: `An unexpected error occurred: ${errorMessage}. The model name might be incorrect.`
        }
      }
      if (errorMessage.includes('promptLogging')) {
         return {
          valid: false,
          message: `The Genkit plugin is sending an invalid 'promptLogging' parameter. Please update the code to remove it. Error: ${errorMessage}`,
        };
      }
      return {
        valid: false,
        message: `An unexpected error occurred: ${errorMessage}`,
      };
    }
  }
);

export async function validateApiKey(): Promise<{
  valid: boolean;
  message: string;
}> {
  return await validateApiKeyFlow();
}
