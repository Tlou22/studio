# TaxiWav App - Full Specifications & Technical Guide

## App Name
TaxiWav

## Core Mission
To be a friendly and powerful communication and utility assistant for taxi commuters, combining practical tools with modern AI-driven features and community-sourced data.

## Core Features

1.  **Voice Signs & Recordings:**
    *   Play pre-recorded, high-quality audio clips for common taxi hand signals and phrases (e.g., "Short Left," "After Robot").
    *   Allow users to record their own voice for any pre-defined sign or for custom phrases they create, ensuring clarity and personalization.
    *   Manage custom recordings and phrases, with options to re-record or delete.
    *   All custom recordings are stored locally on the user's device using IndexedDB.

2.  **Fare Calculator:**
    *   Calculate the total taxi fare for a group of people based on a single fare price.
    *   Calculate the change owed from a specific amount paid by the user.
    *   Include quick-select buttons for common currency denominations (e.g., R10, R20, R50).
    *   Animate the results with sound effects and subtle UI transitions.
    *   Provide buttons to display the total fare or change owed in the "Display Message" feature.

3.  **Display Message:**
    *   Display any custom text message in a large, high-contrast, full-screen view for easy visual communication.
    *   Provide a list of common phrases and emojis for quick selection.
    *   Allow users to save, edit, categorize, and pin their own custom phrases for frequent use.
    *   Include a history of recently displayed messages.
    *   Offer a color inversion mode (white on black / black on white) for different lighting conditions.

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
    *   Provide an estimated total fare if possible.
    *   Includes an optional proximity alert that notifies the user when they are near their destination.

6.  **AI Community Bot:**
    *   A conversational chatbot (using Genkit) that can answer user questions about the app's features.
    *   Uses the `searchRanks` tool to answer questions about taxi ranks and routes (e.g., "Is there a taxi from Sandton to Midrand?").
    *   Is multilingual and designed to be an expert in South African languages.

7.  **Game Center:**
    *   A central hub for simple games to pass the time during a commute.
    *   Includes **Tic-Tac-Toe** (vs. CPU), **Mancala**, and a **Sliding Puzzle**.
    *   Games should have a consistent, clean UI and be playable offline.

8.  **Settings:**
    *   Allow users to toggle between Light and Dark themes.
    *   Allow users to select their local currency from a comprehensive list of African and international currencies.
    *   Provide a link to the Privacy Policy page.

## Technical Architecture & Core Logic

This section provides a technical overview of the application's architecture, key integrations, and component logic.

### Firebase Integration

The application is connected to Firebase for backend services. The core connection logic resides in `src/lib/firebase.ts`.

-   **Initialization**: The app is initialized using credentials stored in environment variables (e.g., `NEXT_PUBLIC_FIREBASE_API_KEY`), which are loaded from the `.env` file. This setup allows for easy configuration without hardcoding sensitive keys.
-   **Firestore Database**: The primary service used is Firestore, a NoSQL document database.
    -   **`communityFares` Collection**: This is the main collection where all user-submitted rank and fare data is stored. Each document represents a single fare from an origin (with `lat`, `lng` coordinates) to a destination (`to`) with a specific `fare`. This collection powers the "Ranks & Fares" feature and is the primary data source for the AI Route Planner.
-   **Firebase Auth**: The project includes `firebase/auth`, but user sign-in is not required for the core features to function. Community data is treated as public.

### AI with Genkit

All Artificial Intelligence features are powered by **Genkit**, Google's generative AI toolkit.

-   **Location**: AI-related code is organized under the `src/ai/` directory.
-   **Flows (`src/ai/flows`)**: These are the main entry points for AI operations. Each flow defines a specific task, its input/output schemas (using Zod), and the prompt for the AI model. For example, `plan-route-flow.ts` defines the logic for planning a multi-hop taxi journey.
-   **Tools (`src/ai/tools`)**: These are functions that AI flows can use to interact with external data or services. The primary tool is `search-ranks-tool.ts`, which allows the AI to query the Firestore `communityFares` collection to find ranks and routes based on names or geographic coordinates. This is crucial for the Route Planner and Community Bot.

### Component Deep Dive: Fare Calculator

The Fare Calculator is a core utility feature. Its logic is encapsulated within `src/components/FareCalculator.tsx`.

