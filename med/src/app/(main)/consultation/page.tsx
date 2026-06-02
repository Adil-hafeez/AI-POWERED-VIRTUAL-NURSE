
"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, AlertTriangle, Send, User, Sparkles, Mic, MicOff, Volume2 } from "lucide-react";
import {
  interactiveConsultation,
} from "@/ai/flows/interactive-consultation";
import {
  textToSpeech
} from "@/ai/flows/text-to-speech";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";

type Message = {
  id: number;
  role: "user" | "bot";
  content: React.ReactNode;
  audioUrl?: string;
};

const examplePrompts = [
    "I have a persistent cough and a slight fever.",
    "What are the symptoms of dehydration?",
    "I've had a headache for two days straight.",
    "My child has a rash on their arm.",
]

export default function ConsultationPage() {
  const [symptoms, setSymptoms] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
        id: 0,
        role: "bot",
        content: "Hello! I'm your AI-powered virtual nurse. How are you feeling today? Please describe your symptoms, and I'll do my best to provide some helpful suggestions."
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeechRecognitionSupported, setIsSpeechRecognitionSupported] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null); // Using `any` for SpeechRecognition
  const audioRef = useRef<HTMLAudioElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSpeechRecognitionSupported(true);
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        setSymptoms(symptoms + finalTranscript + interimTranscript);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        toast({
          variant: "destructive",
          title: "Voice Input Error",
          description: `An error occurred: ${event.error}. Please try again.`,
        });
        setIsRecording(false);
      };
      
      recognitionRef.current.onend = () => {
        setIsRecording(false);
      }

    } else {
      setIsSpeechRecognitionSupported(false);
    }
  }, [symptoms, toast]);
  

  useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
          viewport.scrollTo({
              top: viewport.scrollHeight,
              behavior: "smooth"
          });
        }
    }
  }, [messages]);

  const renderMarkdown = (text: string) => {
    const html = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/(\n|^)- (.*)/g, '$1<li>$2</li>')
      .replace(/<\/li>(\n<li>)/g, '</li>$1');
    
    // Convert list items to ul tags
    const withLists = html.replace(/<li>.*?<\/li>/g, (match) => `<ul>${match}</ul>`);
    
    return <div dangerouslySetInnerHTML={{ __html: withLists.replace(/\n/g, '<br />') }} />;
  };

  const playAudio = (audioUrl: string) => {
    if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play().catch(e => console.error("Audio playback failed", e));
    }
  };

  const handleSubmit = async (symptomQuery: string) => {
    if (!symptomQuery.trim()) return;
    if (isRecording) {
      recognitionRef.current?.stop();
    }

    setIsLoading(true);
    setError(null);
    setSymptoms("");
    
    const userMessageId = Date.now();
    setMessages(prev => [...prev, { id: userMessageId, role: "user", content: symptomQuery }]);

    try {
      const consultation = await interactiveConsultation({ symptoms: symptomQuery });
      
      const botMessageContent = (
        <div className="space-y-4">
            {consultation.warning && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle className="font-bold">Important Warning</AlertTitle>
                <AlertDescription>{consultation.warning}</AlertDescription>
              </Alert>
            )}
            <div className="prose prose-sm max-w-none prose-p:my-0 prose-ul:my-0 prose-strong:text-current">{renderMarkdown(consultation.treatmentSuggestions)}</div>
             <p className="mt-4 text-xs text-muted-foreground">
                Disclaimer: These are AI-powered suggestions. Always consult with a qualified healthcare professional for medical advice.
            </p>
        </div>
      );
      
      const newBotMessageId = Date.now() + 1;
      const newBotMessage: Message = {
        id: newBotMessageId,
        role: "bot",
        content: botMessageContent,
      };
      
      setMessages(prev => [...prev, newBotMessage]);

      // Generate and play audio in the background (non-blocking)
      try {
        const textForSpeech = `${consultation.warning ? consultation.warning + ' ' : ''}${consultation.treatmentSuggestions}`.replace(/\*\*/g, '');
        
        // Generate audio in background without blocking UI
        setTimeout(async () => {
          try {
            const speech = await Promise.race([
              textToSpeech({ text: textForSpeech }),
              new Promise<never>((_, reject) => 
                setTimeout(() => reject(new Error('Audio generation timeout')), 30000)
              )
            ]);
            
            setMessages(prev => prev.map(msg => 
              msg.id === newBotMessageId ? { ...msg, audioUrl: (speech as any).audio } : msg
            ));
            
            playAudio((speech as any).audio);
          } catch (speechErr) {
            console.error("Failed to generate or play audio:", speechErr);
            // Don't show toast for timeout to avoid annoying user
            if ((speechErr as Error).message !== 'Audio generation timeout') {
              toast({
                variant: "destructive",
                title: "Audio Generation Failed",
                description: "Could not generate voice output. The service may be temporarily unavailable.",
              });
            }
          }
        }, 100); // Small delay to ensure UI is responsive
        
      } catch (speechErr) {
        console.error("Failed to initiate audio generation:", speechErr);
      }

    } catch (err) {
      const errorMessage = "An error occurred during the consultation. The AI service may be temporarily unavailable. Please try again later.";
      setError(errorMessage);
      setMessages(prev => [...prev, { id: Date.now() + 1, role: "bot", content: errorMessage }]);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit(symptoms);
  };
  
  const handlePromptClick = (prompt: string) => {
    setSymptoms(prompt);
    handleSubmit(prompt);
  }

  const handleMicClick = () => {
    if (!isSpeechRecognitionSupported) {
      toast({
        variant: "destructive",
        title: "Browser Not Supported",
        description: "Your browser does not support voice input.",
      });
      return;
    }

    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      recognitionRef.current?.start();
      setIsRecording(true);
    }
  };


  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-background">
       <div className="p-4 sm:p-6 pb-2">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Interactive Consultation</h1>
        <p className="text-muted-foreground">
          Chat with your AI-powered virtual nurse.
        </p>
      </div>

      <div className="flex-1 flex flex-col gap-4 overflow-hidden p-4 sm:p-6 pt-0">
        <ScrollArea className="flex-1 pr-4 -mx-4 sm:-mx-6 px-4 sm:px-6" ref={scrollAreaRef}>
            <div className="space-y-6 max-w-3xl mx-auto py-4">
                {messages.map((msg, index) => (
                    <div key={msg.id} className={cn("flex items-start gap-3", msg.role === "user" ? "justify-end" : "justify-start")}>
                        {msg.role === "bot" && (
                            <Avatar className="h-9 w-9 border">
                                <div className="flex items-center justify-center h-full w-full bg-primary/10">
                                     <Bot className="h-5 w-5 text-primary" />
                                </div>
                            </Avatar>
                        )}
                        <div className={cn("rounded-lg px-4 py-3 max-w-xl", msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border")}>
                           <div className="text-sm prose prose-sm max-w-none prose-p:my-0 prose-ul:my-0 prose-strong:text-current flex items-start gap-2">
                                <div className="flex-1">{msg.content}</div>
                                {msg.role === 'bot' && msg.audioUrl && (
                                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => playAudio(msg.audioUrl!)}>
                                        <Volume2 className="h-4 w-4" />
                                    </Button>
                                )}
                           </div>
                        </div>
                        {msg.role === "user" && (
                            <Avatar className="h-9 w-9 border">
                               <div className="flex items-center justify-center h-full w-full bg-muted">
                                    <User className="h-5 w-5 text-muted-foreground" />
                                </div>
                            </Avatar>
                        )}
                    </div>
                ))}
                 {isLoading && (
                    <div className="flex items-start gap-3">
                        <Avatar className="h-9 w-9 border">
                           <div className="flex items-center justify-center h-full w-full bg-primary/10">
                                 <Bot className="h-5 w-5 text-primary" />
                            </div>
                        </Avatar>
                        <div className="rounded-lg px-4 py-3 bg-card border flex items-center">
                           <LoadingSpinner />
                        </div>
                    </div>
                )}
            </div>
        </ScrollArea>
        <div className="max-w-3xl mx-auto w-full space-y-4">
             {messages.length < 2 && (
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {examplePrompts.map((prompt, i) => (
                    <Button 
                        key={i} 
                        variant="outline" 
                        className="text-left h-auto py-2"
                        onClick={() => handlePromptClick(prompt)}
                        disabled={isLoading}
                    >
                        <Sparkles className="mr-2 text-primary/70 h-4 w-4" />
                        {prompt}
                    </Button>
                ))}
            </div>
            )}
            <div className="p-4 border rounded-lg bg-card">
                 <form onSubmit={handleFormSubmit} className="flex items-start gap-2">
                    <Textarea
                        placeholder={isRecording ? "Listening..." : "e.g., I have a persistent cough..."}
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                        rows={1}
                        className="text-base flex-1 resize-none border-0 shadow-none focus-visible:ring-0"
                        disabled={isLoading}
                         onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleFormSubmit(e);
                            }
                        }}
                    />
                    {isSpeechRecognitionSupported && (
                      <Button type="button" size="icon" variant={isRecording ? "destructive" : "outline"} onClick={handleMicClick} disabled={isLoading}>
                          {isRecording ? <MicOff /> : <Mic />}
                          <span className="sr-only">{isRecording ? "Stop recording" : "Start recording"}</span>
                      </Button>
                    )}
                    <Button type="submit" size="icon" disabled={isLoading || !symptoms.trim()}>
                        {isLoading ? <LoadingSpinner /> : <Send />}
                         <span className="sr-only">Send</span>
                    </Button>
                </form>
            </div>
            {error && (
                <p className="text-xs text-destructive text-center">{error}</p>
            )}
        </div>
      </div>
      <audio ref={audioRef} className="hidden" />
    </div>
  );
}
