
"use client";

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Mic, StopCircle, Play, Trash2, Save, X, AlertTriangle,
  PlusCircle, Pencil, Volume2, Upload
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
import { useAuth } from '@/context/AuthContext';

const phrases = [
  { id: "short-right", text: "Short Right", iconSrc: "/assets/short_right.png", audioSrc: "/audio/short_right.mp3" },
  { id: "short-left", text: "Short Left", iconSrc: "/assets/short_left.png", audioSrc: "/audio/short_left.mp3" },
  { id: "after-robot", text: "After Robot", iconSrc: "/assets/after_robot.png", audioSrc: "/audio/after_robot.mp3" },
  { id: "circle", text: "Circle", iconSrc: "/assets/circle.png", audioSrc: "/audio/circle.mp3" },
  { id: "bridge", text: "Bridge", iconSrc: "/assets/bridge.png", audioSrc: "/audio/bridge.mp3" },
  { id: "stop-sign", text: "Stop Sign", iconSrc: "/assets/stop_sign.png", audioSrc: "/audio/stop_sign.mp3" },
  { id: "market", text: "Market", iconSrc: "/assets/market.png", audioSrc: "/audio/market.mp3" },
  { id: "bus-stop", text: "Bus Stop", iconSrc: "/assets/bus_stop.png", audioSrc: "/audio/bus_stop.mp3" },
  { id: "dankie-driver", text: "Dankie Driver", iconSrc: "/assets/Dankie_driver.png", audioSrc: "/audio/dankie_driver.mp3" },
];

