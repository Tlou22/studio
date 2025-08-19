
"use client";

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Mic, StopCircle, Play, Trash2, Save, X, AlertTriangle,
  PlusCircle, Pencil, Volume2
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle as UIAlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import * as idb from '@/lib/idb';
import useSound from 'use-sound';


const phrases = [
  { id: "short-right", text: "Short Right", iconSrc: "/assets/short_right.png", audioSrc: "/audio/short_right.mp3", color: "purple" },
  { id: "short-left", text: "Short Left", iconSrc: "/assets/short_left.png", audioSrc: "/audio/short_left.mp3", color: "green" },
  { id: "after-robot", text: "After Robot", iconSrc: "/assets/after_robot.png", audioSrc: "/audio/after_robot.mp3", color: "purple" },
  { id: "circle", text: "Circle", iconSrc: "/assets/circle.png", audioSrc: "/audio/circle.mp3", color: "green" },
  { id: "bridge", text: "Bridge", iconSrc: "/assets/bridge.png", audioSrc: "/audio/bridge.mp3", color: "purple" },
  { id: "stop-sign", text: "Stop Sign", iconSrc: "/assets/stop_sign.png", audioSrc: "/audio/stop_sign.mp3", color: "green" },
  { id: "market", text: "Market", iconSrc: "/assets/market.png", audioSrc: "/audio/market.mp3", color: "purple" },
  { id: "dankie-driver", text: "Dankie Driver", iconSrc: "/assets/Dankie_driver.png", audioSrc: "/audio/dankie_driver.mp3", color: "green" },
];

const SoundPlayer = ({ id, src, onPlay, onEnd, children }: { id: string, src: string, onPlay: () => void, onEnd: () => void, children: React.ReactNode }) => {
    const [play, { stop }] = useSound(src, {
        onplay: onPlay,
        onend: () => {
            if (navigator.vibrate) navigator.vibrate(150);
            onEnd();
        },
        onerror: (err) => {
            console.error(`Error playing audio from src: ${src}`, err);
            onEnd(); // Ensure playing state is cleared on error
        }
    });

    useEffect(() => {
        return () => stop();
    }, [stop]);

    return <div className="flex-grow flex flex-col items-center justify-center gap-2 cursor-pointer w-full" onClick={() => play()}>{children}</div>;
}


