'use server';
/**
 * @fileOverview An AI flow to generate an image for the sliding puzzle game.
 *
 * - generatePuzzleImage - A function that takes a theme and returns a data URI for the image.
 * - GeneratePuzzleImageInput - The input type for the generatePuzzleImage function.
 */
import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';

const GeneratePuzzleImageInputSchema = z.object({
  theme: z.string().describe('The theme or subject for the image, e.g., "a majestic lion" or "a futuristic city".'),
});
export type GeneratePuzzleImageInput = z.infer<typeof GeneratePuzzleImageInputSchema>;

const GeneratePuzzleImageOutputSchema = z.string().describe("A data URI of the generated image. Expected format: 'data:image/png;base64,<encoded_data>'.");
export type GeneratePuzzleImageOutput = z.infer<typeof GeneratePuzzleImageOutputSchema>;

const generateImageFlow = ai.defineFlow(
  {
    name: 'generatePuzzleImageFlow',
    inputSchema: GeneratePuzzleImageInputSchema,
    outputSchema: GeneratePuzzleImageOutputSchema,
  },
  async (input) => {
    if (!isApiKeyConfigured()) {
        throw new Error("AI features are not configured. Please set the GEMINI_API_KEY.");
    }
    
    const { media } = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: `A vibrant, detailed, square-shaped image for a children's sliding puzzle, based on the theme: "${input.theme}". The image should be interesting and clear. Photorealistic style.`,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
        // You might want to specify aspectRatio: '1:1' if the model supports it to ensure a square image.
        // As of now, we will rely on the prompt to guide the shape.
      },
    });

    if (!media?.url) {
      throw new Error(`Failed to generate an image for the theme "${input.theme}".`);
    }
    return media.url;
  }
);


export async function generatePuzzleImage(input: GeneratePuzzleImageInput): Promise<GeneratePuzzleImageOutput> {
  return generateImageFlow(input);
}
