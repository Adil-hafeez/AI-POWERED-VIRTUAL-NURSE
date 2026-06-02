"use client";

import { useState, useRef } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  simplifyMedicalReport,
  type MedicalReportSimplifierOutput,
} from "@/ai/flows/report-simplifier";
import {
  extractTextFromDocument,
} from "@/ai/flows/extract-text";
import {
    textToSpeech,
} from "@/ai/flows/text-to-speech";

import { BookText, AlertTriangle, FileUp, Languages, BadgeCheck, BadgeHelp, BadgeAlert, Info, Download, Volume2, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const languages = [
    { value: "English", label: "English" },
    { value: "Hindi", label: "हिन्दी (Hindi)" },
    { value: "Bengali", label: "বাংলা (Bengali)" },
    { value: "Tamil", label: "தமிழ் (Tamil)" },
    { value: "Telugu", label: "తెలుగు (Telugu)" },
    { value: "Marathi", label: "मराठी (Marathi)" },
];

const formSchema = z.object({
  reportText: z.string().optional(),
  reportImage: z.string().optional(),
  reportType: z.enum(['bloodTest', 'xray', 'prescription'], {
    required_error: "You need to select a report type.",
  }),
  targetLanguage: z.string({
      required_error: "Please select a language.",
  }),
}).refine(data => {
    if (data.reportType === 'xray') {
        return !!data.reportImage;
    }
    return !!data.reportText;
}, {
    message: "Report content is required.",
    path: ["reportText"],
});


const StatusIcon = ({ status }: { status: 'normal' | 'high' | 'low' | 'na' | 'abnormal' }) => {
    switch (status) {
        case 'normal':
            return <BadgeCheck className="h-5 w-5 text-green-500" />;
        case 'high':
        case 'low':
        case 'abnormal':
            return <BadgeAlert className="h-5 w-5 text-red-500" />;
        default:
            return <BadgeHelp className="h-5 w-5 text-muted-foreground" />;
    }
};

const statusVariant = (status: 'normal' | 'high' | 'low' | 'na' | 'abnormal'): "default" | "destructive" | "secondary" => {
    switch (status) {
        case 'normal': return 'default';
        case 'high':
        case 'low':
        case 'abnormal': 
            return 'destructive';
        default: return 'outline' as any;
    }
}

const renderList = (text: string) => {
    const items = text.split('\n').map(s => s.trim()).filter(item => item.startsWith('-')).map(item => item.substring(1).trim());
    if (items.length === 0) {
      return <p>{text}</p>
    }
    return (
        <ul className="list-disc pl-5 space-y-2">
            {items.map((item, index) => (
                <li key={index}>{item}</li>
            ))}
        </ul>
    );
};

export default function ReportSimplifierPage() {
  const [result, setResult] = useState<MedicalReportSimplifierOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const { toast } = useToast();
  const audioRef = useRef<HTMLAudioElement>(null);


  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reportText: "",
      reportImage: "",
      targetLanguage: "English",
    },
  });
  
  const reportType = form.watch("reportType");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsUploading(true);
      form.setValue("reportText", "");
      form.setValue("reportImage", "");
      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUri = event.target?.result as string;
        
        if (reportType === 'xray') {
            form.setValue("reportImage", dataUri);
            form.trigger("reportImage");
            toast({
                title: "X-ray Image Loaded",
                description: "The X-ray image is ready for analysis.",
            });
            setIsUploading(false);
            form.trigger('reportText');
            return;
        }

        try {
          const { extractedText } = await extractTextFromDocument({ document: dataUri });
          form.setValue("reportText", extractedText);
          toast({
            title: "File Processed",
            description: "The text from your file has been extracted.",
          });
        } catch (err) {
          console.error("Error extracting text:", err);
          toast({
            variant: "destructive",
            title: "Text Extraction Failed",
            description: "Could not extract text from the file. Please check the file or try pasting the text manually.",
          });
        } finally {
            setIsUploading(false);
            form.trigger('reportText');
        }
      };
      reader.onerror = () => {
        setIsUploading(false);
        toast({ variant: "destructive", title: "Error", description: "Failed to read the file." });
      };
      reader.readAsDataURL(file);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setResult(null);
    try {
      const res = await simplifyMedicalReport(values);
      setResult(res);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "Could not simplify the report. The AI service may be down. Please try again.",
      });
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const handlePlaySummary = async () => {
      if (!result) return;
      setIsSpeaking(true);
      try {
          const { audio } = await textToSpeech({ text: result.summary });
          if(audioRef.current) {
              audioRef.current.src = audio;
              audioRef.current.play();
              audioRef.current.onended = () => setIsSpeaking(false);
          }
      } catch (err) {
          console.error("Error generating speech:", err);
          toast({
              variant: "destructive",
              title: "Audio Failed",
              description: "Could not generate audio for the summary."
          });
          setIsSpeaking(false);
      }
  }

  const handleDownload = () => {
      if (!result) return;

      const { summary, parameters, implications, suggestions, warnings, language } = result;

      let markdownContent = `# Simplified Medical Report (${language})\n\n`;

      if (warnings) {
          markdownContent += `## IMPORTANT WARNING\n\n${warnings}\n\n`;
      }

      markdownContent += `## Summary\n\n${summary}\n\n`;

      if (parameters.length > 0) {
        markdownContent += `## Key Parameters & Findings\n\n`;
        parameters.forEach(p => {
            markdownContent += `- **${p.parameter}: ${p.value}** (${p.status})\n`;
            markdownContent += `  - *Meaning:* ${p.meaning}\n`;
        });
        markdownContent += `\n`;
      }

      markdownContent += `## Health Implications\n\n${implications}\n\n`;
      markdownContent += `## Lifestyle Suggestions\n\n${suggestions}\n\n`;

      markdownContent +=`---\n*Disclaimer: This is an AI-generated summary and not a substitute for professional medical advice. Please consult with a qualified healthcare professional.*`;

      const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'simplified-medical-report.md');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Medical Report Simplifier</h1>
        <p className="text-muted-foreground">
          Translate complex medical reports into simple, patient-friendly language.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-md">
              <BookText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle className="font-headline">Submit Report for Analysis</CardTitle>
              <CardDescription>
                Select a report type and language, then paste your report text or upload a file.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                    <FormField
                    control={form.control}
                    name="reportType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Report Type *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select the type of medical report" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="bloodTest">Blood Test Results</SelectItem>
                            <SelectItem value="xray">X-ray / Imaging Report</SelectItem>
                            <SelectItem value="prescription">Prescription Summary</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="targetLanguage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Language *</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a language" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {languages.map(lang => (
                                <SelectItem key={lang.value} value={lang.value}>{lang.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              <FormField
                control={form.control}
                name="reportText"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report Content *</FormLabel>
                     <div className="flex items-center justify-end -mb-1">
                        <Button asChild variant="link" className="p-0 h-auto text-sm" disabled={isUploading || !reportType}>
                            <label htmlFor="file-upload" className="flex items-center gap-1 cursor-pointer">
                                {isUploading ? <LoadingSpinner className="h-4 w-4" /> : <FileUp className="h-4 w-4" />} 
                                {isUploading ? "Processing..." : (reportType === 'xray' ? "Upload Image" : "Upload File")}
                            </label>
                        </Button>
                        <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} disabled={isUploading || !reportType} accept={reportType === 'xray' ? 'image/*' : 'application/pdf,image/*,text/plain'} />
                     </div>
                    <FormControl>
                      <>
                        {reportType === 'xray' && form.getValues('reportImage') && (
                            <div className="p-2 border rounded-md">
                               <img src={form.getValues('reportImage')} alt="X-ray preview" className="max-h-48 rounded-md mx-auto" />
                            </div>
                        )}
                        <Textarea
                            placeholder={
                                !reportType 
                                ? "Please select a report type first." 
                                : reportType === 'xray' 
                                ? "Upload an X-ray image above. The AI will analyze the image directly." 
                                : "Paste the full text of your medical report here, or upload a file above."
                            }
                            rows={reportType === 'xray' ? 3 : 10}
                            className="text-base"
                            {...field}
                            disabled={isUploading || reportType === 'xray'}
                        />
                         {reportType === 'xray' && (
                             <Alert className="mt-2 text-sm">
                                <Info className="h-4 w-4" />
                                <AlertTitle>Image Analysis Mode</AlertTitle>
                                <AlertDescription>
                                For X-ray reports, the AI will directly analyze the uploaded image to find results. Text input is disabled.
                                </AlertDescription>
                            </Alert>
                         )}
                      </>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading || isUploading || !form.formState.isValid}>
                {isLoading ? <LoadingSpinner /> : "Simplify Report"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {result && (
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <CardTitle className="font-headline">Simplified Report ({result.language})</CardTitle>
                        <CardDescription>Here is the patient-friendly version of your report.</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                         <Button
                            variant="outline"
                            onClick={handlePlaySummary}
                            disabled={isSpeaking}
                        >
                            {isSpeaking ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Volume2 className="mr-2 h-4 w-4" />
                            )}
                            Listen to Summary
                        </Button>
                        <Button onClick={handleDownload}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                        </Button>
                    </div>
                </div>
            </CardHeader>
          <CardContent className="space-y-6">
            {result.warnings && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle className="font-bold">Important Warning</AlertTitle>
                <AlertDescription>{result.warnings}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-4">
                <Card>
                    <CardHeader><CardTitle className="text-xl font-headline">Summary</CardTitle></CardHeader>
                    <CardContent><p>{result.summary}</p></CardContent>
                </Card>
                 {result.parameters.length > 0 && (
                    <Card>
                        <CardHeader><CardTitle className="text-xl font-headline">Key Parameters & Findings</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                           {result.parameters.map((p, i) => (
                                <div key={i} className="p-3 rounded-md border bg-card">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-semibold">{p.parameter}: <span className="font-bold text-primary">{p.value}</span></p>
                                            <p className="text-sm text-muted-foreground">{p.meaning}</p>
                                        </div>
                                        <div className="flex flex-col items-center gap-1">
                                            <StatusIcon status={p.status} />
                                            <Badge variant={statusVariant(p.status)} className="capitalize">{p.status}</Badge>
                                        </div>
                                    </div>
                                </div>
                           ))}
                        </CardContent>
                    </Card>
                 )}
                <Card>
                    <CardHeader><CardTitle className="text-xl font-headline">Health Implications</CardTitle></CardHeader>
                    <CardContent className="text-muted-foreground">{renderList(result.implications)}</CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle className="text-xl font-headline">Lifestyle Suggestions</CardTitle></CardHeader>
                    <CardContent className="text-muted-foreground">{renderList(result.suggestions)}</CardContent>
                </Card>
            </div>
             <p className="mt-4 text-xs text-muted-foreground">
                Disclaimer: This is an AI-generated summary and not a substitute for professional medical advice. Please consult with a qualified healthcare professional.
            </p>
          </CardContent>
        </Card>
      )}
      <audio ref={audioRef} className="hidden" onEnded={() => setIsSpeaking(false)} />
    </div>
  );
}
