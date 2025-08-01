
'use server';
/**
 * @fileOverview An AI flow to generate image pairs for a memory match game.
 *
 * - generateMemoryMatchImages - A function that takes a theme and pair count
 *   and returns a list of data URIs for the images.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

export const GenerateImagesInputSchema = z.object({
  theme: z.string().describe('The theme for the images, e.g., "South African animals" or "common fruits".'),
  numPairs: z.number().int().positive().describe('The number of image pairs to generate.'),
});
export type GenerateImagesInput = z.infer<typeof GenerateImagesInputSchema>;

// The output is an array of objects, each containing two identical base64 image strings for a pair.
export const GenerateImagesOutputSchema = z.array(z.object({
    id: z.number(),
    imageSrc: z.string().describe("A data URI of the generated image. Expected format: 'data:image/png;base64,<encoded_data>'."),
}));
export type GenerateImagesOutput = z.infer<typeof GenerateImagesOutputSchema>;


const generateImageFlow = ai.defineFlow(
  {
    name: 'generateImageFlow',
    inputSchema: z.object({ subject: z.string() }),
    outputSchema: z.string(),
  },
  async (input) => {
    const { media } = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: `a single ${input.subject}, on a plain white background, sticker style, simple, clean lines, vibrant colors`,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
      throw new Error(`Failed to generate an image for "${input.subject}".`);
    }
    return media.url;
  }
);


const memoryMatchFlow = ai.defineFlow(
  {
    name: 'memoryMatchFlow',
    inputSchema: GenerateImagesInputSchema,
    outputSchema: GenerateImagesOutputSchema,
  },
  async ({ theme, numPairs }) => {
    if (!isApiKeyConfigured()) {
      throw new Error("AI features are not configured. Please set the GEMINI_API_KEY.");
    }

    const { output: subjects } = await ai.generate({
      model: googleAI.model('gemini-1.5-flash'),
      prompt: `Generate a list of ${numPairs} distinct, simple, concrete subjects related to the theme "${theme}". Provide the list as a simple JSON array of strings. For example: ["apple", "banana", "orange"].`,
      config: { response: { format: 'json' } },
    });
    
    if (!subjects) {
      throw new Error('Could not generate subjects for the given theme.');
    }

    let subjectList: string[];
    try {
        subjectList = JSON.parse(subjects);
    } catch {
        // Fallback if the model doesn't return perfect JSON
        subjectList = subjects.split(',').map(s => s.trim().replace(/["\[\]]/g, ''));
    }

    const imageGenerationPromises = subjectList.map((subject) =>
      generateImageFlow({ subject })
    );

    const imageResults = await Promise.all(imageGenerationPromises);
    
    const imagePairs = imageResults.map((src, index) => ({
      id: index,
      imageSrc: src,
    }));

    return imagePairs;
  }
);

export async function generateMemoryMatchImages(input: GenerateImagesInput): Promise<GenerateImagesOutput> {
  return memoryMatchFlow(input);
}
