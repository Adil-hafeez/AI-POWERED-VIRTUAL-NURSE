"use client";

import Link from "next/link";
import { ArrowRight, Bot, Dna, FileText, User, Camera, BookText, Accessibility, Heart, Pill, Brain, Apple, Settings, Users, Shield, LogOut } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from '@/contexts/AuthContext';

const features = [
  {
    title: "Interactive Consultation",
    description: "Chat with an AI nurse to discuss your symptoms.",
    href: "/consultation",
    icon: Bot,
    cta: "Start Consultation",
    category: "AI Services"
  },
  {
    title: "Personalized Treatment Plan",
    description: "Generate a custom treatment plan based on your symptoms.",
    href: "/treatment-plan",
    icon: FileText,
    cta: "Generate Plan",
    category: "AI Services"
  },
  {
    title: "Medical Report Simplifier",
    description: "Translate complex medical reports into simple language.",
    href: "/report-simplifier",
    icon: BookText,
    cta: "Simplify Report",
    category: "AI Services"
  },
  {
    title: "Genomic Data Analysis",
    description: "Analyze VCF files to predict drug responses.",
    href: "/genomics",
    icon: Dna,
    cta: "Analyze Data",
    category: "AI Services"
  },
  {
    title: "Accessibility Assistant",
    description: "Find inclusive hospitals, venues, and services near you.",
    href: "/accessibility-assistant",
    icon: Accessibility,
    cta: "Find Accessible Places",
    category: "Location Services"
  },
  {
    title: "Vital Signs Monitoring",
    description: "Track and monitor your vital health metrics.",
    href: "/vitals",
    icon: Heart,
    cta: "Track Vitals",
    category: "Health Monitoring"
  },
  {
    title: "Medication Management",
    description: "Manage your medications and refill requests.",
    href: "/medication",
    icon: Pill,
    cta: "Manage Medications",
    category: "Health Monitoring"
  },
  {
    title: "Mental Health Support",
    description: "Access mental health resources and assessments.",
    href: "/mental-health",
    icon: Brain,
    cta: "Get Support",
    category: "Health Monitoring"
  },
  {
    title: "Nutrition & Diet Tracking",
    description: "Track your nutrition with AI-powered recommendations.",
    href: "/nutrition",
    icon: Apple,
    cta: "Track Nutrition",
    category: "Health Monitoring"
  },
  {
    title: "AR Interaction",
    description: "Use AR for interactive health assessments.",
    href: "/ar-interface",
    icon: Camera,
    cta: "Start AR Session",
    category: "AI Services"
  },
  {
    title: "Patient Profile",
    description: "Manage your personal health information.",
    href: "/profile",
    icon: User,
    cta: "Edit Profile",
    category: "Account Management"
  },
  {
    title: "Settings & Preferences",
    description: "Manage your account settings and security.",
    href: "/settings",
    icon: Settings,
    cta: "Manage Settings",
    category: "Account Management"
  },
];

const getCategoryColor = (category: string) => {
  switch (category) {
    case "AI Services": return "bg-blue-100 text-blue-800";
    case "Location Services": return "bg-green-100 text-green-800";
    case "Health Monitoring": return "bg-purple-100 text-purple-800";
    case "Account Management": return "bg-orange-100 text-orange-800";
    default: return "bg-gray-100 text-gray-800";
  }
};

export default function DashboardPage() {
  const { user, users, logout } = useAuth();

  const handleLogout = () => {
    logout();
    // Redirect will be handled by the AuthGuard
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold font-headline tracking-tight">Welcome Back, {user?.name || 'Patient'}!</h1>
        <p className="text-muted-foreground">
          Here's an overview of your AI-powered healthcare tools and recent activity.
        </p>
      </div>

      {/* User Overview Card */}
      <Card className="bg-gradient-to-r from-blue-500 to-purple-600 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">Your Health Dashboard</h2>
              <p className="text-blue-100">
                {user?.email} • Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Today'}
              </p>
              <div className="flex items-center gap-2 mt-3">
                <Badge className="bg-white/20 text-white border-white/30">
                  {users.length} Total Users
                </Badge>
                <Badge className="bg-white/20 text-white border-white/30">
                  {features.length} Available Features
                </Badge>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20" asChild>
                <Link href="/profile">
                  <User className="mr-2 h-4 w-4" />
                  Profile
                </Link>
              </Button>
              <Button variant="outline" className="bg-white/10 border-white/20 text-white hover:bg-white/20" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{features.filter(f => f.category === "AI Services").length}</div>
            <div className="text-sm text-muted-foreground">AI Services</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">{features.filter(f => f.category === "Health Monitoring").length}</div>
            <div className="text-sm text-muted-foreground">Health Tools</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{features.filter(f => f.category === "Location Services").length}</div>
            <div className="text-sm text-muted-foreground">Location Services</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">{features.filter(f => f.category === "Account Management").length}</div>
            <div className="text-sm text-muted-foreground">Account Tools</div>
          </CardContent>
        </Card>
      </div>

      {/* All Features Grid */}
      <div className="space-y-2 pt-6 border-t">
         <h2 className="text-2xl font-bold font-headline tracking-tight">All Healthcare Features</h2>
         <p className="text-muted-foreground">
            Access your complete suite of AI-powered healthcare tools.
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title} className="flex flex-col hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-start gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <CardTitle className="font-headline text-lg">{feature.title}</CardTitle>
                  <Badge className={`text-xs mt-1 ${getCategoryColor(feature.category)}`}>
                    {feature.category}
                  </Badge>
                </div>
              </div>
            </CardHeader>
             <CardContent className="flex-1 flex flex-col justify-end">
                <CardDescription className="mb-4">{feature.description}</CardDescription>
                <Button asChild className="w-full">
                    <Link href={feature.href}>
                    {feature.cta} <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* User Management (if multiple users) */}
      {users.length > 1 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Users className="h-6 w-6 text-green-600" />
              <div>
                <CardTitle className="font-headline">System Overview</CardTitle>
                <CardDescription>
                  Current system status and user information.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="p-4 border rounded-lg">
                <div className="text-lg font-semibold text-blue-600">{users.length}</div>
                <div className="text-sm text-muted-foreground">Registered Users</div>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="text-lg font-semibold text-green-600">{features.length}</div>
                <div className="text-sm text-muted-foreground">Available Features</div>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">
                You are logged in as <strong>{user?.name}</strong> ({user?.email})
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