const VoiceSigns = () => {
  const { toast } = useToast();
  
  const [customRecordings, setCustomRecordings] = useState<Record<string, Blob>>({});
  const [isRecordingId, setIsRecordingId] = useState<string | null>(null);
  const [isPlayingId, setIsPlayingId] = useState<string | null>(null);
  const [pendingReview, setPendingReview] = useState<{ id: string; url: string; blob: Blob } | null>(null);
  
  const [userPhrases, setUserPhrases] = useState<idb.UserPhrase[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPhrase, setEditingPhrase] = useState<idb.UserPhrase | null>(null);
  const [phraseName, setPhraseName] = useState("");
  const [modalRecordingState, setModalRecordingState] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [modalAudio, setModalAudio] = useState<{ url: string; blob: Blob } | null>(null);
  
  const [hasMicPermission, setHasMicPermission] = useState<boolean | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  const [showVolumeWarning, setShowVolumeWarning] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const recordings = await idb.getAllRecordings();
        setCustomRecordings(recordings);
        const customPhrases = await idb.getAllUserPhrases();
        setUserPhrases(customPhrases);
      } catch (error) {
        console.error("Error loading data:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({
          variant: 'destructive',
          title: 'Error Loading Data',
          description: `Could not load custom data. ${errorMessage}`
        });
      }
    };
    loadData();

    navigator.permissions.query({ name: 'microphone' as PermissionName }).then((permissionStatus) => {
        setHasMicPermission(permissionStatus.state === 'granted');
        permissionStatus.onchange = () => {
            setHasMicPermission(permissionStatus.state === 'granted');
        };
    });
  }, [toast]);

  const startRecording = async (id: string, onStopCallback: (blob: Blob, url: string) => void) => {
    setPendingReview(null);
    if (isRecordingId || modalRecordingState === 'recording') return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasMicPermission(true);

      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => audioChunksRef.current.push(event.data);
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        onStopCallback(audioBlob, audioUrl);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      return true;
    } catch (error) {
      console.error("Mic permission error:", error);
      setHasMicPermission(false);
      toast({
        variant: "destructive",
        title: "Microphone Access Denied",
        description: "Please enable microphone permissions in your browser settings.",
      });
      return false;
    }
  };
  
  const stopRecording = () => {
    if (mediaRecorderRef.current && (isRecordingId || modalRecordingState === 'recording')) {
      mediaRecorderRef.current.stop();
    }
  };

  const startPredefinedRecording = async (id: string) => {
    const success = await startRecording(id, (blob, url) => {
        setPendingReview({ id, url, blob });
        setIsRecordingId(null);
    });
    if (success) setIsRecordingId(id);
  };
  const savePredefinedRecording = async () => {
    if (!pendingReview) return;
    try {
      await idb.saveRecording(pendingReview.id, pendingReview.blob);
      setCustomRecordings(prev => ({ ...prev, [pendingReview.id]: pendingReview.blob }));
      toast({ variant: "success", title: 'Success', description: 'Your custom recording has been saved.' });
    } catch (error) {
      console.error("Error saving recording:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
          variant: 'destructive',
          title: 'Error Saving Recording',
          description: `Could not save. ${errorMessage}`
      });
    } finally {
      URL.revokeObjectURL(pendingReview.url);
      setPendingReview(null);
    }
  };
  const discardPredefinedRecording = () => {
    if (!pendingReview) return;
    URL.revokeObjectURL(pendingReview.url);
    setPendingReview(null);
  };
  const deletePredefinedRecording = async (id: string) => {
    try {
        await idb.deleteRecording(id);
        setCustomRecordings(prev => {
            const newState = { ...prev };
            delete newState[id];
            return newState;
        });
        toast({ title: 'Recording Deleted', description: 'The custom recording has been removed.' });
    } catch(error) {
        console.error("Error deleting recording:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({
            variant: 'destructive',
            title: 'Error Deleting Recording',
            description: `Could not delete. ${errorMessage}`
        });
    }
  };
  
  const handleOpenModal = (phrase: idb.UserPhrase | null) => {
    setEditingPhrase(phrase);
    setPhraseName(phrase ? phrase.text : "");
    if (phrase && phrase.blob) {
        setModalAudio({ url: URL.createObjectURL(phrase.blob), blob: phrase.blob });
        setModalRecordingState('recorded');
    } else {
        setModalAudio(null);
        setModalRecordingState('idle');
    }
    setIsModalOpen(true);
  };
  
  const startModalRecording = async () => {
    setModalAudio(null);
    const success = await startRecording('modal', (blob, url) => {
        setModalAudio({ url, blob });
        setModalRecordingState('recorded');
    });
    if (success) setModalRecordingState('recording');
  };

  const handleSaveCustomPhrase = async () => {
    if (!phraseName.trim()) {
        toast({ variant: "destructive", title: "Validation Error", description: "Phrase name cannot be empty."});
        return;
    }
    if (!modalAudio) {
        toast({ variant: "destructive", title: "Validation Error", description: "Please record audio for the phrase."});
        return;
    }
    
    try {
        const phraseToSave: idb.UserPhrase = {
            id: editingPhrase ? editingPhrase.id : Date.now().toString(),
            text: phraseName,
            blob: modalAudio.blob
        };

        await idb.saveUserPhrase(phraseToSave);
        setUserPhrases(await idb.getAllUserPhrases());
        
        toast({ variant: "success", title: 'Success', description: `Phrase "${phraseName}" has been saved.` });
        setIsModalOpen(false);

    } catch (error) {
        console.error("Error saving custom phrase:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({
            variant: 'destructive',
            title: 'Error Saving Phrase',
            description: `Could not save. ${errorMessage}`
        });
    }
  };
  
  const handleDeleteUserPhrase = async (id: string, text: string) => {
    try {
        await idb.deleteUserPhrase(id);
        setUserPhrases(prev => prev.filter(p => p.id !== id));
        toast({ title: 'Phrase Deleted', description: `"${text}" has been removed.` });
    } catch(error) {
        console.error("Error deleting phrase:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({
            variant: 'destructive',
            title: 'Error Deleting Phrase',
            description: `Could not delete. ${errorMessage}`
        });
    }
  };

  return (
    <div className="space-y-8">
      {showVolumeWarning && (
        <Alert className="relative bg-blue-900/20 dark:bg-blue-900/30 border-blue-500/50">
          <Volume2 className="h-4 w-4" />
          <UIAlertTitle>Check Your Volume</UIAlertTitle>
          <AlertDescription>
            For the best experience, please make sure your device's volume is turned up.
          </AlertDescription>
          <button 
              onClick={() => setShowVolumeWarning(false)} 
              className="absolute top-2 right-2 p-1 rounded-md text-foreground/70 hover:text-foreground hover:bg-white/10"
              aria-label="Dismiss volume warning"
          >
              <X className="h-4 w-4" />
          </button>
        </Alert>
      )}

      {/* --- Predefined Phrases --- */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">Voice Signs</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {phrases.map((phrase) => {
            const isCurrentlyRecording = isRecordingId === phrase.id;
            const isCurrentlyPlaying = isPlayingId === phrase.id;
            const isPending = pendingReview?.id === phrase.id;
            const hasCustom = !!customRecordings[phrase.id];
            
            const audioSrc = hasCustom ? URL.createObjectURL(customRecordings[phrase.id]) : phrase.audioSrc;

            return (
                <Card
                key={phrase.id}
                className={cn(
                    "relative transition-all duration-300 group border-2",
                    isCurrentlyRecording && "animate-pulse border-red-500 ring-2 ring-red-500 ring-offset-2 ring-offset-background",
                    isCurrentlyPlaying && "animate-pulse border-green-500 ring-2 ring-green-500 ring-offset-2 ring-offset-background",
                    isPending && "border-primary/50",
                    hasCustom ? "bg-accent-green/10 border-accent-green/30 hover:border-accent-green/60" : 
                    phrase.color === 'purple' ? "bg-primary/10 border-primary/30 hover:border-primary/60" : "bg-accent-green/10 border-accent-green/30 hover:border-accent-green/60"
                )}
                >
                <CardContent className="p-4 flex flex-col items-center justify-center h-32 gap-3 text-center">
                    {!isPending ? (
                        <>
                            <SoundPlayer
                                id={phrase.id}
                                src={audioSrc}
                                onPlay={() => setIsPlayingId(phrase.id)}
                                onEnd={() => setIsPlayingId(null)}
                            >
                                <Image data-ai-hint="sign language" src={phrase.iconSrc} alt={phrase.text} width={32} height={32} className="h-8 w-8" />
                                <p className="font-semibold">{phrase.text}</p>
                            </SoundPlayer>
                            <div className="absolute bottom-2 right-2 flex items-center gap-1">
                                {isCurrentlyRecording ? (
                                    <Button variant="destructive" size="icon" className="h-8 w-8" onClick={stopRecording}> <StopCircle className="h-5 w-5" /> </Button>
                                ) : (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => startPredefinedRecording(phrase.id)}> <Mic className="h-5 w-5" /> </Button>
                                )}
                                {hasCustom && (
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"><Trash2 className="h-5 w-5" /></Button></AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader><AlertDialogTitle>Delete this recording?</AlertDialogTitle><AlertDialogDescription>This will permanently delete your custom recording for "{phrase.text}". The default AI voice will be used instead.</AlertDialogDescription></AlertDialogHeader>
                                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => deletePredefinedRecording(phrase.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2">
                            <p className="font-semibold text-primary">Preview Recording</p>
                            <div className="flex items-center gap-2">
                                 <SoundPlayer
                                    id={pendingReview!.id}
                                    src={pendingReview!.url}
                                    onPlay={() => setIsPlayingId(pendingReview!.id)}
                                    onEnd={() => setIsPlayingId(null)}
                                >
                                    <Button variant="outline" size="icon" className="h-9 w-9 text-green-500 border-green-500/50 hover:bg-green-500/10">
                                        <Play className="h-5 w-5" />
                                    </Button>
                                </SoundPlayer>
                                <Button variant="outline" size="icon" className="h-9 w-9" onClick={savePredefinedRecording}><Save className="h-5 w-5" /></Button>
                                <Button variant="destructive" size="icon" className="h-9 w-9" onClick={discardPredefinedRecording}><X className="h-5 w-5" /></Button>
                            </div>
                        </div>
                    )}
                </CardContent>
                </Card>
            );
            })}
        </div>
      </div>
      <p className="text-center text-sm text-muted-foreground">Tap a sign to play it. Use the 🎤 icon to record your own voice for a sign.</p>

      {/* --- Custom Phrases --- */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">My Custom Phrases</h3>
            <Button onClick={() => handleOpenModal(null)} className="bg-primary/80 hover:bg-primary/90"><PlusCircle className="mr-2 h-4 w-4"/> Add Phrase</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {userPhrases.map((phrase) => {
                const isCurrentlyPlaying = isPlayingId === phrase.id;
                const audioUrl = URL.createObjectURL(phrase.blob);
                return (
                    <Card
                        key={phrase.id}
                        className={cn(
                            "flex flex-col h-32 transition-all border-2",
                            isCurrentlyPlaying && "animate-pulse border-green-500 ring-2 ring-green-500 ring-offset-2 ring-offset-background",
                            "bg-primary/10 border-primary/30 hover:border-primary/60"
                        )}
                    >
                        <CardContent 
                            className="p-4 flex-grow flex items-center justify-center text-center"
                        >
                            <SoundPlayer
                                id={phrase.id}
                                src={audioUrl}
                                onPlay={() => setIsPlayingId(phrase.id)}
                                onEnd={() => setIsPlayingId(null)}
                            >
                                <p className="font-semibold text-lg">{phrase.text}</p>
                            </SoundPlayer>
                        </CardContent>
                        <div className="p-2 border-t border-primary/20 flex justify-end items-center gap-1">
                           <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleOpenModal(phrase)}><Pencil className="h-4 w-4" /></Button>
                            <AlertDialog>
                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"><Trash2 className="h-5 w-5" /></Button></AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Delete this phrase?</AlertDialogTitle><AlertDialogDescription>This will permanently delete your custom phrase "{phrase.text}".</AlertDialogDescription></AlertDialogHeader>
                                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive" onClick={() => handleDeleteUserPhrase(phrase.id, phrase.text)}>Delete</AlertDialogAction></AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </Card>
                )
            })}
        </div>
        {userPhrases.length === 0 && <p className="text-center text-muted-foreground">You haven't added any custom phrases yet.</p>}
      </div>

      {/* --- Add/Edit Modal --- */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingPhrase ? 'Edit' : 'Add'} Custom Phrase</DialogTitle>
            <DialogDescription>
              {editingPhrase ? 'Rename your phrase or re-record it.' : 'Give your new phrase a name, then record the audio.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">Name</Label>
              <Input id="name" value={phraseName} onChange={(e) => setPhraseName(e.target.value)} className="col-span-3" placeholder="e.g., Drop me here" />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Audio</Label>
              <div className="col-span-3 flex items-center gap-2">
                {modalRecordingState === 'recording' ? (
                    <Button onClick={stopRecording} variant="destructive" className="w-full">
                        <StopCircle className="mr-2 h-4 w-4"/>Stop
                    </Button>
                ) : (
                    <>
                        <Button onClick={startModalRecording} className="bg-primary/80 hover:bg-primary/90"><Mic className="mr-2 h-4 w-4"/>Record</Button>
                        {modalAudio && (
                             <SoundPlayer
                                id="modal-preview"
                                src={modalAudio.url}
                                onPlay={() => setIsPlayingId('modal-preview')}
                                onEnd={() => setIsPlayingId(null)}
                            >
                                <Button variant="ghost" size="icon">
                                    <Play className="h-4 w-4 text-green-500"/>
                                </Button>
                            </SoundPlayer>
                        )}
                    </>
                )}
              </div>
            </div>
             {modalRecordingState === 'recording' && <p className="text-center col-span-4 text-red-400 animate-pulse">Recording...</p>}
             {modalAudio && modalRecordingState !== 'recording' && (
                <div className="col-start-2 col-span-3 text-sm text-muted-foreground">
                    Audio is ready. Record again to replace it.
                </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCustomPhrase} className="bg-accent-green/80 hover:bg-accent-green/90 text-white">Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VoiceSigns;
