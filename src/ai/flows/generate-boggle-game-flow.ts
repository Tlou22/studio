
'use server';
/**
 * @fileOverview An AI flow to generate a Boggle game board.
 *
 * - generateBoggleGame - A function that takes a grid size and returns a board.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

const GenerateBoggleGameInputSchema = z.object({
  gridSize: z.number().int().min(3).max(6).describe('The size of the square grid (e.g., 4 for a 4x4 grid).'),
});
export type GenerateBoggleGameInput = z.infer<typeof GenerateBoggleGameInputSchema>;

// The output is now just the board. Word validation is handled separately.
const GenerateBoggleGameOutputSchema = z.object({
  board: z.array(z.array(z.string())).describe("The generated game board, represented as a 2D array of strings (letters)."),
});
export type GenerateBoggleGameOutput = z.infer<typeof GenerateBoggleGameOutputSchema>;

// Boggle dice for a classic 4x4 game. 'Qu' is represented as 'Q'.
const classicDice = [
    "AAEEGN", "ELRTTY", "AOOTTW", "ABBJOO",
    "EHRTVW", "CIMOTU", "DISTTY", "EIOSST",
    "DELRVY", "ACHOPS", "HIMNQU", "EEINSU",
    "EEGHNW", "AFFKPS", "HLNNRZ", "DEILRX"
];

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
    
    // Generate a board using a classic dice-based method for better playability.
    let boardLetters: string[] = [];
    if (gridSize === 4) {
        let dice = [...classicDice];
        for (let i = 0; i < 16; i++) {
            const randomDieIndex = Math.floor(Math.random() * dice.length);
            const die = dice.splice(randomDieIndex, 1)[0];
            const letter = die[Math.floor(Math.random() * die.length)];
            boardLetters.push(letter);
        }
    } else {
        // For other sizes, we'll just generate random letters for now.
        const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (let i = 0; i < gridSize * gridSize; i++) {
            boardLetters.push(alphabet[Math.floor(Math.random() * alphabet.length)]);
        }
    }

    // Convert flat array to 2D grid
    const board: string[][] = [];
    for (let i = 0; i < gridSize; i++) {
        board.push(boardLetters.slice(i * gridSize, (i + 1) * gridSize));
    }
    
    return { board };
  }
);


export async function generateBoggleGame(input: GenerateBoggleGameInput): Promise<GenerateBoggleGameOutput> {
  return generateBoggleGameFlow(input);
}
