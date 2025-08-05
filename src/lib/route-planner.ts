
import { getDistance } from './utils';

// Type definitions for our data structures
interface Fare {
    id: string;
    from: string;
    to: string;
    fare: number;
    notes?: string;
    lat?: number;
    lng?: number;
}

interface Graph {
    [key: string]: {
        name: string;
        lat: number;
        lng: number;
        routes: { to: string; fare: number }[];
    }
}

interface PlannerInput {
    allFares: Fare[];
    startLat: number;
    startLng: number;
    end: string;
}

export interface AlgorithmicPlan {
    isPossible: boolean;
    reason: string | null;
    plan: {
        step: number;
        instruction: string;
        from: string;
        to: string;
        fare: number | null;
        lat: number | null;
        lng: number | null;
    }[];
}

/**
 * Finds the nearest rank to a given set of coordinates.
 */
function findNearestRank(graph: Graph, lat: number, lng: number): string | null {
    let nearestRank: string | null = null;
    let minDistance = Infinity;

    for (const rankName in graph) {
        const rank = graph[rankName];
        if (rank.lat && rank.lng) {
            const distance = getDistance(lat, lng, rank.lat, rank.lng);
            if (distance < minDistance) {
                minDistance = distance;
                nearestRank = rankName;
            }
        }
    }
    // Only consider a rank "near" if it's within 5km
    return minDistance <= 5000 ? nearestRank : null;
}


/**
 * Builds a graph representation from a flat list of fares.
 * Ranks are nodes, routes are edges.
 */
function buildGraph(allFares: Fare[]): Graph {
    const graph: Graph = {};

    allFares.forEach(fare => {
        // Guard against incomplete data from Firestore
        if (typeof fare.from !== 'string' || typeof fare.to !== 'string') {
            return; // Skip this fare if 'from' or 'to' is not a string
        }

        const fromName = (fare.notes || fare.from).trim();
        const toName = fare.to.trim();

        if (toName === 'N/A' || !fare.lat || !fare.lng) return;

        // Add 'from' rank if it doesn't exist
        if (!graph[fromName]) {
            graph[fromName] = {
                name: fromName,
                lat: fare.lat,
                lng: fare.lng,
                routes: [],
            };
        }

        // Add route to 'from' rank
        if (!graph[fromName].routes.some(r => r.to === toName)) {
            graph[fromName].routes.push({ to: toName, fare: fare.fare });
        }

        // Ensure 'to' rank exists in the graph as a potential starting point for other journeys
        if (!graph[toName]) {
            // We don't have lat/lng for 'to' ranks, so we find a corresponding 'from' fare
            const toRankFare = allFares.find(f => {
                if (typeof f.from !== 'string') return false;
                return (f.notes || f.from).trim() === toName;
            });
            if (toRankFare && toRankFare.lat && toRankFare.lng) {
                graph[toName] = {
                    name: toName,
                    lat: toRankFare.lat,
                    lng: toRankFare.lng,
                    routes: [],
                };
            }
        }
    });

    return graph;
}

/**
 * The main function to find a route using a Breadth-First Search (BFS) algorithm.
 */
export function findRoute(input: PlannerInput): AlgorithmicPlan {
    const { allFares, startLat, startLng, end } = input;

    if (allFares.length === 0) {
        return { isPossible: false, reason: "There is no community fare data available yet.", plan: [] };
    }

    const graph = buildGraph(allFares);

    const startRankName = findNearestRank(graph, startLat, startLng);
    if (!startRankName) {
        return { isPossible: false, reason: "Could not find any taxi ranks near your starting location.", plan: [] };
    }
    
    if (startRankName === end) {
        return { isPossible: false, reason: "You are already at your destination rank.", plan: [] };
    }

    // BFS implementation
    const queue: { path: string[], visited: Set<string> }[] = [{ path: [startRankName], visited: new Set([startRankName]) }];

    while (queue.length > 0) {
        const { path, visited } = queue.shift()!;
        const currentRankName = path[path.length - 1];

        if (currentRankName === end) {
            // We found the destination, now construct the plan
            const planSteps: AlgorithmicPlan['plan'] = [];
            for (let i = 0; i < path.length - 1; i++) {
                const from = path[i];
                const to = path[i + 1];
                const fromRank = graph[from];
                const route = fromRank?.routes.find(r => r.to === to);
                
                planSteps.push({
                    step: i + 1,
                    from: from,
                    to: to,
                    instruction: `Go to ${from} and take a taxi to ${to}.`,
                    fare: route?.fare || null,
                    lat: fromRank?.lat || null,
                    lng: fromRank?.lng || null,
                });
            }
             // Add the initial step
            const firstRank = graph[startRankName];
            planSteps.unshift({
                step: 0,
                from: "Your Location",
                to: startRankName,
                instruction: `Walk to the nearest rank: ${startRankName}.`,
                fare: null,
                lat: firstRank?.lat || null,
                lng: firstRank?.lng || null
            });
            // Renumber steps
            planSteps.forEach((step, index) => step.step = index + 1);
            
            // Add lat/lng for the final destination
            const finalStep = planSteps[planSteps.length-1];
            const finalRank = graph[finalStep.to];
            if (finalRank) {
                 planSteps.push({
                    step: planSteps.length + 1,
                    from: finalStep.to,
                    to: "Final Destination",
                    instruction: `You have arrived at ${finalStep.to}.`,
                    fare: null,
                    lat: finalRank.lat,
                    lng: finalRank.lng
                });
            }


            return { isPossible: true, reason: null, plan: planSteps };
        }

        const currentRank = graph[currentRankName];
        if (currentRank && currentRank.routes) {
            for (const route of currentRank.routes) {
                if (!visited.has(route.to)) {
                    const newPath = [...path, route.to];
                    const newVisited = new Set(visited);
                    newVisited.add(route.to);
                    queue.push({ path: newPath, visited: newVisited });
                }
            }
        }
    }

    return { isPossible: false, reason: `Could not find a route from '${startRankName}' to '${end}' with the available data.`, plan: [] };
}
