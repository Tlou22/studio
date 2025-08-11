# TaxiWav App - Full Specifications & Technical Guide

## App Name
TaxiWav

## Core Mission
To be a friendly and powerful communication and utility assistant for taxi commuters, combining practical tools with modern AI-driven features and community-sourced data..

## Core Features

1.  **Voice Signs & Recordings:**
    *   Play pre-recorded, high-quality audio clips for common taxi hand signals and phrases.
    *   Allow users to record their own voice for any pre-defined sign or for custom phrases, ensuring clarity and personalization.
    *   Manage custom recordings and phrases, with options to re-record or delete.
    *   All custom recordings are stored locally on the user's device using IndexedDB.

2.  **Fare Calculator:**
    *   Calculate the total taxi fare for a group of people based on a single fare price.
    *   Calculate the change owed from a specific amount paid by the user.
    *   Include quick-select buttons for common currency denominations.
    *   Animate the results with sound effects and subtle UI transitions.

3.  **Display Message:**
    *   Display any custom text message in a large, high-contrast, full-screen view for easy visual communication.
    *   Provide a list of common phrases and emojis for quick selection.
    *   Allow users to save, edit, categorize, and pin their own custom phrases for frequent use.

4.  **Ranks & Fares (Community-Sourced Map):**
    *   Display taxi ranks on an interactive map (Google Maps).
    *   Allow users to submit new ranks and fares, including the rank's location, name, and one or more destinations with associated prices.
    *   Display community-submitted fares in a searchable and sortable list view.
    *   Users can upvote/downvote fares to verify their accuracy.
    *   Use an AI flow (`consolidateRanks`) to determine the canonical name for a rank based on multiple user submissions.

5.  **Route Planner:**
    *   Uses a fast, local algorithm (Breadth-First Search) to plan a multi-hop taxi journey from the user's current location to a selected destination.
    *   It builds a graph of community-submitted ranks and routes to find the most efficient path.
    *   Presents the final plan as a step-by-step guide with clear instructions for each leg of the journey.
    *   Includes an optional proximity alert that notifies the user when they are near their destination.

6.  **AI Community Bot:**
    *   A conversational chatbot (using Genkit) that can answer user questions about the app's features.
    *   Uses the `searchRanks` tool to answer questions about taxi ranks and routes.

7.  **Game Center:**
    *   A central hub for simple games to pass the time during a commute (Tic-Tac-Toe, Dots and Boxes, Sliding Puzzle).

8.  **Settings:**
    *   Toggle between Light and Dark themes.
    *   Select local currency.
    *   Link to Privacy Policy.

## Technical Architecture & Core Logic

This section provides a technical overview of the application's architecture, key integrations, and component logic.

### Firebase Integration

The application is connected to Firebase for backend services. The core connection logic resides in `src/lib/firebase.ts`.

-   **Initialization**: The app is initialized using credentials stored in environment variables (e.g., `NEXT_PUBLIC_FIREBASE_API_KEY`), which are loaded from the `.env` file.
-   **Firestore Database**: The primary service used is Firestore.
    -   **`communityFares` Collection**: This is the main collection where all user-submitted rank and fare data is stored. Each document represents a single fare from an origin (`from`, `lat`, `lng`) to a destination (`to`) with a specific `fare`. This collection powers the "Ranks & Fares" feature and is the primary data source for the Route Planner.

### AI with Genkit

All Artificial Intelligence features are powered by **Genkit**.
-   **Location**: AI-related code is organized under the `src/ai/` directory.
-   **Flows (`src/ai/flows`)**: These are the main entry points for AI operations. Each flow defines a specific task and its input/output schemas (using Zod).
-   **Tools (`src/ai/tools`)**: These are functions that AI flows can use to interact with external data. The primary tool is `search-ranks-tool.ts`, which allows the AI to query the Firestore `communityFares` collection.

## Component Deep Dive

### Route Planner (`MultiHopRoutePlanner.tsx`)
- **Core Functionality**: This component allows a user to select a destination from a list populated by community-submitted data. It uses the user's current geolocation as the starting point.
- **Algorithmic Planning**: On submission, it calls the `findRoute` local function (`/lib/route-planner.ts`). This function receives the user's coordinates and the destination name. It builds a graph of all available community fares and uses a Breadth-First Search (BFS) algorithm to find a path with the fewest hops. The result is a step-by-step plan.
- **Proximity Alert**:
  - Before generating a plan, the user is presented with a switch to **opt-in** to a proximity alert.
  - If enabled, the user can also use a **slider** to choose the alert distance (from 250m to 2km).
  - When the plan is generated, the component starts monitoring the user's location via `navigator.geolocation.watchPosition`.
  - When the user's live location is within the chosen distance of the final destination's coordinates, a toast notification appears, and an alert sound is played. This tracking only occurs while the app is open.

