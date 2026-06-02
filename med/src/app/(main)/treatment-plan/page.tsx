"use client";

import { useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  personalizedTreatmentPlans,
  type PersonalizedTreatmentPlansOutput,
} from "@/ai/flows/personalized-treatment-plans";

import { Stethoscope, AlertTriangle, FileText, Pill } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  symptoms: z.string().min(1, "Please describe your symptoms."),
});

export default function TreatmentPlanPage() {
  const [result, setResult] = useState<PersonalizedTreatmentPlansOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      symptoms: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setResult(null);
    try {
      const res = await personalizedTreatmentPlans(values);
      setResult(res);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate treatment plan. Please try again.",
      });
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const renderList = (text: string) => {
    const items = text.split('\n- ').filter(item => item.trim() !== '');
    if (items.length <= 1 && !text.includes('\n- ')) {
      return <p className="text-muted-foreground">{text}</p>
    }
    return (
        <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
            {items.map((item, index) => (
                <li key={index}>{item.startsWith('- ') ? item.substring(2) : item}</li>
            ))}
        </ul>
    );
};


  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Personalized Treatment Plan</h1>
        <p className="text-muted-foreground">
          Generate a custom treatment plan based on your symptoms.
        </p>
      </div>

      <Card>
        <CardHeader>
            <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-md">
                    <Stethoscope className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="font-headline">Patient Information</CardTitle>
                  <CardDescription>
                    Describe your symptoms for a more accurate plan.
                  </CardDescription>
                </div>
            </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="symptoms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Symptoms *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe your symptoms in detail..."
                        rows={4}
                        className="text-base"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading}>
                {isLoading ? <LoadingSpinner /> : "Generate Plan"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      
      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">Generated Treatment Plan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {result.warning && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle className="font-bold">Important Warning</AlertTitle>
                <AlertDescription>{result.warning}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
               <Card>
                  <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
                      <FileText className="h-6 w-6 text-primary" />
                      <CardTitle className="font-semibold text-lg font-headline">Treatment Plan</CardTitle>
                  </CardHeader>
                  <CardContent>
                      {renderList(result.treatmentPlan)}
                  </CardContent>
              </Card>

              <Card>
                  <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
                      <Pill className="h-6 w-6 text-primary" />
                      <CardTitle className="font-semibold text-lg font-headline">Medication Recommendations</CardTitle>
                  </CardHeader>
                  <CardContent>
                      {renderList(result.medicationRecommendations)}
                  </CardContent>
              </Card>
            </div>
             <p className="mt-4 text-xs text-muted-foreground">
                Disclaimer: These are AI-powered suggestions. Always consult with a qualified healthcare professional for medical advice.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
