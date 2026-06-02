"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import {
  Accessibility,
  LayoutDashboard,
  Stethoscope,
  Dna,
  Bot,
  User,
  Settings,
  Camera,
  BookText,
  Heart,
  Pill,
  Brain,
  Apple,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/icons";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/consultation", label: "AI Consultation", icon: Bot },
  { href: "/treatment-plan", label: "Treatment Plan", icon: Stethoscope },
  { href: "/report-simplifier", label: "Report Simplifier", icon: BookText },
  { href: "/genomics", label: "Genomics", icon: Dna },
  { href: "/accessibility-assistant", label: "Accessibility", icon: Accessibility },
  { href: "/vitals", label: "Vital Signs", icon: Heart },
  { href: "/medication", label: "Medication", icon: Pill },
  { href: "/mental-health", label: "Mental Health", icon: Brain },
  { href: "/nutrition", label: "Nutrition", icon: Apple },
  { href: "/ar-interface", label: "AR Interface", icon: Camera },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const activePath = useMemo(() => pathname, [pathname]);

  return (
    <aside className="hidden lg:flex flex-col w-64 border-r bg-card h-screen fixed">
      <div className="p-4 border-b">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Logo />
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            AR-NurSys
          </h1>
        </Link>
      </div>
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {navItems.map((item) => (
          <Button
            key={item.href}
            variant={activePath === item.href ? "secondary" : "ghost"}
            className="w-full justify-start"
            asChild
          >
            <Link href={item.href}>
              <item.icon className="mr-2 h-4 w-4" />
              {item.label}
            </Link>
          </Button>
        ))}
      </nav>
    </aside>
  );
}
