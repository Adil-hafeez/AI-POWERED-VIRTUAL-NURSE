"use client";

import Link from "next/link";
import {
  PanelLeft,
  LayoutDashboard,
  Stethoscope,
  Dna,
  Bot,
  User,
  Settings,
  Camera,
  BookText,
} from "lucide-react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { UserNav } from "@/components/user-nav";
import { Logo } from "@/components/icons";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/consultation", label: "Consultation", icon: Bot },
  { href: "/treatment-plan", label: "Treatment Plan", icon: Stethoscope },
  { href: "/report-simplifier", label: "Report Simplifier", icon: BookText },
  { href: "/genomics", label: "Genomic Analysis", icon: Dna },
  { href: "/ar-interface", label: "AR Interaction", icon: Camera },
  { href: "/profile", label: "Patient Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-card/80 backdrop-blur-sm px-4 sm:px-6">
      <Sheet>
        <SheetTrigger asChild>
          <Button size="icon" variant="outline" className="lg:hidden">
            <PanelLeft className="h-5 w-5" />
            <span className="sr-only">Toggle Menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="sm:max-w-xs p-0">
          <div className="flex flex-col h-full">
            <div className="p-4 border-b">
              <Link href="/dashboard" className="flex items-center gap-3">
                <Logo />
                <h1 className="text-xl font-bold tracking-tight text-foreground">
                  AR-NurSys
                </h1>
              </Link>
            </div>
            <nav className="flex-1 p-4 space-y-2">
              {navItems.map((item) => (
                <SheetClose asChild key={item.href}>
                  <Button
                    variant="ghost"
                    className="w-full justify-start"
                    asChild
                  >
                    <Link href={item.href}>
                      <item.icon className="mr-2 h-4 w-4" />
                      {item.label}
                    </Link>
                  </Button>
                </SheetClose>
              ))}
            </nav>
          </div>
        </SheetContent>
      </Sheet>
      <div className="flex-1" />
      <UserNav />
    </header>
  );
}
