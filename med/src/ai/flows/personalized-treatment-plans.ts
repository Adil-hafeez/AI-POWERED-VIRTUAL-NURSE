'use server';

/**
 * @fileOverview Personalized treatment plans flow that provides customized treatment plans and medication recommendations based on symptoms.
 *
 * - personalizedTreatmentPlans - A function that generates personalized treatment plans.
 * - PersonalizedTreatmentPlansInput - The input type for the personalizedTreatmentPlans function.
 * - PersonalizedTreatmentPlansOutput - The return type for the personalizedTreatmentPlans function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedTreatmentPlansInputSchema = z.object({
  symptoms: z
    .string()
    .describe('Description of the patient\'s symptoms.'),
});
export type PersonalizedTreatmentPlansInput = z.infer<typeof PersonalizedTreatmentPlansInputSchema>;

const PersonalizedTreatmentPlansOutputSchema = z.object({
  treatmentPlan: z.string().describe('A personalized treatment plan based on the symptoms.'),
  medicationRecommendations: z.string().describe('Medication recommendations based on the treatment plan, with appropriate warnings.'),
  warning: z.string().optional().describe('Warning for serious conditions requiring human medical intervention.'),
});
export type PersonalizedTreatmentPlansOutput = z.infer<typeof PersonalizedTreatmentPlansOutputSchema>;

export async function personalizedTreatmentPlans(
  input: PersonalizedTreatmentPlansInput
): Promise<PersonalizedTreatmentPlansOutput> {
  return personalizedTreatmentPlansFlow(input);
}

const prompt = ai.definePrompt({
  name: 'personalizedTreatmentPlansPrompt',
  input: {schema: PersonalizedTreatmentPlansInputSchema},
  output: {schema: PersonalizedTreatmentPlansOutputSchema},
  prompt: `You are an AI assistant specialized in providing personalized treatment plans and medication recommendations based on patient symptoms.

  Analyze the following information to suggest a potential treatment plan and medication recommendations. Emphasize that these are suggestions, and a real doctor should always be consulted. All treatments should comply with current best practices.

  Symptoms: {{{symptoms}}}

  **Medical Accuracy Rules:**
  - **Antibiotics:** DO NOT recommend antibiotics for general symptoms like 'fever' or 'cough'. Antibiotics are for bacterial infections, not viral ones. If symptoms strongly suggest a bacterial infection (e.g., strep throat specifics), you can suggest consulting a doctor for potential antibiotic treatment, but do not prescribe them directly. Explain that fevers are often caused by viruses, for which antibiotics are ineffective.
  - **Safety First:** Always prioritize patient safety. Include clear disclaimers.

  **Instructions for Output:**
  1.  **Be Concise:** Provide only the most critical information.
  2.  **Use Bullet Points:** Format both the treatment plan and medication recommendations as bulleted lists. Start each point with '- '.
  3.  **Clarity is Key:** Use simple, direct language that a patient can understand.
  4.  **Action-Oriented:** Recommendations should be clear and actionable.

  **Example Output Structure:**
  - treatmentPlan: "- Rest and hydration.\\n- Over-the-counter pain relievers."
  - medicationRecommendations: "- Ibuprofen as needed for pain.\\n- Acetaminophen for fever reduction."


  Based on the provided information, generate a personalized treatment plan and medication recommendations. Include any appropriate warnings for serious conditions that require immediate human medical intervention.

  Always adhere to medical best practices and safety protocols. Maintain patient privacy and data security. Offer clear, understandable medical advice.

  If the AI diagnostics suggests dangerous issues, provide a warning advising the user to seek immediate human medical intervention.
  `,
});

const personalizedTreatmentPlansFlow = ai.defineFlow(
  {
    name: 'personalizedTreatmentPlansFlow',
    inputSchema: PersonalizedTreatmentPlansInputSchema,
    outputSchema: PersonalizedTreatmentPlansOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
