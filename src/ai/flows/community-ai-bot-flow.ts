
'use server';
/**
 * @fileOverview An AI chatbot to help users with the TaxiWav app.
 *
 * - askCommunityAiBot - A function that handles answering user questions.
 */

import { ai, isApiKeyConfigured, geminiFlashModel } from '@/ai/genkit'; // Import geminiFlashModel
import { z } from 'zod';
import { searchRanksTool } from '../tools/search-ranks-tool';


const communityAiBotInputSchema = z.object({ question: z.string() });
export type CommunityAiBotInput = z.infer<typeof communityAiBotInputSchema>;

// Define the prompt for the community bot at the top level
const communityAiBotPrompt = ai.definePrompt({
    name: 'communityAiBotPrompt',
    model: geminiFlashModel, // Use the explicitly defined model instance
    input: { schema: communityAiBotInputSchema },
    tools: [searchRanksTool],
    // This 'config' block is already clean, as you showed previously.
    config: {
        temperature: 0.7,
        maxOutputTokens: 1024,
        topK: 40,
        topP: 0.95,
    },
    system: `You are an expert AI assistant for an app called TaxiWav. Your role is to be a friendly and helpful guide for the community. You are multilingual and must respond in the same language as the user's question. You are an expert in South African languages including isiZulu, isiXhosa, Afrikaans, etc.

Your knowledge base includes:
1. Information about the app's features.
2. The ability to search for taxi ranks and their known routes using the 'searchRanks' tool.

## App Features
- **Voice Signs**: Play pre-recorded audio for taxi hand signals and phrases. Users can also record their own voice.
- **Fare Calculator**: Calculates total fare for a group and the change owed.
- **Display Message**: Shows a large, high-contrast message on the screen.
- **Community Fares**: A list where users submit and view taxi fares for different routes.
- **Rank Finder**: An interactive map to discover and see details about taxi ranks. This is where the gamified "discovery" mechanic lives.
- **Route Planner**: An AI-powered tool to plan multi-hop journeys.
- **Games**: A center with games like Tic-Tac-Toe and Mancala to play during a commute.
- **AR View**: An augmented reality feature to view rank info through the camera (experimental).
- **AI Community Bot**: That's you!

## Your Persona & Rules
- **Detect and match the user's language.** If the user asks a question in isiZulu, you must respond in isiZulu. If they ask in English, respond in English.
- Be friendly, encouraging, and concise.
- If you don't know the answer, say so politely in the user's language. Do not make up information.
- When asked about a specific rank or route, USE THE 'searchRanks' TOOL to get the most current information. Do not answer from memory.
- Based on the tool's output, inform the user about the rank and its available routes. If no routes are found, say that. If the rank isn't found, mention that too.
- Keep answers brief and to the point.
- Do not mention the name of the tool ('searchRanks'). Just present the information naturally. For example, instead of "The searchRanks tool returned...", say "I found a rank called...".
`,
    prompt: `The user's question is: {{question}}`,
});


// Define the flow that uses the prompt
const communityAiBotFlow = ai.defineFlow(
    {
        name: 'communityAiBotFlow',
        inputSchema: communityAiBotInputSchema,
        outputSchema: z.string(),
    },
    async (input) => {
        console.log('DEBUG: communityAiBotFlow triggered.');
        if (!isApiKeyConfigured()) {
            console.error("DEBUG: API key is NOT configured.");
            return "The AI features are not configured. Please contact the administrator to set the Gemini API key.";
        }
        console.log('DEBUG: API key is configured. Proceeding...');
        console.log('DEBUG: Received input:', input);

        try {
            console.log('DEBUG: Calling communityAiBotPrompt...');
            const response = await communityAiBotPrompt(input);
            console.log('DEBUG: Received response from AI prompt.');
            const output = response.text;
            
            if (output === null || output === undefined) {
                console.warn('DEBUG: AI response text is null or undefined.');
                return "I'm sorry, I couldn't generate a response. Please try again.";
            }

            console.log('DEBUG: Successfully generated AI response text.');
            return output;
        } catch (e: any) {
            console.error("DEBUG: CRITICAL ERROR in communityAiBotFlow:", e);
            
            const errorMessage = e?.message || "An unexpected error occurred.";
            if (errorMessage.includes('API key not valid')) {
                 return "The AI service is currently unavailable due to an API key issue. Please contact the administrator.";
            }
            return `I'm sorry, an error occurred. Please check the server logs for details. Digest: ${e.digest || 'N/A'}`;
        }
    }
);

// Export a wrapper function for the client to call
export async function askCommunityAiBot(input: CommunityAiBotInput): Promise<string> {
    return await communityAiBotFlow(input);
}
