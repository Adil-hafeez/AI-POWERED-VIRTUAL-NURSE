// This is a server-side file.
'use server';

/**
 * @fileOverview Translates complex medical reports into simple, patient-friendly language.
 *
 * - simplifyMedicalReport - A function that takes medical report data and returns a simplified explanation.
 * - MedicalReportSimplifierInput - The input type for the simplifyMedicalReport function.
 * - MedicalReportSimplifierOutput - The return type for the simplifyMedicalReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const MedicalReportSimplifierInputSchema = z
  .object({
    reportText: z.string().optional().describe('The text content of the medical report.'),
    reportImage: z
      .string()
      .optional()
      .describe(
        "An image of the medical report as a data URI. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
      ),
    reportType: z.enum(['bloodTest', 'xray', 'prescription']).describe('The type of medical report.'),
    targetLanguage: z
      .string()
      .describe('The target language for the simplified report (e.g., "Hindi", "Tamil", "Bengali").'),
  })
  .refine(data => data.reportText || data.reportImage, {
    message: 'Either reportText or reportImage must be provided.',
    path: ['reportText'],
  });

export type MedicalReportSimplifierInput = z.infer<typeof MedicalReportSimplifierInputSchema>;

const ParameterExplanationSchema = z.object({
  parameter: z.string().describe('The name of the medical parameter (e.g., "Hemoglobin", "Finding").'),
  value: z
    .string()
    .describe('The value or description of the parameter from the report (e.g., "14.5 g/dL", "Fracture detected").'),
  meaning: z.string().describe('A simple explanation of what this parameter means.'),
  status: z
    .enum(['normal', 'high', 'low', 'na', 'abnormal'])
    .describe('The status of the value (normal, high, low, abnormal, or not-applicable).'),
});

const MedicalReportSimplifierOutputSchema = z.object({
  language: z.string().describe('The language the report was generated in.'),
  summary: z.string().describe('A brief, easy-to-understand summary of the report.'),
  parameters: z
    .array(ParameterExplanationSchema)
    .describe('An explanation of each key parameter.'),
  implications: z
    .string()
    .describe(
      'Basic health implications of the results in simple terms, formatted as a markdown bulleted list.'
    ),
  suggestions: z
    .string()
    .describe(
      'Simple, actionable lifestyle suggestions based on the report, formatted as a markdown bulleted list.'
    ),
  warnings: z
    .string()
    .optional()
    .describe(
      'Any critical warnings that require immediate medical attention. This should be in both English and the target language if applicable.'
    ),
});
export type MedicalReportSimplifierOutput = z.infer<typeof MedicalReportSimplifierOutputSchema>;

export async function simplifyMedicalReport(
  input: MedicalReportSimplifierInput
): Promise<MedicalReportSimplifierOutput> {
  return medicalReportSimplifierFlow(input);
}

const prompt = ai.definePrompt({
  name: 'medicalReportSimplifierPrompt',
  input: {schema: MedicalReportSimplifierInputSchema},
  output: {schema: MedicalReportSimplifierOutputSchema},
  prompt: `You are an expert medical AI assistant. Your task is to translate a complex medical report into simple, patient-friendly language.

  **Target Language:** {{{targetLanguage}}}
  **Report Type:** {{{reportType}}}

  {{#if reportText}}
  **Report Content (Text):**
  \`\`\`
  {{{reportText}}}
  \`\`\`
  {{/if}}

  {{#if reportImage}}
  **Report Content (Image):**
  {{media url=reportImage}}
  {{/if}}


  **Instructions:**
  1.  Analyze the provided medical report content.
  2.  **Generate Output in Target Language:** All text fields in your response (summary, parameters, implications, suggestions) MUST be in the requested 'targetLanguage'.
  3.  **For X-ray reports:** Analyze the image to identify key findings like fractures, anomalies, or other issues. The "parameters" should describe these findings. Set the status to 'abnormal' for any detected issues.
  4.  **For Text-based reports:** Extract and analyze the key parameters from the text.
  5.  **Summary:** Provide a short, overall summary of the report's findings in the target language.
  6.  **Parameters:**
      *   Identify the key parameters (from text) or findings (from image).
      *   For each, provide its name, its value/description, a simple explanation of what it means, and its status ('normal', 'high', 'low', 'abnormal', or 'na'). All text must be in the target language.
  7.  **Implications & Suggestions:** Explain the basic health implications and provide simple, actionable lifestyle suggestions in the target language. **Format these as markdown bulleted lists** (e.g., "\\n- Suggestion 1\\n- Suggestion 2").
  8.  **Warnings:** If you identify any critical values or findings, populate the 'warnings' field. The warning should be in BOTH English and the target language for maximum clarity (e.g., "Seek immediate medical attention. / तुरंत डॉक्टरी सहायता लें।").
  9.  **Language:** Keep the language extremely simple, clear, and reassuring. Avoid medical jargon.

  **IMPORTANT:** Always include a disclaimer that this is an AI-generated summary and the patient must consult a doctor. This should be part of the 'suggestions'.

  Provide the final output in the specified JSON format. The 'language' field in the output must match the requested 'targetLanguage'.
  `,
});

const medicalReportSimplifierFlow = ai.defineFlow(
  {
    name: 'medicalReportSimplifierFlow',
    inputSchema: MedicalReportSimplifierInputSchema,
    outputSchema: MedicalReportSimplifierOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
