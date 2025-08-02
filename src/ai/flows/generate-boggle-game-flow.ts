
'use server';
/**
 * @fileOverview An AI flow to generate a Boggle game board and its solution.
 *
 * - generateBoggleGame - A function that takes a grid size and returns a board and all possible words.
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
  allWords: z.array(z.string()).describe('A comprehensive list of all valid English words of 3 or more letters that can be found on the board.'),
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
        // For other sizes, we'll just generate random letters for now. A more complex
        // frequency-based generation could be implemented here.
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
    const boardString = board.map(row => row.join(' ')).join('\n');

    const prompt = `
      You are a Boggle game expert. Given the following ${gridSize}x${gridSize} Boggle board, find all possible valid English words.

      Rules:
      1. Words must be at least 3 letters long.
      2. Letters must be adjacent (horizontally, vertically, or diagonally).
      3. A letter's cell cannot be used more than once in a single word.
      4. The letter 'Q' on the board represents 'Qu'.

      Board:
      ${boardString}

      Your task is to return a JSON object with a single key "allWords", which is an array of all the valid words you found, sorted from longest to shortest. Return the words in uppercase.
    `;

    const { output } = await ai.generate({
        model: googleAI.model('gemini-1.5-flash-latest'),
        prompt: prompt,
        responseFormat: 'json',
    });

    if (!output || !output.allWords || !Array.isArray(output.allWords)) {
        throw new Error("Failed to generate a valid word list from the AI.");
    }

    return {
        board,
        allWords: output.allWords.map((word: string) => word.toUpperCase()),
    };
  }
);


export async function generateBoggleGame(input: GenerateBoggleGameInput): Promise<GenerateBoggleGameOutput> {
  return generateBoggleGameFlow(input);
}
