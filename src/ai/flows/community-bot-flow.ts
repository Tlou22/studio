
'use server';
/**
 * @fileOverview An AI chatbot to help users with the TaxiWav app.
 *
 * - askCommunityBot - A function that handles answering user questions.
 */

import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { z } from 'zod';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { googleAI } from '@genkit-ai/googleai';

// Define the schema for the rank search tool
const searchRanksSchema = z.object({
  query: z.string().describe('The name or location of the taxi rank to search for. For example: "Sandton" or "Bree Street"'),
});

// Define the tool that searches for ranks in Firestore
export const searchRanksTool = ai.defineTool(
  {
    name: 'searchRanks',
    description: 'Search for taxi ranks by name or location to answer questions about routes and availability.',
    inputSchema: searchRanksSchema,
    outputSchema: z.array(z.object({
        name: z.string(),
        routes: z.array(z.string()),
    })),
  },
  async (input) => {
    if (!db) {
        console.error("Firestore is not available.");
        return [];
    }
    console.log(`AI searching for ranks with query: "${input.query}"`);
    const searchTerm = input.query.toLowerCase();
    
    // This is a simplified search. A more robust solution might use a dedicated search service like Algolia.
    const ranksSnapshot = await getDocs(collection(db, "communityFares"));

    const rankMap = new Map<string, {name: string, routes: Set<string>}>();

    ranksSnapshot.forEach(doc => {
        const data = doc.data();
        const rankName = data.notes || data.from;
        
        if (rankName && rankName.toLowerCase().includes(searchTerm)) {
            const rankIdentifier = `${data.lat?.toFixed(4)},${data.lng?.toFixed(4)}`;
            if (!rankMap.has(rankIdentifier)) {
                rankMap.set(rankIdentifier, { name: rankName, routes: new Set() });
            }
            if (data.to && data.to !== 'N/A') {
                rankMap.get(rankIdentifier)!.routes.add(data.to);
            }
        }
    });

    const results = Array.from(rankMap.values()).map(r => ({
        name: r.name,
        routes: Array.from(r.routes),
    }));

    console.log(`Found ${results.length} ranks matching query.`);
    return results;
  }
);


const communityBotInputSchema = z.object({ question: z.string() });

// Define the prompt for the community bot
const prompt = ai.definePrompt({
    name: 'communityBotPrompt',
    model: googleAI.model('gemini-1.5-flash-latest'),
    input: { schema: communityBotInputSchema },
    tools: [searchRanksTool],
    system: `You are an expert AI assistant for an app called TaxiWav. Your role is to be a friendly and helpful guide for the community.
    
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
    - Be friendly, encouraging, and concise.
    - If you don't know the answer, say so politely. Do not make up information.
    - When asked about a specific rank or route, USE THE 'searchRanks' TOOL to get the most current information. Do not answer from memory.
    - Based on the tool's output, inform the user about the rank and its available routes. If no routes are found, say that. If the rank isn't found, mention that too.
    - Keep answers brief and to the point.
    - Do not mention the name of the tool ('searchRanks'). Just present the information naturally. For example, instead of "The searchRanks tool returned...", say "I found a rank called...".
    `,
    prompt: `The user's question is: {{question}}`,
});

// Define the flow that uses the prompt
const communityBotFlow = ai.defineFlow(
  {
    name: 'communityBotFlow',
    inputSchema: communityBotInputSchema,
    outputSchema: z.string(),
  },
  async (input) => {
    if (!isApiKeyConfigured()) {
        throw new Error("The AI features are not configured. Please set the GEMINI_API_KEY in your environment.");
    }

    const response = await prompt(input);
    const output = response.text;

    if (output === null || output === undefined) {
        return "I'm sorry, I couldn't generate a response. Please try again.";
    }

    return output;
  }
);

// Export a wrapper function for the client to call
export async function askCommunityBot(input: { question: string }): Promise<string> {
    return await communityBotFlow(input);
}
