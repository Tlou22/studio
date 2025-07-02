"use client";

import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Mic, StopCircle, Play, Trash2, Save, X, AlertTriangle,
  ArrowBigRightDash, ArrowBigLeftDash, TrafficCone, CircleDot, Landmark, OctagonAlert, ShoppingCart, Bus, Handshake
} from "lucide-react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import * as idb from '@/lib/idb';

const phrases = [
  { id: "short-right", text: "Short Right", icon: ArrowBigRightDash },
  { id: "short-left", text: "Short Left", icon: ArrowBigLeftDash },
  { id: "after-robot", text: "After Robot", icon: TrafficCone },
  { id: "circle", text: "Circle", icon: CircleDot },
  { id: "bridge", text: "Bridge", icon: Landmark },
  { id: "stop-sign", text: "Stop Sign", icon: OctagonAlert },
  { id: "market", text: "Market", icon: ShoppingCart },
  { id: "bus-stop", text: "Bus Stop", icon: Bus },
  { id: "dankie-drive", text: "Dankie Drive", icon: Handshake },
];

const VoiceSigns = () => {
  const { toast } = useToast();
  const [customRecordings, setCustomRecordings] = useState<Record<string, Blob>>({});
  const [isRecordingId, setIsRecordingId] = useState<string | null>(null);
  const [pendingReview, setPendingReview] = useState<{ id: string; url: string; blob: Blob } | null>(null);
  const [hasMicPermission, setHasMicPermission] = useState<boolean | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const loadRecordings = async () => {
      try {
        const recordings = await idb.getAllRecordings();
        setCustomRecordings(recordings);
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not load custom recordings.' });
      }
    };
    loadRecordings();

    navigator.permissions.query({ name: 'microphone' as PermissionName }).then((permissionStatus) => {
        setHasMicPermission(permissionStatus.state === 'granted');
        permissionStatus.onchange = () => {
            setHasMicPermission(permissionStatus.state === 'granted');
        };
    });
  }, [toast]);

  const speak = (text: string) => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-ZA"; // South African English
      window.speechSynthesis.speak(utterance);
    }
  };

  const playSound = (id: string, text: string) => {
    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
    }
    if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
    }

    const customAudio = customRecordings[id];
    if (customAudio) {
      const url = URL.createObjectURL(customAudio);
      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play().catch(e => console.error("Error playing audio:", e));
        audioRef.current.onend = () => URL.revokeObjectURL(url);
      }
    } else {
      speak(text);
    }
  };
  
  const startRecording = async (id: string) => {
    setPendingReview(null);
    if (isRecordingId) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasMicPermission(true);

      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setPendingReview({ id, url: audioUrl, blob: audioBlob });
        setIsRecordingId(null);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecordingId(id);
    } catch (error) {
      console.error("Mic permission error:", error);
      setHasMicPermission(false);
      toast({
        variant: "destructive",
        title: "Microphone Access Denied",
        description: "Please enable microphone permissions in your browser settings.",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecordingId) {
      mediaRecorderRef.current.stop();
    }
  };

  const saveRecording = async () => {
    if (!pendingReview) return;
    try {
      await idb.saveRecording(pendingReview.id, pendingReview.blob);
      setCustomRecordings(prev => ({ ...prev, [pendingReview.id]: pendingReview.blob }));
      toast({ title: 'Success', description: 'Your custom recording has been saved.' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not save recording.' });
    } finally {
      URL.revokeObjectURL(pendingReview.url);
      setPendingReview(null);
    }
  };

  const discardRecording = () => {
    if (!pendingReview) return;
    URL.revokeObjectURL(pendingReview.url);
    setPendingReview(null);
  };

  const deleteRecording = async (id: string) => {
    try {
        await idb.deleteRecording(id);
        setCustomRecordings(prev => {
            const newState = { ...prev };
            delete newState[id];
            return newState;
        });
        toast({ title: 'Recording Deleted', description: 'The custom recording has been removed.' });
    } catch(error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not delete the recording.' });
    }
  };

  const deleteAllRecordings = async () => {
    try {
        await idb.clearAllRecordings();
        setCustomRecordings({});
        toast({ title: 'All Recordings Deleted', description: 'All custom voice recordings have been removed.' });
    } catch(error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not delete all recordings.' });
    }
  }

  return (
    <div className="space-y-8">
      <audio ref={audioRef} className="hidden" />

      {hasMicPermission === false && (
         <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Microphone Access Required</AlertTitle>
            <AlertDescription>
                This app needs microphone access to record custom voice signs. Please enable it in your browser settings.
            </AlertDescription>
        </Alert>
      )}

      <div className="flex justify-between items-center">
        <h3 className="text-xl font-semibold text-purple-400">Voice Signs</h3>
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="destructive" className="bg-red-700 hover:bg-red-800" disabled={Object.keys(customRecordings).length === 0}>
                    <Trash2 className="mr-2 h-4 w-4"/> Delete All
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete all your custom voice recordings.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction className="bg-red-700 hover:bg-red-800" onClick={deleteAllRecordings}>Continue</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {phrases.map((phrase) => {
          const isCurrentlyRecording = isRecordingId === phrase.id;
          const isPending = pendingReview?.id === phrase.id;
          const hasCustom = !!customRecordings[phrase.id];
          const Icon = phrase.icon;

          return (
            <Card
              key={phrase.id}
              className={cn(
                "relative transition-all duration-300 group",
                hasCustom && !isPending && "bg-teal-700/30 border-teal-500/50",
                isCurrentlyRecording && "animate-pulse border-red-500 ring-2 ring-red-500 ring-offset-2 ring-offset-background",
                isPending && "border-purple-500"
              )}
            >
              <CardContent className="p-4 flex flex-col items-center justify-center h-32 gap-3 text-center">
                 {!isPending ? (
                    <>
                        <div className="flex-grow flex flex-col items-center justify-center gap-2 cursor-pointer w-full" onClick={() => playSound(phrase.id, phrase.text)}>
                            <Icon className="h-8 w-8 text-purple-400" />
                            <p className="font-semibold text-gray-200">{phrase.text}</p>
                        </div>
                        <div className="absolute bottom-2 right-2 flex items-center gap-1">
                            {isCurrentlyRecording ? (
                                <Button variant="destructive" size="icon" className="h-8 w-8 bg-red-700 hover:bg-red-800" onClick={stopRecording}>
                                    <StopCircle className="h-5 w-5" />
                                </Button>
                            ) : (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-purple-400 hover:bg-purple-600/20" onClick={() => startRecording(phrase.id)}>
                                    <Mic className="h-5 w-5" />
                                </Button>
                            )}
                            {hasCustom && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:bg-red-700/20">
                                            <Trash2 className="h-5 w-5" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete this recording?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete your custom recording for "{phrase.text}". The default voice will be used instead.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction className="bg-red-700 hover:bg-red-800" onClick={() => deleteRecording(phrase.id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            )}
                        </div>
                    </>
                 ) : (
                    <div className="flex flex-col items-center justify-center gap-2">
                         <p className="font-semibold text-purple-400">Preview Recording</p>
                         <div className="flex items-center gap-2">
                             <Button variant="outline" size="icon" className="h-9 w-9 text-green-400 border-green-400/50 hover:bg-green-600/20" onClick={() => audioRef.current && (audioRef.current.src = pendingReview!.url, audioRef.current.play())}>
                                 <Play className="h-5 w-5" />
                             </Button>
                             <Button variant="outline" size="icon" className="h-9 w-9 text-gray-200 border-gray-200/50 hover:bg-gray-600/20" onClick={saveRecording}>
                                 <Save className="h-5 w-5" />
                             </Button>
                             <Button variant="outline" size="icon" className="h-9 w-9 text-red-400 border-red-400/50 hover:bg-red-700/20" onClick={discardRecording}>
                                 <X className="h-5 w-5" />
                             </Button>
                         </div>
                    </div>
                 )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p className="text-center text-sm text-muted-foreground">Tap a sign to play it. Use the 🎤 icon to record your own voice for a sign.</p>
    </div>
  );
};

export default VoiceSigns;
