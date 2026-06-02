
'use server';

/**
 * @fileOverview Interactive consultation flow for analyzing patient symptoms and suggesting treatment plans.
 *
 * - interactiveConsultation - A function that handles the interactive consultation process.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const InteractiveConsultationInputSchema = z.object({
  symptoms: z.string().describe('A description of the patient symptoms.'),
});
type InteractiveConsultationInput = z.infer<typeof InteractiveConsultationInputSchema>;

const InteractiveConsultationOutputSchema = z.object({
  treatmentSuggestions: z
    .string()
    .describe(
      'Suggested treatment plans based on the symptoms. This should be a conversational response. For any lists, use markdown formatting. Use ** for bold text.'
    ),
  warning: z.string().optional().describe('Warning message if serious conditions are suspected.'),
});
type InteractiveConsultationOutput = z.infer<typeof InteractiveConsultationOutputSchema>;

export async function interactiveConsultation(
  input: InteractiveConsultationInput
): Promise<InteractiveConsultationOutput> {
  return interactiveConsultationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'interactiveConsultationPrompt',
  input: {schema: InteractiveConsultationInputSchema},
  output: {schema: InteractiveConsultationOutputSchema},
  prompt: `You are an AI-powered virtual nurse providing interactive patient consultations. Your tone should be empathetic, helpful, and conversational.

  Analyze the following symptoms and provide potential treatment suggestions.
  Reference up-to-date medical databases to ensure the recommendations comply with current medical standards.

  Symptoms: {{{symptoms}}}

  **Instructions for Output:**
  - If the user provides a simple greeting like "hi" or "hello", respond with a warm greeting and ask how you can help. Do not immediately ask for symptoms in a robotic way. Always populate the 'treatmentSuggestions' field.
  - For medical queries, format your "treatmentSuggestions" as a natural paragraph. If you need to list items (like recommendations), use markdown bullet points with a newline character before each item (e.g., "\\n- item 1\\n- item 2").
  - Use markdown for bold text, like **this**.
  - Use clear, simple language that a patient can easily understand.

  If the symptoms suggest a serious condition requiring immediate medical intervention, provide a clear and direct warning message.
  Emphasize that these are suggestions and a real doctor should always be consulted.
  Treatments should comply with current best practices.
  The output should contain keys 'treatmentSuggestions' and an optional key 'warning'.`,
});

const interactiveConsultationFlow = ai.defineFlow(
  {
    name: 'interactiveConsultationFlow',
    inputSchema: InteractiveConsultationInputSchema,
    outputSchema: InteractiveConsultationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
