// src/ai/flows/warning-system.ts
'use server';
/**
 * @fileOverview A flow to provide warnings for serious conditions based on AI diagnostics.
 *
 * - provideWarning - A function that checks the diagnostic results and provides a warning if necessary.
 * - WarningSystemInput - The input type for the provideWarning function.
 * - WarningSystemOutput - The return type for the provideWarning function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const WarningSystemInputSchema = z.object({
  diagnosticResult: z.string().describe('The diagnostic result from the AI.'),
  symptoms: z.string().describe('The symptoms reported by the patient.'),
});
export type WarningSystemInput = z.infer<typeof WarningSystemInputSchema>;

const WarningSystemOutputSchema = z.object({
  warningMessage: z.string().describe('A warning message if the condition is serious, otherwise an empty string.'),
  recommendation: z.string().describe('A recommendation to seek immediate medical intervention if the condition is serious, otherwise a general recommendation.'),
});
export type WarningSystemOutput = z.infer<typeof WarningSystemOutputSchema>;

export async function provideWarning(input: WarningSystemInput): Promise<WarningSystemOutput> {
  return warningSystemFlow(input);
}

const prompt = ai.definePrompt({
  name: 'warningSystemPrompt',
  input: {schema: WarningSystemInputSchema},
  output: {schema: WarningSystemOutputSchema},
  prompt: `You are a medical expert. Analyze the diagnostic result and the symptoms reported by the patient to determine if the condition is serious.

Diagnostic Result: {{{diagnosticResult}}}
Symptoms: {{{symptoms}}}

If the condition is serious, provide a warning message and a recommendation to seek immediate medical intervention. If not, provide a general recommendation.
If the diagnostic result indicates a dangerous condition, such as a heart attack, stroke, or severe allergic reaction, the warning message should explicitly state the potential danger and urge the patient to seek immediate medical attention.  The recommendation should be to call emergency services or go to the nearest hospital immediately.
If the diagnostic result is not life-threatening, provide a general recommendation based on common medical knowledge.
If the diagnostic result is inconclusive or requires further investigation, recommend consulting a doctor for further evaluation.

Ensure that the warning message and recommendation are clear, understandable, and adhere to medical best practices and safety protocols.

If the condition is not serious, the warningMessage should be an empty string.
`,
});

const warningSystemFlow = ai.defineFlow(
  {
    name: 'warningSystemFlow',
    inputSchema: WarningSystemInputSchema,
    outputSchema: WarningSystemOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
