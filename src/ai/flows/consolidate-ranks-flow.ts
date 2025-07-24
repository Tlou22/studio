
'use server';
/**
 * @fileOverview An AI flow to consolidate and clean up taxi rank names.
 *
 * - consolidateRanksFlow - A function that takes a list of rank names for a single location
 *   and determines the canonical name and any duplicates.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

// Define the schema for the flow's input
const ConsolidateRanksInputSchema = z.object({
  rankNames: z.array(z.string()).describe("A list of all submitted names for a single taxi rank location, e.g., ['Bree St', 'Bree Street Rank', 'Bree Street Taxi Rank']."),
});
export type ConsolidateRanksInput = z.infer<typeof ConsolidateRanksInputSchema>;

// Define the schema for the flow's output
const ConsolidateRanksOutputSchema = z.object({
  canonicalName: z.string().describe("The single, best, most official-sounding name for this rank, chosen from the provided list or synthesized from them."),
  duplicateNames: z.array(z.string()).describe("A list of names from the input that are considered duplicates of the canonicalName."),
});
export type ConsolidateRanksOutput = z.infer<typeof ConsolidateRanksOutputSchema>;

// Define the prompt for the AI model
const prompt = ai.definePrompt({
    name: 'consolidateRanksPrompt',
    model: googleAI.model('gemini-1.5-flash-latest'),
    input: { schema: ConsolidateRanksInputSchema },
    output: { schema: ConsolidateRanksOutputSchema },
    system: `You are a data cleaning expert for a South African taxi app. Your task is to look at a list of user-submitted names for a single taxi rank and determine the best, most correct "canonical" name.

    Your process:
    1.  **Analyze the list**: The list contains variations for the same place. Examples: "Bree St", "Bree Street Rank", "Bree Taxi Rank". Another example: "Sandton City", "Sandton", "Sandton Rank".
    2.  **Choose the Canonical Name**: Select the name that is most complete and official-sounding. Prefer "Bree Street Taxi Rank" over "Bree St". Prefer "Sandton City" over "Sandton". If all names are very similar, just pick the most common or complete one. Do not invent a new name if a good one exists in the list.
    3.  **Identify Duplicates**: List all other names from the input that you consider to be a variation, abbreviation, or typo of the canonical name. If there are no duplicates, return an empty array.
    `,
    prompt: `Consolidate the following rank names:
    {{#each rankNames}}
    - {{this}}
    {{/each}}
    `,
});

// Define the main flow
const consolidateRanksFlow = ai.defineFlow(
  {
    name: 'consolidateRanksFlow',
    inputSchema: ConsolidateRanksInputSchema,
    outputSchema: ConsolidateRanksOutputSchema,
  },
  async (input) => {
    // If only one name is provided, there's nothing to consolidate.
    if (input.rankNames.length <= 1) {
      return {
        canonicalName: input.rankNames[0] || 'Unknown Rank',
        duplicateNames: [],
      };
    }

    if (!isApiKeyConfigured()) {
        // Fallback to simple logic if AI is not configured
        const mostFrequentName = input.rankNames.sort((a,b) => input.rankNames.filter(v => v===a).length - input.rankNames.filter(v => v===b).length).pop()!;
        return {
            canonicalName: mostFrequentName,
            duplicateNames: input.rankNames.filter(name => name !== mostFrequentName),
        };
    }

    try {
        const response = await prompt(input);
        const output = response.output;
        if (!output) {
            throw new Error("The AI failed to generate a response.");
        }
        return output;
    } catch (e) {
        console.error("Error in consolidateRanksFlow, using fallback:", e);
        // Fallback to simple logic on AI error
        const mostFrequentName = input.rankNames.sort((a,b) => input.rankNames.filter(v => v===a).length - input.rankNames.filter(v => v===b).length).pop()!;
        return {
            canonicalName: mostFrequentName,
            duplicateNames: input.rankNames.filter(name => name !== mostFrequentName),
        };
    }
  }
);

// Export a wrapper function for the client to call
export async function consolidateRanks(input: ConsolidateRanksInput): Promise<ConsolidateRanksOutput> {
  return await consolidateRanksFlow(input);
}
