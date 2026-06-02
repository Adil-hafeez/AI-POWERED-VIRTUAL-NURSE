# Project Technology Stack

This document provides an overview of the key models, frameworks, and algorithms used in the AR-NurSys project.

## 1. Core Frameworks

-   **Next.js (with React):** The project is a full-stack web application built using Next.js, a popular React framework. It utilizes the App Router for server-centric routing, Server Components for performance, and Server Actions for secure communication between the client and server-side AI logic.
-   **Tailwind CSS:** A utility-first CSS framework used for styling the entire user interface. It allows for rapid development of a consistent and modern design system.
-   **ShadCN UI:** A collection of accessible and reusable UI components built on top of Tailwind CSS and Radix UI. This library provides the building blocks for the application's interface, such as cards, buttons, forms, and dialogs.

## 2. Generative AI Framework & Models

-   **Genkit:** This is the primary framework used to orchestrate all generative AI functionalities. Genkit simplifies the process of defining AI flows, managing prompts, and interacting with large language models (LLMs).
-   **Google AI Models (via Genkit):**
    -   **`gemini-2.5-flash`**: This is the default text-generation model used for the core AI features like the *Interactive Consultation*, *Personalized Treatment Plans*, and *Genomic Data Analysis*. It's a fast and capable multi-modal model that processes the user's text input and generates structured JSON output based on predefined schemas.
    -   **`gemini-2.5-flash-preview-tts`**: This is a specialized Text-to-Speech (TTS) model used to convert the AI's text responses into audible speech, providing the voice for the virtual nurse.

## 3. Key Algorithms & Techniques

-   **Speech Recognition (Voice-to-Text):** The *Interactive Consultation* feature uses the browser's built-in **Web Speech API** (`window.SpeechRecognition`). This allows the user to speak their symptoms directly into the microphone, which the browser then transcribes into text.
-   **Schema Definition & Validation:** The project uses **Zod**, a TypeScript-first schema declaration and validation library. It defines the expected input and output structures for the AI models, ensuring data integrity and preventing errors.
-   **Audio Data Conversion:** The raw audio output from the TTS model is in PCM format. The **`wav` NPM package** is used to encode this raw data into the standard `.wav` audio format, which can be easily played in the browser.
-   **Asynchronous Parallel Processing:** To improve user experience, the application was optimized to run the text generation and audio generation processes in parallel. This ensures the user sees the text response as quickly as possible, while the audio is prepared in the background.
-   **Client-Side State Management:** The user interface is built with React and manages its state using standard React Hooks (`useState`, `useEffect`, `useRef`) to handle user input, display messages, and manage loading/error states.
