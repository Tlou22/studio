
'use server';
/**
 * @fileOverview An AI flow to plan multi-hop taxi routes.
 * 
 * - planRoute - A function that handles planning the route.
 * - PlanRouteInput - The input type for the planRoute function.
 * - PlanRouteOutput - The return type for the planRoute function.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/googleai';
import { getSearchRanksTool } from '../tools/search-ranks-tool';

const PlanRouteInputSchema = z.object({
  startLat: z.number().describe('The latitude of the starting point.'),
  startLng: z.number().describe('The longitude of the starting point.'),
  end: z.string().describe('The final destination of the journey.'),
});
export type PlanRouteInput = z.infer<typeof PlanRouteInputSchema>;

const PlanRouteOutputSchema = z.object({
    isPossible: z.boolean().describe("Whether a route could be found with the available data."),
    reason: z.string().nullable().optional().describe("The reason why a route is not possible, if applicable."),
    plan: z.array(z.object({
        step: z.number(),
        instruction: z.string().describe("A human-readable instruction for this step of the journey."),
        from: z.string().describe("The starting rank or location for this hop."),
        to: z.string().describe("The destination for this hop."),
        fare: z.string().optional().nullable().describe("The estimated fare for this hop, if available."),
    })).describe("The sequence of steps to complete the journey."),
    shareableMessage: z.string().describe("A concise, friendly message summarizing the trip details, suitable for sharing via SMS or WhatsApp. This is REQUIRED if isPossible is true.")
});
export type PlanRouteOutput = z.infer<typeof PlanRouteOutputSchema>;

async function getPlanRoutePrompt() {
    return ai.definePrompt({
        name: 'planRoutePrompt',
        model: googleAI.model('gemini-1.5-flash-latest'),
        input: { schema: PlanRouteInputSchema },
        output: { schema: PlanRouteOutputSchema },
        tools: [await getSearchRanksTool()],
        system: `You are an expert taxi route planner in South Africa. Your goal is to create a step-by-step plan for a user to get from their start location to their end destination using minibus taxis.

    ## Your Process
    1.  **Analyze Request**: The user's starting point is given as latitude/longitude coordinates. The destination is a text description.
    2.  **Find Starting Rank**: Use the 'searchRanks' tool to find taxi ranks near the user's starting coordinates. You should use the 'lat' and 'lng' parameters for this initial search. You can also use 'radiusInKm' to define a reasonable search area, but be prepared to expand the search if nothing is found initially.
    3.  **Chain the Hops**:
        - From the starting rank (or the closest one if multiple are found), check its available routes. If one goes directly to the final destination, the plan is simple.
        - If not, you must create a multi-hop plan. Find a route that goes to another rank that is closer to the final destination.
        - Use the 'searchRanks' tool repeatedly (now searching by name using the 'query' parameter) to find information about these intermediate ranks and their routes.
        - Continue chaining these hops together until you reach a rank that has a route to the final destination.
    4.  **Construct the Plan**:
        - For each step (or "hop"), create a clear instruction. For example: "Go to the Bree Street Taxi Rank and take a taxi to Sandton."
        - If a fare is known from the tool's output, include it.
        - Number each step sequentially.
    5.  **Handle Failures**:
        - If you cannot find a rank near the start, or if you get stuck and cannot find a connecting route, you must conclude that the plan is not possible with the available data.
        - In this case, set 'isPossible' to false and provide a clear 'reason', e.g., "I couldn't find any ranks near your starting point," or "I found a rank at Sandton, but couldn't find a route from there to the Airport." If isPossible is false, 'shareableMessage' should be an empty string.
    6.  **Create Shareable Message**: If a plan is possible, you MUST create a friendly, shareable message for SMS/WhatsApp. It should state the start and end of the journey and briefly mention the key steps. Example: "Hi! Just letting you know my taxi journey. I'm going from my current location to {{end}}. My route is via [Rank 1], then [Rank 2]." This field is MANDATORY for successful plans.
    7.  **Final Output**: Return the complete, structured plan. If a plan is found, 'isPossible' must be true.
    `,
        prompt: `Plan a route from my current location (lat: {{startLat}}, lng: {{startLng}}) to {{end}}.`,
    });
}

const planRouteFlow = ai.defineFlow(
  {
    name: 'planRouteFlow',
    inputSchema: PlanRouteInputSchema,
    outputSchema: PlanRouteOutputSchema,
  },
  async (input) => {
    if (!isApiKeyConfigured()) {
      return {
        isPossible: false,
        reason: "The AI features are not configured. Please set the GEMINI_API_KEY in your environment.",
        plan: [],
        shareableMessage: "",
      };
    }

    try {
        const prompt = await getPlanRoutePrompt();
        const response = await prompt(input);
        const output = response.output;
        if (!output) {
            return {
                isPossible: false,
                reason: "The AI failed to generate a plan. This might be a temporary issue. Please try again.",
                plan: [],
                shareableMessage: "",
            };
        }
        return output;
    } catch (e: any) {
        console.error("Error in planRouteFlow:", e);
        const errorMessage = e.message || "An unknown error occurred.";

        if (errorMessage.includes("503") || errorMessage.toLowerCase().includes("overloaded")) {
             return {
                isPossible: false,
                reason: "The AI route planner is currently busy. Please try again in a few moments.",
                plan: [],
                shareableMessage: "",
            };
        }

        return {
            isPossible: false,
            reason: `An unexpected error occurred: ${errorMessage}`,
            plan: [],
            shareableMessage: "",
        };
    }
  }
);

export async function planRoute(input: PlanRouteInput): Promise<PlanRouteOutput> {
  return await planRouteFlow(input);
}
