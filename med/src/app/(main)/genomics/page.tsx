"use client";

import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  analyzeGenomicData,
  type GenomicDataAnalysisOutput,
} from "@/ai/flows/genomic-data-analysis";

import { Dna, AlertTriangle, FlaskConical, Target, Stethoscope } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  vcfData: z.string().min(1, "VCF file content is required."),
  symptoms: z.string().min(1, "Please describe the patient's symptoms."),
});

export default function GenomicsPage() {
  const [result, setResult] = useState<GenomicDataAnalysisOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      vcfData: "",
      symptoms: "",
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        form.setValue("vcfData", text);
      };
      reader.onerror = () => {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to read the VCF file.",
        });
      };
      reader.readAsText(file);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setResult(null);
    try {
      const res = await analyzeGenomicData(values);
      setResult(res);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to analyze genomic data. Please try again.",
      });
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const renderList = (text: string) => {
    const items = text.split('\n').map(s => s.trim()).filter(item => item.startsWith('-')).map(item => item.substring(1).trim());
    if (items.length === 0) {
      return <p className="text-muted-foreground">{text}</p>
    }
    return (
        <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
            {items.map((item, index) => (
                <li key={index}>{item}</li>
            ))}
        </ul>
    );
};

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Genomic Data Analysis</h1>
        <p className="text-muted-foreground">
          Analyze genomic data from a VCF file to predict drug responses and personalize treatment.
        </p>
      </div>

      <Card>
        <CardHeader>
             <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-md">
                    <Dna className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="font-headline">Genomic Analysis Input</CardTitle>
                  <CardDescription>
                    Upload a VCF file and provide patient symptoms for analysis.
                  </CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="vcfData"
                render={() => (
                  <FormItem>
                    <FormLabel>VCF File *</FormLabel>
                    <FormControl>
                       <Input 
                         type="file" 
                         accept=".vcf" 
                         onChange={handleFileChange}
                         className="pt-2" 
                       />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="symptoms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Symptoms *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe the patient's current symptoms..."
                        rows={4}
                        className="text-base"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading || !form.formState.isValid}>
                {isLoading ? <LoadingSpinner /> : "Analyze Genomic Data"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Genomic Analysis Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {result.warnings && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle className="font-bold">Important Warning</AlertTitle>
                <AlertDescription>{result.warnings}</AlertDescription>
              </Alert>
            )}

            <div className="grid md:grid-cols-1 gap-6">
              <Card>
                  <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
                      <Stethoscope className="h-6 w-6 text-primary" />
                      <CardTitle className="font-semibold text-lg font-headline">Disease Prediction</CardTitle>
                  </CardHeader>
                  <CardContent>
                      <p className="text-2xl font-bold text-primary">{result.diseasePrediction}</p>
                  </CardContent>
              </Card>

              <Card>
                  <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
                      <FlaskConical className="h-6 w-6 text-primary" />
                      <CardTitle className="font-semibold text-lg font-headline">Treatment Recommendations</CardTitle>
                  </CardHeader>
                  <CardContent>
                      {renderList(result.treatmentRecommendations)}
                  </CardContent>
              </Card>

              <Card>
                  <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
                      <Target className="h-6 w-6 text-primary" />
                      <CardTitle className="font-semibold text-lg font-headline">Drug Response Predictions</CardTitle>
                  </CardHeader>
                  <CardContent>
                      {renderList(result.drugResponsePredictions)}
                  </CardContent>
              </Card>
            </div>
             <p className="mt-4 text-xs text-muted-foreground">
                Disclaimer: This analysis is based on AI models and genomic data. It is not a substitute for professional medical advice.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