### Ranks & Fares (`RankFinder.tsx`)
This is one of the most complex components, combining a map view, a list view, and a submission form.

-   **Data Fetching & Consolidation**:
    - On load, the component queries the `communityFares` collection from Firestore.
    - It then groups all fare documents by their geographic coordinates (`lat`, `lng`). It calls the `consolidateRanks` AI flow to determine the best "canonical" name for each group (e.g., "Bree St" and "Bree Street Rank" become "Bree Street Taxi Rank"), preventing duplicate pins on the map.
-   **Map View**:
    -   Uses the `@react-google-maps/api` library to render the map.
    -   It displays markers for the user's current location and for each consolidated taxi rank. Clicking a rank marker shows its name and known routes.
-   **List & Submission View**:
    -   **Submission**: The component contains a form for submitting new fares. The user must first pin a location on a map, which records the latitude and longitude. The form allows for submitting multiple destinations and fares from that single origin.
    -   **User Voting**: In the fare list, users can upvote or downvote fares to verify their accuracy.
    -   **User Deletion**: A user can delete a fare they just submitted within a 5-minute window. This is to allow for correcting immediate mistakes.
    -   **AI Validation**: Upon submission, the `validateFareSubmission` AI flow checks for typos and unreasonable fare prices. If suggestions are found, a dialog appears asking the user to confirm before proceeding.

### Voice Signs (`VoiceSigns.tsx`)
- **Core Functionality**: This component displays a grid of common taxi hand signs. Tapping a sign plays its associated audio.
- **Default vs. Custom Audio**:
  - By default, tapping a sign plays a pre-recorded MP3 file from `/public/audio/`.
  - Users can press the microphone icon on any sign to record their own voice.
  - The UI button **pulses red** while recording is active.
  - After recording, the user can preview and save the new audio.
  - Once saved, the custom recording is stored locally on the user's device using `IndexedDB`.
  - The next time the user taps that sign, their custom recording is played instead of the default. The button **pulses green** during playback.
- **Custom Phrases**: Users can also create entirely new phrases (not tied to a predefined sign) with their own recorded audio, which are also stored in `IndexedDB`.

### Fare Calculator (`FareCalculator.tsx`)
- **State Management**: Manages inputs for `farePerPerson`, `amountPaid`, `numPeople`, and the results. An `isCalculated` flag controls the UI state, switching between the input form and the results display.
- **Calculation Logic (`handleCalculate`)**:
    1.  **Validation**: Parses inputs and checks for valid positive numbers, showing a toast notification on error.
    2.  **Calculation**: `totalFare = farePerPerson * numPeople`. It then checks if `amountPaid` is sufficient.
    3.  **UI Update**: If successful, it sets `isCalculated` to `true` to show the results card.
    4.  **User Feedback**: It plays a cash register sound effect (`/public/audio/cash.mp3`) and uses `navigator.vibrate` for haptic feedback.
- **Animations & Effects**: The results card and numbers are animated using `framer-motion` for a smooth, dynamic appearance.

### AI Community Bot (`CommunityAiBot.tsx`)
- **Functionality**: A conversational chatbot that answers user questions about the app's features or taxi routes.
- **Multilingual Support**: The AI is instructed to detect the language of the user's question and respond in the same language. It is an expert in South African languages.
- **Tool Use**: The bot uses the `searchRanks` Genkit tool to provide real-time information about taxi ranks and routes from the community database.

## Style Guidelines
- **Typography**: 'Inter' for general text, 'Source Code Pro' for monospaced elements.
- **UI Elements**: Based on ShadCN UI components, with rounded corners and subtle shadows.
- **Icons**: From the `lucide-react` library.

## Color Palette
- **Background (Dark)**: `#111827` (`bg-gray-900`)
- **Primary (Purple)**:
  - Header: `#581c87` (`bg-purple-800`)
  - Buttons: `#7e22ce` (`bg-purple-600`)
  - Highlights: `#a855f7` (`text-purple-400`)
- **Accent (Green)**: `#16a34a` (`bg-green-600`), `#4ade80` (`text-green-400`)
- **Accent (Red)**: `#b91c1c` (`bg-red-700`), `#f87171` (`text-red-400`)

### ShadCN Theme (`globals.css`)
- **Dark Mode (`.dark`)**:
  - `--background`: `222 47% 11%`
  - `--primary`: `262 92% 65%`
- **Light Mode (`:root`)**:
  - `--background`: `0 0% 100%`
  - `--primary`: `263 70% 47%`
