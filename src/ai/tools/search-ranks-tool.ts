
/**
 * @fileOverview A Genkit tool for searching taxi ranks.
 * This file is now structured to export an async function that returns the tool,
 * complying with Next.js server action module requirements.
 */

import { ai } from '@/ai/genkit';
import { db } from '@/lib/firebase';
import { getDistance } from '@/lib/utils';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { z } from 'zod';

// Define the schema for the rank search tool
const searchRanksSchema = z.object({
  query: z.string().optional().describe('The name or location of the taxi rank to search for. For example: "Sandton" or "Bree Street"'),
  lat: z.number().optional().describe("The user's current latitude for location-based searches."),
  lng: z.number().optional().describe("The user's current longitude for location-based searches."),
  radiusInKm: z.number().optional().describe("The search radius in kilometers for location-based searches."),
});

// This is now an async function that creates and returns the tool.
export async function getSearchRanksTool() {
  return ai.defineTool(
    {
      name: 'searchRanks',
      description: 'Search for taxi ranks by name or location to answer questions about routes and availability. Can also search for ranks within a specific radius of a given lat/lng coordinate.',
      inputSchema: searchRanksSchema,
      outputSchema: z.array(z.object({
          name: z.string(),
          routes: z.array(z.string()),
          distanceKm: z.number().optional().describe("The distance in kilometers from the user's location, if provided."),
      })),
    },
    async (input) => {
      if (!db) {
          console.error("Firestore is not available.");
          return [];
      }
      console.log(`AI searching for ranks with input: ${JSON.stringify(input)}`);
      
      const ranksSnapshot = await getDocs(collection(db, "communityFares"));
      const rankMap = new Map<string, {name: string, routes: Set<string>, lat: number, lng: number}>();

      // First, consolidate all ranks from the database
      ranksSnapshot.forEach(doc => {
          const data = doc.data();
          if (!data.lat || !data.lng) return;

          // Use notes as the primary rank name, fallback to from
          const rankName = data.notes || data.from;
          if (!rankName) return;

          const rankIdentifier = `${data.lat.toFixed(4)},${data.lng.toFixed(4)}`;
          if (!rankMap.has(rankIdentifier)) {
              rankMap.set(rankIdentifier, { name: rankName, routes: new Set(), lat: data.lat, lng: data.lng });
          }
          if (data.to && data.to !== 'N/A' && data.fare > 0) {
              rankMap.get(rankIdentifier)!.routes.add(data.to);
          }
      });

      let rankList = Array.from(rankMap.values());
      let results: { name: string, routes: string[], distanceKm?: number, lat: number, lng: number }[] = [];

      // Then, filter based on the input
      if (input.lat && input.lng) {
          // Location-based search
          const radiusMeters = (input.radiusInKm || 5) * 1000;
          results = rankList
              .map(rank => {
                  const distance = getDistance(input.lat!, input.lng!, rank.lat, rank.lng);
                  return { ...rank, distance };
              })
              .filter(rank => rank.distance <= radiusMeters)
              .map(r => ({
                  name: r.name,
                  routes: Array.from(r.routes),
                  distanceKm: r.distance / 1000,
                  lat: r.lat,
                  lng: r.lng,
              }))
              .sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0)); // Sort by distance
              
      } else if (input.query) {
          // Name-based search
          const searchTerm = input.query.toLowerCase();
          results = rankList
              .filter(r => r.name.toLowerCase().includes(searchTerm))
              .map(r => ({ name: r.name, routes: Array.from(r.routes), lat: r.lat, lng: r.lng }));
      } else {
          // No input provided, this shouldn't happen with a good prompt, but handle it.
          return [];
      }
      
      console.log(`Found ${results.length} ranks matching query.`);
      // Map to final output schema, removing lat/lng
      return results.map(({ name, routes, distanceKm }) => ({ name, routes, distanceKm }));
    }
  );
}
