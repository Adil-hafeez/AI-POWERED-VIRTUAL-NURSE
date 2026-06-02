// This is a server-side file.
'use server';

/**
 * @fileOverview Analyzes genomic data to predict individual drug responses and personalize treatment options.
 *
 * - analyzeGenomicData - A function that takes genomic data and returns personalized treatment recommendations.
 * - GenomicDataAnalysisInput - The input type for the analyzeGenomicData function.
 * - GenomicDataAnalysisOutput - The return type for the analyzeGenomicData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenomicDataAnalysisInputSchema = z.object({
  vcfData: z.string().describe('The content of the VCF (Variant Call Format) file.'),
  symptoms: z.string().describe('The symptoms the patient is experiencing.'),
});
export type GenomicDataAnalysisInput = z.infer<typeof GenomicDataAnalysisInputSchema>;

const GenomicDataAnalysisOutputSchema = z.object({
  diseasePrediction: z.string().describe('The predicted disease based on the analysis.'),
  treatmentRecommendations: z
    .string()
    .describe('Personalized treatment recommendations based on genomic data, formatted as a bulleted list.'),
  drugResponsePredictions: z
    .string()
    .describe('Predictions of individual drug responses based on genomic data, formatted as a bulleted list.'),
  warnings: z.string().optional().describe('Any warnings or disclaimers regarding the recommendations.'),
});
export type GenomicDataAnalysisOutput = z.infer<typeof GenomicDataAnalysisOutputSchema>;

export async function analyzeGenomicData(
  input: GenomicDataAnalysisInput
): Promise<GenomicDataAnalysisOutput> {
  return genomicDataAnalysisFlow(input);
}

const genomicDataAnalysisPrompt = ai.definePrompt({
  name: 'genomicDataAnalysisPrompt',
  input: {schema: GenomicDataAnalysisInputSchema},
  output: {schema: GenomicDataAnalysisOutputSchema},
  prompt: `You are an AI medical assistant specializing in genomic data analysis from VCF files. Your goal is to provide highly relevant, concise, and easy-to-read information.

  Analyze the patient's genomic data and symptoms to predict the disease, provide personalized treatment recommendations, and predict drug responses.

  Symptoms: {{{symptoms}}}
  VCF File Content:
  \`\`\`
  {{{vcfData}}}
  \`\`\`

  **Instructions for Output:**
  1.  **Be Concise:** Provide only the most critical information.
  2.  **Clarity is Key:** Use simple, direct language that a patient can understand.
  3.  **Action-Oriented:** Recommendations should be clear and actionable.
  4.  **Format:** For 'treatmentRecommendations' and 'drugResponsePredictions', format the output as a bulleted list. Start each point with '- '.

  **Example Output Structure:**
  - diseasePrediction: "Hypertension"
  - treatmentRecommendations: "- Lifestyle changes: Low-sodium diet, regular exercise.\\n- Medication: Consider ACE inhibitors."
  - drugResponsePredictions: "- Responds well to Lisinopril.\\n- May have reduced response to beta-blockers."

  Adhere to medical best practices and include a warning if immediate medical attention is necessary.
`,
});

const genomicDataAnalysisFlow = ai.defineFlow(
  {
    name: 'genomicDataAnalysisFlow',
    inputSchema: GenomicDataAnalysisInputSchema,
    outputSchema: GenomicDataAnalysisOutputSchema,
  },
  async input => {
    const {output} = await genomicDataAnalysisPrompt(input);
    return output!;
  }
);
