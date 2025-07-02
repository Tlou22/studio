'use server';

/**
 * @fileOverview This file defines a Genkit flow for suggesting taxi fares based on community data.
 *
 * - suggestFare - A function that takes a starting point and destination and suggests a fare.
 * - SuggestFareInput - The input type for the suggestFare function.
 * - SuggestFareOutput - The return type for the suggestFare function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestFareInputSchema = z.object({
  start: z.string().describe('The starting point of the taxi ride.'),
  destination: z.string().describe('The destination of the taxi ride.'),
});
export type SuggestFareInput = z.infer<typeof SuggestFareInputSchema>;

const SuggestFareOutputSchema = z.object({
  suggestedFare: z
    .string() // Changed to string to hold a textual explanation, not just a number.
    .describe('A suggested taxi fare based on community data.'),
});
export type SuggestFareOutput = z.infer<typeof SuggestFareOutputSchema>;

export async function suggestFare(input: SuggestFareInput): Promise<SuggestFareOutput> {
  return suggestFareFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestFarePrompt',
  input: {schema: SuggestFareInputSchema},
  output: {schema: SuggestFareOutputSchema},
  prompt: `You are a helpful assistant that suggests taxi fares based on community data.

  Given the following starting point and destination, suggest a reasonable taxi fare.
  Explain your reasoning using the community data. The suggested fare should be a string that includes the fare and a brief explanation. Limit to 2 sentences.

  Starting Point: {{{start}}}
  Destination: {{{destination}}}
  Community Fares: {{toolResults}}
  `,
  tools: [],
});

const suggestFareFlow = ai.defineFlow(
  {
    name: 'suggestFareFlow',
    inputSchema: SuggestFareInputSchema,
    outputSchema: SuggestFareOutputSchema,
  },
  async input => {
    // Fetch community fares (replace with actual data source/tool)
    // For now, use dummy data.
    const communityFares = [
      {start: 'A', destination: 'B', fare: 10},
      {start: 'A', destination: 'B', fare: 12},
      {start: 'C', destination: 'D', fare: 15},
    ];

    // Format community fares for the prompt
    const formattedCommunityFares = communityFares
      .map(fare => `${fare.start} to ${fare.destination}: $${fare.fare}`)
      .join('\n');

    const {output} = await prompt({
      ...input,
      toolResults: formattedCommunityFares,
    });

    return output!;
  }
);
