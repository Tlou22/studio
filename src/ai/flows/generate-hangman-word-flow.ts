'use server';
/**
 * @fileOverview An AI flow to generate a word and a hint for a Hangman game.
 *
 * - generateHangmanWord - A function that takes a category and returns a word and a hint.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const GenerateHangmanWordInputSchema = z.object({
  category: z.string().describe('The category for the word, e.g., "Animals", "Movies", "South African Cities".'),
});
export type GenerateHangmanWordInput = z.infer<typeof GenerateHangmanWordInputSchema>;

const GenerateHangmanWordOutputSchema = z.object({
  word: z.string().describe("A single, appropriate word for the hangman game. It should not contain spaces or special characters. E.g., 'lion', not 'The Lion King'."),
  hint: z.string().describe('A short, clever hint for the generated word.'),
});
export type GenerateHangmanWordOutput = z.infer<typeof GenerateHangmanWordOutputSchema>;


const generateHangmanWordFlow = ai.defineFlow(
  {
    name: 'generateHangmanWordFlow',
    inputSchema: GenerateHangmanWordInputSchema,
    outputSchema: GenerateHangmanWordOutputSchema,
  },
  async (input) => {
    if (!isApiKeyConfigured()) {
        throw new Error("AI features are not configured. Please set the GEMINI_API_KEY.");
    }
    
    const prompt = ai.definePrompt({
        name: 'generateHangmanWordPrompt',
        model: googleAI.model('gemini-1.5-flash-latest'),
        input: { schema: GenerateHangmanWordInputSchema },
        output: { schema: GenerateHangmanWordOutputSchema },
        system: `You are a hangman game master. Your task is to generate a single word and a hint based on a given category.

        Rules:
        1.  The 'word' must be a single word without spaces, hyphens, or special characters.
        2.  The 'word' should be challenging but not obscure.
        3.  The 'hint' should be short and clever, helping the player guess the word without giving it away.
        4.  The word must be in English and lowercase.
        `,
        prompt: `Generate a hangman word and hint for the category: "{{category}}"`,
    });

    const { output } = await prompt(input);
    if (!output || !output.word || !output.hint) {
        throw new Error("Failed to generate a valid word and hint from the AI.");
    }
    
    // Sanitize the word one last time
    output.word = output.word.toLowerCase().replace(/[^a-z]/g, '');

    return output;
  }
);


export async function generateHangmanWord(input: GenerateHangmanWordInput): Promise<GenerateHangmanWordOutput> {
  return generateHangmanWordFlow(input);
}
