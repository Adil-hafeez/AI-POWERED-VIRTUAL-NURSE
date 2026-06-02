
"use client";

import { useState, useEffect } from "react";
import { User, Save, Mail, Calendar } from "lucide-react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from '@/contexts/AuthContext';

const profileFormSchema = z.object({
  fullName: z.string().min(1, "Full name is required."),
  age: z.coerce.number().min(0, "Age must be a positive number.").optional(),
  bloodType: z.string().optional(),
  allergies: z.string().optional(),
  chronicConditions: z.string().optional(),
  email: z.string().email("Invalid email address"),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [medicalData, setMedicalData] = useState({
    age: '',
    bloodType: '',
    allergies: '',
    chronicConditions: ''
  });

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      fullName: user?.name || '',
      email: user?.email || '',
      age: 0,
      bloodType: '',
      allergies: '',
      chronicConditions: '',
    },
    mode: "onChange",
  });

  // Update form when user data changes
  useEffect(() => {
    if (user) {
      form.reset({
        fullName: user.name,
        email: user.email,
        age: 0,
        bloodType: '',
        allergies: '',
        chronicConditions: '',
      });
    }
  }, [user, form]);

  // Load medical data from localStorage
  useEffect(() => {
    const storedMedicalData = localStorage.getItem(`medicalData_${user?.id}`);
    if (storedMedicalData) {
      const data = JSON.parse(storedMedicalData);
      setMedicalData(data);
      form.reset({
        ...form.getValues(),
        ...data
      });
    }
  }, [user, form]);

  function onSubmit(data: ProfileFormValues) {
    // Update user profile (name and email)
    if (user && (data.fullName !== user.name || data.email !== user.email)) {
      updateUser({
        name: data.fullName,
        email: data.email
      });
    }

    // Save medical data
    const medicalInfo = {
      age: data.age?.toString() || '',
      bloodType: data.bloodType || '',
      allergies: data.allergies || '',
      chronicConditions: data.chronicConditions || ''
    };

    setMedicalData(medicalInfo);
    localStorage.setItem(`medicalData_${user?.id}`, JSON.stringify(medicalInfo));

    toast({
      title: "Profile Updated",
      description: "Your information has been successfully saved.",
    });
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Patient Profile</h1>
        <p className="text-muted-foreground">
          View and manage your personal and medical information.
        </p>
      </div>

      {/* Account Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-md">
                <Mail className="h-6 w-6 text-blue-500" />
            </div>
            <div>
              <CardTitle className="font-headline">Account Information</CardTitle>
              <CardDescription>
                Manage your account details and login information.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-700">Account Created</Label>
                <p className="text-sm text-gray-500">{new Date(user.createdAt).toLocaleDateString()}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700">Last Login</Label>
                <p className="text-sm text-gray-500">
                  {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'First login'}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medical Information */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-md">
                <User className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle className="font-headline">Medical Information</CardTitle>
              <CardDescription>
                Keep your details up-to-date for accurate care.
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
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="john@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="age"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="42" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="bloodType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Blood Type</FormLabel>
                      <FormControl>
                        <Input placeholder="O+" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="allergies"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Allergies</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="List any known allergies (e.g., peanuts, penicillin, latex)"
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="chronicConditions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Chronic Conditions</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="List any chronic conditions (e.g., hypertension, diabetes, asthma)"
                          className="min-h-[100px]"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" className="flex items-center gap-2">
                  <Save className="h-4 w-4" />
                  Save Profile
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
