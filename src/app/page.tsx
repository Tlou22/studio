
'use client';

import Link from 'next/link';
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Mic, Calculator, Projector, Search, Route, Gamepad2, MessageCircle, Sparkles } from "lucide-react";
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function Home() {

  const features = [
      {
        href: "/voice",
        title: "Voice Signs",
        description: "Play audio messages for taxi communication",
        icon: <Mic className="w-8 h-8 text-primary" />,
        color: 'purple'
      },
      {
        href: "/fare",
        title: "Fare Calculator",
        description: "Calculate fares and change for groups....",
        icon: <Calculator className="w-8 h-8 text-accent-green" />,
        color: 'green'
      },
      {
        href: "/messenger",
        title: "Visual Messenger",
        description: "Show large text messages to drivers",
        icon: <Projector className="w-8 h-8 text-primary" />,
        color: 'purple'
      },
      {
        href: "/rank-finder",
        title: "Ranks & Fares",
        description: "Community taxi rank and fare database",
        icon: <Search className="w-8 h-8 text-accent-green" />,
        color: 'green'
      },
      {
        href: "/route-planner",
        title: "Route Planner",
        description: "Plan a multi-hop taxi journey using community data.",
        icon: <Route className="w-8 h-8 text-primary" />,
        color: 'purple'
      },
      {
        href: "/community-chat",
        title: "Community Chat",
        description: "Chat with other commuters at your local rank.",
        icon: <MessageCircle className="w-8 h-8 text-accent-green" />,
        color: 'green'
      },
       {
        href: "/games",
        title: "Games",
        description: "Play classic games like Tic-Tac-Toe, Dots & Boxes, and more.",
        icon: <Gamepad2 className="w-8 h-8 text-primary" />,
        color: 'purple'
      },
      {
        href: "/community-bot",
        title: "Community AI Bot",
        description: "Ask our AI assistant for help with routes or app features.",
        icon: <Sparkles className="w-8 h-8 text-accent-green" />,
        color: 'green'
      }
    ];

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
    hover: { scale: 1.03, transition: { type: 'spring', stiffness: 300 } },
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-xl mx-auto">
          <motion.div
            className="grid grid-cols-2 gap-4"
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
                  <Card className={cn(
                    "h-full border-2 transition-all duration-300 flex flex-col justify-between",
                    feature.color === 'purple' ? "bg-primary/10 border-primary/30 hover:border-primary/60" : "bg-accent-green/10 border-accent-green/30 hover:border-accent-green/60"
                  )}>
                    <CardHeader>
                        <div className={cn(
                            "w-12 h-12 rounded-full flex items-center justify-center mb-4",
                             feature.color === 'purple' ? "bg-primary/20" : "bg-accent-green/20"
                        )}>
                            {feature.icon}
                        </div>
                        <CardTitle className="text-foreground">{feature.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <CardDescription>{feature.description}</CardDescription>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </main>
      {/* Ad Banner Placeholder */}
      <div className="flex-shrink-0 w-full h-[50px] bg-muted flex items-center justify-center text-muted-foreground text-sm border-t">
          Ad Banner
      </div>
    </div>
  );
}