-   **State Management (`useState`)**:
    -   `farePerPerson`, `amountPaid`: Store the raw string values from the input fields.
    -   `numPeople`: Manages the number of passengers, with buttons to increment/decrement.
    -   `totalFare`, `change`: Store the calculated numeric results. They are `null` initially and populated upon successful calculation.
    -   `isCalculated`: A boolean flag that controls the UI state, switching between the input form and the results display.
    -   `errors`: An object to track validation errors on specific input fields.

-   **Calculation Logic (`handleCalculate`)**:
    1.  **Validation**: It first parses the `farePerPerson` and `amountPaid` inputs into numbers. It checks if they are valid positive numbers. If not, it sets an error state and displays a toast notification.
    2.  **Total Fare Calculation**: It calculates `totalFare = farePerPerson * numPeople`.
    3.  **Amount Check**: It verifies if the `amountPaid` is sufficient to cover the `totalFare`. If not, it displays a "Insufficient Amount" toast.
    4.  **Change Calculation**: If the amount is sufficient, it calculates `change = amountPaid - totalFare`.
    5.  **UI Update**: It sets the `isCalculated` state to `true`, which triggers the UI to show the results card.
    6.  **User Feedback**: It plays a cash register sound effect (`/public/audio/cash.mp3`) and uses the browser's `navigator.vibrate` API for haptic feedback.

-   **Animations & Effects**:
    -   **Framer Motion**: The results card uses `<AnimatePresence>` and `<motion.div>` to animate its appearance and disappearance smoothly. The numeric results for total fare and change are animated using Framer Motion's `useMotionValue` and `animate` functions for a dynamic counting-up effect.
    -   **`use-sound` Hook**: This hook is used to reliably play the success sound effect on calculation.

-   **Interaction with Other Features**: After a successful calculation, buttons appear allowing the user to send the `totalFare` or `change` owed to the "Display Message" screen via a URL query parameter (`/message?text=...`). This demonstrates inter-component communication through navigation.

## Style Guidelines

- **Typography**:
  - **Body/General**: 'Inter', sans-serif
  - **Code/Monospaced**: 'Source Code Pro', monospace
- **UI Elements**:
  - Use ShadCN UI components as the base.
  - Employ rounded corners, subtle shadows, and smooth transitions (`framer-motion`) to create a modern, professional feel.
  - Toasts are used exclusively for displaying errors or critical alerts, not general notifications.
- **Icons**:
  - Use icons from the `lucide-react` library. Ensure icons exist before using them.

## Color Palette

- **Background Color (Dark Charcoal)**: `#111827` (Used for the main app background, `bg-gray-900`)
- **Primary Color (Purple)**:
  - Header Background: `#581c87` (`bg-purple-800`)
  - Navigation & Action Buttons: `#7e22ce` (`bg-purple-600`)
  - Titles & Highlights: `#a855f7` (`text-purple-400`)
- **Accent Color (Green - Positive Actions)**:
  - Buttons ("Calculate", "Confirm"): `#16a34a` (`bg-green-600`)
  - Text (Change Owed, Success): `#4ade80` (`text-green-400`)
- **Accent Color (Teal - Custom Recordings)**:
  - Card Background: `#0f766e` (`bg-teal-700`)
- **Accent Color (Red - Destructive Actions)**:
  - Buttons ("Delete"): `#b91c1c` (`bg-red-700`)
  - Icons/Text (Delete Warning): `#f87171` (`text-red-400`)
- **Accent Color (Indigo - Phrase Buttons)**:
  - Buttons: `#4f46e5` (`bg-indigo-600`)

### ShadCN Theme (`globals.css`)
The theme should be configured with HSL variables reflecting the above palette.

- **Dark Mode (`.dark`)**:
  - `--background`: `222 47% 11%` (corresponds to `#111827`)
  - `--foreground`: `210 40% 98%`
  - `--card`: `222 47% 13%`
  - `--primary`: `262 92% 65%` (corresponds to `#a855f7`)
  - `--primary-foreground`: `210 40% 98%`
  - ... and other variables configured for a cohesive dark theme.

- **Light Mode (`:root`)**:
  - `--background`: `0 0% 100%`
  - `--foreground`: `0 0% 3.9%`
  - `--primary`: `263 70% 47%` (corresponds to `#581c87`)
  - `--primary-foreground`: `262 92% 95%`
  - ... and other variables configured for a cohesive light theme.
