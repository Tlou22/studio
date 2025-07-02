
"use client";

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Mic, StopCircle, Play, Trash2, Save, X, AlertTriangle,
  PlusCircle, Pencil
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import * as idb from '@/lib/idb';

const phrases = [
  { id: "short-right", text: "Short Right", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/short_right.mp3", hint: "arrow right" },
  { id: "short-left", text: "Short Left", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/short_left.mp3", hint: "arrow left" },
  { id: "after-robot", text: "After Robot", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/after_robot.mp3", hint: "traffic light" },
  { id: "circle", text: "Circle", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/circle.mp3", hint: "roundabout" },
  { id: "bridge", text: "Bridge", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/bridge.mp3", hint: "bridge" },
  { id: "stop-sign", text: "Stop Sign", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/stop_sign.mp3", hint: "stop sign" },
  { id: "market", text: "Market", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/market.mp3", hint: "market fruit" },
  { id: "bus-stop", text: "Bus Stop", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/bus_stop.mp3", hint: "bus stop" },
  { id: "dankie-drive", text: "Dankie Drive", iconSrc: "https://placehold.co/64x64.png", audioSrc: "/assets/audio/dankie_driver.mp3", hint: "thumbs up" },
];

const VoiceSigns = () => {
  const { toast } = useToast();
  // State for predefined phrases
  const [customRecordings, setCustomRecordings] = useState<Record<string, Blob>>({});
  const [isRecordingId, setIsRecordingId] = useState<string | null>(null);
  const [pendingReview, setPendingReview] = useState<{ id: string; url: string; blob: Blob } | null>(null);
  
  // State for custom user phrases
  const [userPhrases, setUserPhrases] = useState<idb.UserPhrase[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPhrase, setEditingPhrase] = useState<idb.UserPhrase | null>(null);
  const [phraseName, setPhraseName] = useState("");
  const [modalRecordingState, setModalRecordingState] = useState<'idle' | 'recording' | 'recorded'>('idle');
  const [modalAudio, setModalAudio] = useState<{ url: string; blob: Blob } | null>(null);
  
  const [hasMicPermission, setHasMicPermission] = useState<boolean | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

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
  
  const playAudioSrc = (src: string) => {
    try {
      const audio = new Audio(src);
      audio.play().catch(error => {
        console.error(`Error playing audio from src: ${src}`, error);
        toast({
          variant: 'destructive',
          title: 'Audio Playback Error',
          description: 'Could not play the audio file. Please ensure it exists and the path is correct.'
        });
      });
      audio.onended = () => {
        if (navigator.vibrate) {
            navigator.vibrate(150);
        }
      };
    } catch (error) {
        console.error("Error creating audio object:", error);
    }
  };

  const playBlob = (blob: Blob) => {
    try {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.play().catch(e => console.error("Error playing blob:", e));
      audio.onended = () => {
          if (navigator.vibrate) {
            navigator.vibrate(150);
          }
          URL.revokeObjectURL(url);
      };
    } catch (error) {
      console.error("Error creating audio object from blob:", error);
    }
  };

  const playPredefinedSound = (id: string, audioSrc: string) => {
    const customAudio = customRecordings[id];
    if (customAudio) {
      playBlob(customAudio);
    } else {
      playAudioSrc(audioSrc);
    }
  };
  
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

  // --- Predefined Phrases Logic ---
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
      toast({ title: 'Success', description: 'Your custom recording has been saved.' });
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
  
  // --- Custom User Phrases Logic ---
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
        
        toast({ title: 'Success', description: `Phrase "${phraseName}" has been saved.` });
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
  
  const deleteAllData = async () => {
    try {
        await idb.clearAllRecordings();
        await idb.clearAllUserPhrases();
        setCustomRecordings({});
        setUserPhrases([]);
        toast({ title: 'All Data Deleted', description: 'All custom voice recordings and custom phrases have been removed.' });
    } catch(error) {
        console.error("Error deleting all data:", error);
        const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
        toast({
            variant: 'destructive',
            title: 'Error Deleting Data',
            description: `Could not delete all data. ${errorMessage}`
        });
    }
  };

  return (
    <div className="space-y-8">
      {hasMicPermission === false && (
         <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Microphone Access Required</AlertTitle>
            <AlertDescription>
                This app needs microphone access to record custom voice signs. Please enable it in your browser settings.
            </AlertDescription>
        </Alert>
      )}

      {/* --- Predefined Phrases --- */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold text-purple-400">Voice Signs</h3>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="bg-red-700 hover:bg-red-800" disabled={Object.keys(customRecordings).length === 0 && userPhrases.length === 0}>
                        <Trash2 className="mr-2 h-4 w-4"/> Delete All
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete ALL your custom voice recordings and custom phrases.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction className="bg-red-700 hover:bg-red-800" onClick={deleteAllData}>Continue</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {phrases.map((phrase) => {
            const isCurrentlyRecording = isRecordingId === phrase.id;
            const isPending = pendingReview?.id === phrase.id;
            const hasCustom = !!customRecordings[phrase.id];

            return (
                <Card
                key={phrase.id}
                className={cn("relative transition-all duration-300 group", hasCustom && !isPending && "bg-teal-700/30 border-teal-500/50", isCurrentlyRecording && "animate-pulse border-red-500 ring-2 ring-red-500 ring-offset-2 ring-offset-background", isPending && "border-purple-500")}
                >
                <CardContent className="p-4 flex flex-col items-center justify-center h-32 gap-3 text-center">
                    {!isPending ? (
                        <>
                            <div className="flex-grow flex flex-col items-center justify-center gap-2 cursor-pointer w-full" onClick={() => playPredefinedSound(phrase.id, phrase.audioSrc)}>
                                <Image data-ai-hint={phrase.hint} src={phrase.iconSrc} alt={phrase.text} width={32} height={32} className="h-8 w-8" />
                                <p className="font-semibold text-gray-200">{phrase.text}</p>
                            </div>
                            <div className="absolute bottom-2 right-2 flex items-center gap-1">
                                {isCurrentlyRecording ? (
                                    <Button variant="destructive" size="icon" className="h-8 w-8 bg-red-700 hover:bg-red-800" onClick={stopRecording}> <StopCircle className="h-5 w-5" /> </Button>
                                ) : (
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-purple-400 hover:bg-purple-600/20" onClick={() => startPredefinedRecording(phrase.id)}> <Mic className="h-5 w-5" /> </Button>
                                )}
                                {hasCustom && (
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:bg-red-700/20"><Trash2 className="h-5 w-5" /></Button></AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader><AlertDialogTitle>Delete this recording?</AlertDialogTitle><AlertDialogDescription>This will permanently delete your custom recording for "{phrase.text}". The default voice will be used instead.</AlertDialogDescription></AlertDialogHeader>
                                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-red-700 hover:bg-red-800" onClick={() => deletePredefinedRecording(phrase.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2">
                            <p className="font-semibold text-purple-400">Preview Recording</p>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="icon" className="h-9 w-9 text-green-400 border-green-400/50 hover:bg-green-600/20" onClick={() => playBlob(pendingReview!.blob)}><Play className="h-5 w-5" /></Button>
                                <Button variant="outline" size="icon" className="h-9 w-9 text-gray-200 border-gray-200/50 hover:bg-gray-600/20" onClick={savePredefinedRecording}><Save className="h-5 w-5" /></Button>
                                <Button variant="outline" size="icon" className="h-9 w-9 text-red-400 border-red-400/50 hover:bg-red-700/20" onClick={discardPredefinedRecording}><X className="h-5 w-5" /></Button>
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
            <h3 className="text-xl font-semibold text-purple-400">Custom Phrases</h3>
            <Button onClick={() => handleOpenModal(null)}><PlusCircle className="mr-2 h-4 w-4"/> Add Phrase</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {userPhrases.map((phrase) => (
                <Card key={phrase.id} className="bg-gray-800/80 border-purple-500/40">
                    <CardContent className="p-4 flex flex-col items-center justify-center h-32 gap-3 text-center">
                        <div className="flex-grow flex flex-col items-center justify-center gap-2 cursor-pointer w-full" onClick={() => playBlob(phrase.blob)}>
                            <p className="font-semibold text-lg text-gray-200">{phrase.text}</p>
                        </div>
                        <div className="absolute bottom-2 right-2 flex items-center gap-1">
                           <Button variant="ghost" size="icon" className="h-8 w-8 text-purple-400 hover:bg-purple-600/20" onClick={() => handleOpenModal(phrase)}><Pencil className="h-4 w-4" /></Button>
                            <AlertDialog>
                                <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:bg-red-700/20"><Trash2 className="h-5 w-5" /></Button></AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Delete this phrase?</AlertDialogTitle><AlertDialogDescription>This will permanently delete your custom phrase "{phrase.text}".</AlertDialogDescription></AlertDialogHeader>
                                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-red-700 hover:bg-red-800" onClick={() => handleDeleteUserPhrase(phrase.id, phrase.text)}>Delete</AlertDialogAction></AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
        {userPhrases.length === 0 && <p className="text-center text-muted-foreground">You haven't added any custom phrases yet.</p>}
      </div>

      {/* --- Add/Edit Modal --- */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingPhrase ? 'Edit' : 'Add'} Custom Phrase</DialogTitle>
            <DialogDescription>
              {editingPhrase ? 'Rename your phrase or re-record the audio.' : 'Give your new phrase a name and record the audio.'}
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
                 {modalRecordingState === 'idle' && <Button onClick={startModalRecording} variant="outline"><Mic className="mr-2 h-4 w-4"/>Record</Button>}
                 {modalRecordingState === 'recording' && <Button onClick={stopRecording} variant="destructive"><StopCircle className="mr-2 h-4 w-4"/>Stop</Button>}
                 {modalRecordingState === 'recorded' && modalAudio && (
                    <>
                      <Button onClick={() => playBlob(modalAudio.blob)} variant="outline" size="icon"><Play className="h-4 w-4"/></Button>
                      <Button onClick={startModalRecording} variant="outline" size="icon"><Mic className="h-4 w-4"/></Button>
                    </>
                 )}
              </div>
            </div>
            {modalRecordingState === 'recording' && <p className="text-center col-span-4 text-red-400 animate-pulse">Recording...</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveCustomPhrase}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VoiceSigns;
