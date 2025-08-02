
'use server';
/**
 * @fileOverview An AI flow to generate a Boggle game board and its solution.
 *
 * - generateBoggleGame - A function that takes a grid size and returns a board and a list of all possible words.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const GenerateBoggleGameInputSchema = z.object({
  gridSize: z.number().int().min(3).max(6).describe('The size of the square grid (e.g., 4 for a 4x4 grid).'),
});
export type GenerateBoggleGameInput = z.infer<typeof GenerateBoggleGameInputSchema>;

const GenerateBoggleGameOutputSchema = z.object({
  board: z.array(z.array(z.string())).describe("The generated game board, represented as a 2D array of strings (letters)."),
  validWords: z.array(z.string()).describe("A comprehensive list of all valid English words that can be formed on the generated board according to Boggle rules."),
});
export type GenerateBoggleGameOutput = z.infer<typeof GenerateBoggleGameOutputSchema>;


const generateBoggleGameFlow = ai.defineFlow(
  {
    name: 'generateBoggleGameFlow',
    inputSchema: GenerateBoggleGameInputSchema,
    outputSchema: GenerateBoggleGameOutputSchema,
  },
  async ({ gridSize }) => {
    if (!isApiKeyConfigured()) {
        throw new Error("AI features are not configured. Please set the GEMINI_API_KEY.");
    }

    const prompt = ai.definePrompt({
        name: 'generateBoggleGamePrompt',
        model: googleAI.model('gemini-1.5-flash-latest'),
        output: { schema: GenerateBoggleGameOutputSchema },
        system: `You are a Boggle game creator. Your task is to generate a random, square Boggle board of a specified size and a complete list of all possible valid English words on that board.

        Rules:
        1.  The board letters should be a random but sensible distribution. The letter 'Q' should be treated as 'QU'.
        2.  The 'validWords' list must be comprehensive and include all findable words of 3 letters or more.
        3.  The board should be represented as a 2D array of uppercase letters.
        4.  The word list should be an array of lowercase strings.
        `
    });
    
    const { output } = await prompt({
        prompt: `Generate a ${gridSize}x${gridSize} Boggle board and find all possible words.`
    });

    if (!output || !output.board || !output.validWords) {
        throw new Error("The AI failed to generate a complete Boggle game. Please try again.");
    }

    // Ensure all words are lowercase for consistent checking
    output.validWords = output.validWords.map(word => word.toLowerCase());

    return output;
  }
);


export async function generateBoggleGame(input: GenerateBoggleGameInput): Promise<GenerateBoggleGameOutput> {
  return generateBoggleGameFlow(input);
}
