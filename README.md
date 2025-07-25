# TaxiWav App - Full Specifications & Technical Guide

## App Name
TaxiWav

## Core Mission
To be a friendly and powerful communication and utility assistant for taxi commuters, combining practical tools with modern AI-driven features and community-sourced data.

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

5.  **AI Route Planner:**
    *   Use Genkit to plan a multi-hop taxi journey from the user's current location to a selected destination.
    *   Leverage the `searchRanks` AI tool to find nearby ranks and chain together routes from community-submitted data.
    *   Present the final plan as a step-by-step guide with clear instructions for each leg of the journey.
    *   Includes an optional proximity alert that notifies the user when they are near their destination.

6.  **AI Community Bot:**
    *   A conversational chatbot (using Genkit) that can answer user questions about the app's features.
    *   Uses the `searchRanks` tool to answer questions about taxi ranks and routes.

7.  **Game Center:**
    *   A central hub for simple games to pass the time during a commute (Tic-Tac-Toe, Mancala, Sliding Puzzle).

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
    -   **`communityFares` Collection**: This is the main collection where all user-submitted rank and fare data is stored. Each document represents a single fare from an origin (`from`, `lat`, `lng`) to a destination (`to`) with a specific `fare`. This collection powers the "Ranks & Fares" feature and is the primary data source for the AI Route Planner.

### AI with Genkit

All Artificial Intelligence features are powered by **Genkit**.
-   **Location**: AI-related code is organized under the `src/ai/` directory.
-   **Flows (`src/ai/flows`)**: These are the main entry points for AI operations. Each flow defines a specific task and its input/output schemas (using Zod).
-   **Tools (`src/ai/tools`)**: These are functions that AI flows can use to interact with external data. The primary tool is `search-ranks-tool.ts`, which allows the AI to query the Firestore `communityFares` collection.

### Component Deep Dive: Ranks & Fares (`RankFinder.tsx`)

This is one of the most complex components, combining a map view, a list view, and a submission form.

-   **Data Fetching (`fetchData`)**: On load, the component queries the `communityFares` collection from Firestore. It then processes this raw data in two ways:
    1.  **Fare List**: Creates a simple array of all individual fares for the list view.
    2.  **Rank Consolidation**: Groups all fare documents by their geographic coordinates (`lat`, `lng`). It uses the `consolidateRanks` AI flow to determine the best "canonical" name for each group (e.g., "Bree St" and "Bree Street Rank" become "Bree Street Taxi Rank"). This consolidated data is used to display single, clean markers on the map.
-   **Map View**:
    -   Uses the `@react-google-maps/api` library to render the map.
    -   It displays a custom marker for the user's current location and a separate custom marker for each consolidated taxi rank.
    -   Clicking a rank marker opens an `InfoWindow` which shows the rank's name, its known routes, and their fares.
-   **List & Submission View**:
    -   Provides a searchable list of all individual fares, sortable by vote score. Users can upvote or downvote fares.
    -   Contains a form for submitting new fares. The user must first pin a location on a map (using the `GoogleDropOffMapPicker` component), which records the latitude and longitude.
    -   The form allows for submitting multiple destinations and fares from a single origin rank at once.
    -   Upon submission, the `validateFareSubmission` AI flow is called to check for typos and unreasonable fare prices. If the AI suggests changes, a dialog appears asking the user to confirm before proceeding.

### Component Deep Dive: Voice Signs (`VoiceSigns.tsx`)

This component allows users to play audio clips for common taxi hand signals and to record their own custom audio.

-   **Predefined Signs**: The component contains a hardcoded list of common signs. Each sign has an associated text, icon image, and default MP3 audio file located in `/public`.
    -   **List of Signs**: "Short Right", "Short Left", "After Robot", "Circle", "Bridge", "Stop Sign", "Market", "Dankie Driver".
-   **Audio Playback**:
    -   When a user clicks a sign, the component first checks if a custom recording exists for that sign's ID in `IndexedDB`.
    -   If a custom recording exists, it's played back from the `Blob` stored in the browser.
    -   If no custom recording exists, the default audio file from `/public/audio/` is played.
-   **Custom Recordings with IndexedDB**:
    -   To avoid server costs and keep user data private, all custom audio is stored locally on the user's device using `IndexedDB`. The logic for this is in `src/lib/idb.ts`.
    -   When a user clicks the microphone icon on a sign, the component uses the browser's `MediaRecorder` API to capture audio.
    -   Once the recording is stopped, the audio data (as a `Blob`) is saved to `IndexedDB` using the sign's ID as the key (e.g., 'short-right').
    -   The component also allows users to create entirely new phrases with their own recorded audio, which are also stored in `IndexedDB`.

### Component Deep Dive: Fare Calculator (`FareCalculator.tsx`)

-   **State Management (`useState`)**: Manages inputs for `farePerPerson`, `amountPaid`, `numPeople`, and the `totalFare` and `change` results. An `isCalculated` flag controls the UI state, switching between the input form and the results display.
-   **Calculation Logic (`handleCalculate`)**:
    1.  **Validation**: Parses inputs and checks for valid positive numbers, showing a toast notification on error.
    2.  **Calculation**: `totalFare = farePerPerson * numPeople`. It then checks if `amountPaid` is sufficient.
    3.  **UI Update**: If successful, it sets `isCalculated` to `true` to show the results card.
    4.  **User Feedback**: It plays a cash register sound effect (`/public/audio/cash.mp3`) and uses `navigator.vibrate` for haptic feedback.
-   **Animations & Effects**: The results card and numbers are animated using `framer-motion` for a smooth, dynamic appearance.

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
