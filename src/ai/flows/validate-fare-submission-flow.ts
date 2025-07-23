
'use server';
/**
 * @fileOverview An AI flow to validate user-submitted taxi fares.
 *
 * - validateFareSubmission - A function that checks for typos and fare reasonableness.
 * - ValidateFareInput - The input type for the validation function.
 * - ValidateFareOutput - The return type for the validation function.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';

export const ValidateFareInputSchema = z.object({
  from: z.string().describe('The starting point of the taxi route.'),
  to: z.string().describe('The destination of the taxi route.'),
  fare: z.number().describe('The price of the fare.'),
  currencySymbol: z.string().describe('The currency symbol, e.g., "R" or "$".'),
});
export type ValidateFareInput = z.infer<typeof ValidateFareInputSchema>;

export const ValidateFareOutputSchema = z.object({
  isValid: z.boolean().describe('Whether the submission is considered valid without any suggestions.'),
  suggestedFrom: z.string().describe('A suggested correction for the "from" location. Same as input if no correction is needed.'),
  suggestedTo: z.string().describe('A suggested correction for the "to" location. Same as input if no correction is needed.'),
  warning: z.string().nullable().describe('A warning message if the fare seems unusually high or low for the route. Null if the fare seems reasonable.'),
});
export type ValidateFareOutput = z.infer<typeof ValidateFareOutputSchema>;


const prompt = ai.definePrompt({
    name: 'validateFarePrompt',
    model: googleAI.model('gemini-1.5-flash-latest'),
    input: { schema: ValidateFareInputSchema },
    output: { schema: ValidateFareOutputSchema },
    system: `You are a data validation expert for a South African taxi app called TaxiWav.
    Your task is to check user-submitted fares for obvious errors.

    1.  **Check for Typos**: Examine the 'from' and 'to' locations. If you spot a likely typo (e.g., "Sandtan", "Rondebosh"), correct it in 'suggestedFrom' and 'suggestedTo'. If they look correct, return them as is. These are often place names, suburbs, or major landmarks.
    2.  **Assess the Fare**: Based on the route and the fare amount (in the provided currency), determine if it's reasonable.
        - If the fare seems plausible, return 'warning' as null.
        - If the fare seems excessively high or low (e.g., R500 for a short 5km trip, or R2 for a long one), provide a brief, helpful warning like "This fare seems a bit high for this route. Are you sure it's correct?".
    3.  **Set Validity**:
        - If you made ANY corrections to the locations OR you are issuing a warning, set 'isValid' to false.
        - If everything looks perfect (no corrections, no warning), set 'isValid' to true.
    `,
    prompt: `Validate the following fare submission:
    - From: {{from}}
    - To: {{to}}
    - Fare: {{currencySymbol}}{{fare}}`,
});


const validateFareSubmissionFlow = ai.defineFlow(
  {
    name: 'validateFareSubmissionFlow',
    inputSchema: ValidateFareInputSchema,
    outputSchema: ValidateFareOutputSchema,
  },
  async (input) => {
    if (!isApiKeyConfigured()) {
        // If AI is not configured, we assume the submission is valid to not block the user.
        return {
            isValid: true,
            suggestedFrom: input.from,
            suggestedTo: input.to,
            warning: null,
        };
    }

    const response = await prompt(input);
    const output = response.output();
    
    if (!output) {
      // On failure, bypass validation
      return {
        isValid: true,
        suggestedFrom: input.from,
        suggestedTo: input.to,
        warning: null,
      };
    }
    return output;
  }
);


export async function validateFareSubmission(input: ValidateFareInput): Promise<ValidateFareOutput> {
  return await validateFareSubmissionFlow(input);
}
