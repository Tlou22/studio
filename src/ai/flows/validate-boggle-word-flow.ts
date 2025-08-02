
'use server';
/**
 * @fileOverview An AI flow to validate a single Boggle word against a board.
 *
 * - validateBoggleWord - A function that checks if a word is valid for a given board.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const ValidateBoggleWordInputSchema = z.object({
  board: z.array(z.array(z.string())).describe("The game board, a 2D array of letters."),
  word: z.string().describe("The word to validate."),
});
export type ValidateBoggleWordInput = z.infer<typeof ValidateBoggleWordInputSchema>;

const ValidateBoggleWordOutputSchema = z.object({
  isValid: z.boolean().describe("Whether the word is valid and can be formed on the board."),
  reason: z.string().optional().describe("The reason why the word is invalid, if applicable."),
});
export type ValidateBoggleWordOutput = z.infer<typeof ValidateBoggleWordOutputSchema>;

const prompt = ai.definePrompt({
    name: 'validateBoggleWordPrompt',
    model: googleAI.model('gemini-1.5-flash-latest'),
    input: { schema: ValidateBoggleWordInputSchema },
    output: { schema: ValidateBoggleWordOutputSchema },
    system: `You are a Boggle referee. Your task is to validate if a given word can be formed on the board according to Boggle rules.

Boggle Rules:
1. The word must be at least 3 letters long.
2. The letters of the word must be formed from adjacent tiles on the board. Adjacency includes horizontal, vertical, and diagonal connections.
3. A single tile cannot be used more than once in the formation of a single word.
4. The letter 'Q' on the board counts as 'QU'.
5. The word must be a valid English word.

Your process:
1. Check if the submitted word is a valid English word. If not, set 'isValid' to false and the reason to "Not a real word."
2. Check if the word can be traced on the board following the adjacency and no-reuse rules. If not, set 'isValid' to false and the reason to "Cannot be formed on the board."
3. If the word is valid and can be formed on the board, set 'isValid' to true.
`
});


const validateBoggleWordFlow = ai.defineFlow(
  {
    name: 'validateBoggleWordFlow',
    inputSchema: ValidateBoggleWordInputSchema,
    outputSchema: ValidateBoggleWordOutputSchema,
  },
  async (input) => {
    if (!isApiKeyConfigured()) {
        throw new Error("AI features are not configured. Please set the GEMINI_API_KEY.");
    }

    const boardString = input.board.map(row => row.join(' ')).join('\n');

    const { output } = await prompt({
        ...input,
        prompt: `Board:\n${boardString}\n\nWord to validate: ${input.word}`
    });

    if (!output) {
        throw new Error("AI failed to generate a validation response.");
    }

    return output;
  }
);


export async function validateBoggleWord(input: ValidateBoggleWordInput): Promise<ValidateBoggleWordOutput> {
  return validateBoggleWordFlow(input);
}
