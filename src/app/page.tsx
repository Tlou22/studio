
'use client';

import Link from 'next/link';
import Header from "@/components/Header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mic, Calculator, MessageSquare, Users, ArrowRight, Search, Gamepad2, Shield } from "lucide-react";
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { useMemo } from 'react';

export default function Home() {
  const { isAdmin } = useAuth();

  const features = useMemo(() => {
    const baseFeatures = [
      {
        href: "/voice",
        title: "Voice Signs",
        description: "Play pre-recorded phrases or use your own custom voice recordings.",
        icon: <Mic className="w-8 h-8 text-primary" />,
      },
      {
        href: "/fare",
        title: "Fare Calculator",
        description: "Calculate total fare and the change owed to the passenger.",
        icon: <Calculator className="w-8 h-8 text-primary" />,
      },
      {
        href: "/message",
        title: "Display Message",
        description: "Show a large, high-contrast message.",
        icon: <MessageSquare className="w-8 h-8 text-primary" />,
      },
      {
        href: "/community",
        title: "Community Fares",
        description: "Browse and submit taxi fares sourced from the community.",
        icon: <Users className="w-8 h-8 text-primary" />,
      },
      {
        href: "/rank-finder",
        title: "Rank Finder",
        description: "Find nearby taxi ranks on an interactive map.",
        icon: <Search className="w-8 h-8 text-primary" />,
      },
       {
        href: "/games",
        title: "Games",
        description: "Play classic games like Tic-Tac-Toe, Mancala, and more.",
        icon: <Gamepad2 className="w-8 h-8 text-primary" />,
      },
    ];

    if (isAdmin) {
      baseFeatures.push({
        href: "/admin",
        title: "Admin Panel",
        description: "Manage application settings and user content.",
        icon: <Shield className="w-8 h-8 text-primary" />,
      });
    }

    return baseFeatures;
  }, [isAdmin]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 },
    hover: { y: -5, transition: { type: 'spring', stiffness: 300 } },
  };

  const iconVariants = {
    hover: {
        scale: 1.15,
        rotate: 8,
        transition: { type: 'spring', stiffness: 400, damping: 10 }
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-2 text-foreground">Welcome to TaxiWav</h2>
          <p className="text-center text-muted-foreground mb-8">Your friendly taxi communication assistant.</p>
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {features.map((feature) => (
              <motion.div
                key={feature.title}
                variants={itemVariants}
                whileHover="hover"
                className="h-full"
              >
                <Link href={feature.href} className="group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background h-full block">
                  <Card className="bg-card h-full border-2 border-border group-hover:border-primary/80 dark:group-hover:border-primary/80 group-hover:bg-card/90 transition-colors duration-300">
                    <CardHeader>
                      <div className="flex items-start gap-4">
                        <motion.div variants={iconVariants}>
                            {feature.icon}
                        </motion.div>
                        <div className="flex-1">
                          <CardTitle className="text-primary">{feature.title}</CardTitle>
                          <CardDescription className="mt-1">{feature.description}</CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-end text-sm font-medium text-muted-foreground group-hover:text-primary items-center">
                          Go to {feature.title} <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
