
/**
 * @fileOverview A Genkit tool for searching taxi ranks.
 * This file defines the `searchRanksTool` used by AI flows. It does NOT
 * contain the 'use server' directive as it exports a tool object, not an async function.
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

const amenitySchema = z.object({
    hasShelter: z.boolean(),
    hasFoodStalls: z.boolean(),
    hasRestroom: z.boolean(),
    isWellLit: z.boolean(),
}).describe("A list of amenities available at the rank based on community votes.");


// Define the tool that searches for ranks in Firestore
export const searchRanksTool = ai.defineTool(
  {
    name: 'searchRanks',
    description: 'Search for taxi ranks by name or location to answer questions about routes and availability. Can also search for ranks within a specific radius of a given lat/lng coordinate. Also provides information on available amenities at the rank.',
    inputSchema: searchRanksSchema,
    outputSchema: z.array(z.object({
        name: z.string(),
        routes: z.array(z.string()),
        amenities: amenitySchema,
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
    
    // Finally, fetch amenities for each result
    const resultsWithAmenities = await Promise.all(results.map(async (rank) => {
        const rankIdentifier = `${rank.lat.toFixed(4)},${rank.lng.toFixed(4)}`;
        const amenities = {
            hasShelter: false,
            hasFoodStalls: false,
            hasRestroom: false,
            isWellLit: false,
        };

        try {
            const amenityDoc = await getDoc(doc(db, "rankAmenities", rankIdentifier));
            if (amenityDoc.exists()) {
                const data = amenityDoc.data();
                amenities.hasShelter = (data.shelter?.up || 0) > (data.shelter?.down || 0);
                amenities.hasFoodStalls = (data.foodStalls?.up || 0) > (data.foodStalls?.down || 0);
                amenities.hasRestroom = (data.restroom?.up || 0) > (data.restroom?.down || 0);
                amenities.isWellLit = (data.wellLit?.up || 0) > (data.wellLit?.down || 0);
            }
        } catch (e) {
            console.error(`Could not fetch amenities for rank ${rank.name}`, e);
        }

        return {
            ...rank,
            amenities
        };
    }));


    console.log(`Found ${resultsWithAmenities.length} ranks matching query.`);
    return resultsWithAmenities;
  }
);