const VoiceSigns = () => {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  
  // State for predefined phrases
  const [customRecordings, setCustomRecordings] = useState<Record<string, Blob>>({});
  const [isRecordingId, setIsRecordingId] = useState<string | null>(null);
  const [isPlayingId, setIsPlayingId] = useState<string | null>(null);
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  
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
  
  const playAudioSrc = (id: string, src: string) => {
    try {
      const audio = new Audio(src);
      audio.onplay = () => setIsPlayingId(id);
      audio.onended = () => {
        setIsPlayingId(null);
        if (navigator.vibrate) {
            navigator.vibrate(150);
        }
      };
      audio.play().catch(error => {
        setIsPlayingId(null);
        console.error(`Error playing audio from src: ${src}`, error);
        toast({
          variant: 'destructive',
          title: 'Audio Playback Error',
          description: `Could not play the audio file. Please check that it exists at ${src} inside the public folder.`
        });
      });
    } catch (error) {
        console.error("Error creating audio object:", error);
    }
  };

  const playBlob = (id: string, blob: Blob) => {
    try {
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onplay = () => setIsPlayingId(id);
      audio.onended = () => {
          setIsPlayingId(null);
          if (navigator.vibrate) {
            navigator.vibrate(150);
          }
          URL.revokeObjectURL(url);
      };
      audio.play().catch(e => {
          setIsPlayingId(null);
          console.error("Error playing blob:", e)
      });
    } catch (error) {
      console.error("Error creating audio object from blob:", error);
    }
  };

  const playPredefinedSound = (id: string, audioSrc: string) => {
    const customAudio = customRecordings[id];
    if (customAudio) {
      playBlob(id, customAudio);
    } else {
      playAudioSrc(id, audioSrc);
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
    setModalAudio(null);
    const success = await startRecording('modal', (blob, url) => {
        setModalAudio({ url, blob });
        setModalRecordingState('recorded');
    });
    if (success) setModalRecordingState('recording');
  };
  
  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type === 'audio/mpeg' || file.type === 'audio/mp3')) {
        setModalAudio(null);
        const audioBlob = new Blob([file], { type: file.type });
        const audioUrl = URL.createObjectURL(audioBlob);
        setModalAudio({ url: audioUrl, blob: audioBlob });
        setModalRecordingState('recorded');
        toast({ title: 'File selected', description: file.name });
    } else if (file) {
        toast({ variant: 'destructive', title: 'Invalid File', description: 'Please select an MP3 file.' });
    }
    if (event.target) {
        event.target.value = '';
    }
  };

  const handleSaveCustomPhrase = async () => {
    if (!phraseName.trim()) {
        toast({ variant: "destructive", title: "Validation Error", description: "Phrase name cannot be empty."});
        return;
    }
    if (!modalAudio) {
        toast({ variant: "destructive", title: "Validation Error", description: "Please record or upload audio for the phrase."});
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
      {showVolumeWarning && (
        <Alert className="relative bg-blue-900/20 dark:bg-blue-900/30 border-blue-500/50">
          <Volume2 className="h-4 w-4" />
          <AlertTitle>Check Your Volume</AlertTitle>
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
        <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Voice Signs</h3>
            {isAdmin && (
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={Object.keys(customRecordings).length === 0 && userPhrases.length === 0}>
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
                            <AlertDialogAction className="bg-destructive" onClick={deleteAllData}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {phrases.map((phrase) => {
            const isCurrentlyRecording = isRecordingId === phrase.id;
            const isCurrentlyPlaying = isPlayingId === phrase.id;
            const isPending = pendingReview?.id === phrase.id;
            const hasCustom = !!customRecordings[phrase.id];

            return (
                <Card
                key={phrase.id}
                className={cn(
                    "relative transition-all duration-300 group",
                    hasCustom && !isPending && "bg-teal-900/50 border-teal-500/50",
                    isCurrentlyRecording && "animate-pulse border-red-500 ring-2 ring-red-500 ring-offset-2 ring-offset-background",
                    isCurrentlyPlaying && "animate-pulse border-green-500 ring-2 ring-green-500 ring-offset-2 ring-offset-background",
                    isPending && "border-purple-500"
                )}
                >
                <CardContent className="p-4 flex flex-col items-center justify-center h-32 gap-3 text-center">
                    {!isPending ? (
                        <>
                            <div className="flex-grow flex flex-col items-center justify-center gap-2 cursor-pointer w-full" onClick={() => playPredefinedSound(phrase.id, phrase.audioSrc)}>
                                <Image src={phrase.iconSrc} alt={phrase.text} width={32} height={32} className="h-8 w-8" />
                                <p className="font-semibold">{phrase.text}</p>
                            </div>
                            {isAdmin && (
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
                                                <AlertDialogHeader><AlertDialogTitle>Delete this recording?</AlertDialogTitle><AlertDialogDescription>This will permanently delete your custom recording for "{phrase.text}". The default voice will be used instead.</AlertDialogDescription></AlertDialogHeader>
                                                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive" onClick={() => deletePredefinedRecording(phrase.id)}>Delete</AlertDialogAction></AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    )}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex flex-col items-center justify-center gap-2">
                            <p className="font-semibold text-primary">Preview Recording</p>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" size="icon" className="h-9 w-9 text-green-500 border-green-500/50 hover:bg-green-500/10" onClick={() => playBlob(pendingReview!.id, pendingReview!.blob)}><Play className="h-5 w-5" /></Button>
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
      <p className="text-center text-sm text-muted-foreground">Tap a sign to play it. {isAdmin && 'Use the 🎤 icon to record your own voice for a sign.'}</p>

      {/* --- Custom Phrases --- */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">Custom Phrases</h3>
            {isAdmin && <Button onClick={() => handleOpenModal(null)}><PlusCircle className="mr-2 h-4 w-4"/> Add Phrase</Button>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {userPhrases.map((phrase) => {
                const isCurrentlyPlaying = isPlayingId === phrase.id;
                return (
                    <Card
                        key={phrase.id}
                        className={cn(
                            "bg-card flex flex-col h-32 transition-all",
                            isCurrentlyPlaying && "animate-pulse border-green-500 ring-2 ring-green-500 ring-offset-2 ring-offset-background"
                        )}
                    >
                        <CardContent 
                            className="p-4 flex-grow flex items-center justify-center text-center cursor-pointer"
                            onClick={() => playBlob(phrase.id, phrase.blob)}
                        >
                            <p className="font-semibold text-lg">{phrase.text}</p>
                        </CardContent>
                        {isAdmin && (
                            <div className="p-2 border-t flex justify-end items-center gap-1">
                               <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleOpenModal(phrase)}><Pencil className="h-4 w-4" /></Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"><Trash2 className="h-5 w-5" /></Button></AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader><AlertDialogTitle>Delete this phrase?</AlertDialogTitle><AlertDialogDescription>This will permanently delete your custom phrase "{phrase.text}".</AlertDialogDescription></AlertDialogHeader>
                                        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive" onClick={() => handleDeleteUserPhrase(phrase.id, phrase.text)}>Delete</AlertDialogAction></AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        )}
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
              {editingPhrase ? 'Rename your phrase, re-record, or upload new audio.' : 'Give your new phrase a name, then record audio or upload an MP3 file.'}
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
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="audio/mpeg,audio/mp3"
                    className="hidden"
                />
                {modalRecordingState === 'recording' ? (
                    <Button onClick={stopRecording} variant="destructive" className="w-full">
                        <StopCircle className="mr-2 h-4 w-4"/>Stop
                    </Button>
                ) : (
                    <>
                        <Button onClick={startModalRecording} variant="outline"><Mic className="mr-2 h-4 w-4"/>Record</Button>
                        <Button onClick={handleUploadClick} variant="outline"><Upload className="mr-2 h-4 w-4"/>Upload</Button>
                        {modalAudio && (
                            <Button onClick={() => playBlob('modal-preview', modalAudio.blob)} variant="ghost" size="icon">
                                <Play className="h-4 w-4 text-green-500"/>
                            </Button>
                        )}
                    </>
                )}
              </div>
            </div>
             {modalRecordingState === 'recording' && <p className="text-center col-span-4 text-red-400 animate-pulse">Recording...</p>}
             {modalAudio && modalRecordingState !== 'recording' && (
                <div className="col-start-2 col-span-3 text-sm text-muted-foreground">
                    Audio is ready. Record or upload again to replace it.
                </div>
            )}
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

