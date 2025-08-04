
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { Button } from './ui/button';
import { Mic, Play, Pause, Send, Trash2, StopCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { AlertCircle } from 'lucide-react';

interface VoiceNoteProps {
  isRecording?: boolean;
  audioUrl?: string;
  onSend?: (blob: Blob) => void;
  onCancel?: () => void;
  onError?: (message: string) => void;
  waveformColor?: string;
}

const VoiceNote = ({
  isRecording = false,
  audioUrl,
  onSend,
  onCancel,
  onError,
  waveformColor = '#a855f7' // Default to primary purple color
}: VoiceNoteProps) => {
  const waveformRef = useRef<HTMLDivElement>(null);
  const wavesurfer = useRef<WaveSurfer | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'recorded' | 'playing'>('idle');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const startRecording = useCallback(async () => {
    setPermissionError(null);
    if (recordingState !== 'idle') return;

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setRecordingState('recording');
        audioChunks.current = [];
        
        mediaRecorder.current = new MediaRecorder(stream);
        
        mediaRecorder.current.ondataavailable = (event) => {
            audioChunks.current.push(event.data);
        };

        mediaRecorder.current.onstop = () => {
            const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
            setRecordedBlob(blob);
            setRecordingState('recorded');

            if (waveformRef.current) {
                const url = URL.createObjectURL(blob);
                if (wavesurfer.current) {
                    wavesurfer.current.load(url);
                } else {
                    const ws = WaveSurfer.create({
                        container: waveformRef.current,
                        waveColor: waveformColor,
                        progressColor: '#383351',
                        height: 48,
                        barWidth: 2,
                        barGap: 1.5,
                        barRadius: 2,
                        url,
                    });
                    wavesurfer.current = ws;
                    ws.on('play', () => setRecordingState('playing'));
                    ws.on('pause', () => setRecordingState('recorded'));
                    ws.on('finish', () => setRecordingState('recorded'));
                }
            }
            stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.current.start();

    } catch (err: any) {
        console.error("Microphone access was not granted or failed:", err);
        const message = "Microphone Access Denied. To send voice notes, please enable microphone permissions in your browser settings.";
        setPermissionError(message);
        setRecordingState('idle');
        if (onError) onError(message);
        if (onCancel) onCancel();
    }
  }, [recordingState, onCancel, onError, waveformColor]);

  const stopRecording = useCallback(() => {
    if (mediaRecorder.current?.state === 'recording') {
      mediaRecorder.current.stop();
      setRecordingState('recorded');
    }
  }, []);

  const handleSend = () => {
    if (recordedBlob && onSend) {
      onSend(recordedBlob);
    }
  };
  
  const handleCancel = () => {
    setRecordedBlob(null);
    setRecordingState('idle');
    wavesurfer.current?.destroy();
    wavesurfer.current = null;
    if (onCancel) onCancel();
  }

  // Effect for recording mode
  useEffect(() => {
    if (isRecording && recordingState === 'idle') {
      startRecording();
    }
    return () => {
      if(mediaRecorder.current?.state === 'recording'){
        mediaRecorder.current.stop();
      }
    }
  }, [isRecording, recordingState, startRecording]);

  // Effect for playback/waveform initialization for existing audio
  useEffect(() => {
    if (!waveformRef.current || !audioUrl) return;
    
    wavesurfer.current?.destroy();

    const ws = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: waveformColor,
      progressColor: '#383351',
      height: 48,
      barWidth: 2,
      barGap: 1.5,
      barRadius: 2,
      url: audioUrl,
    });

    ws.on('ready', () => {
        setRecordingState('recorded');
    });
    ws.on('play', () => setRecordingState('playing'));
    ws.on('pause', () => setRecordingState('recorded'));
    ws.on('finish', () => setRecordingState('recorded'));
    
    wavesurfer.current = ws;

    return () => {
      ws.destroy();
    };
  }, [audioUrl, waveformColor]);


  const togglePlay = () => {
    if (wavesurfer.current) {
      wavesurfer.current.playPause();
    }
  };
  
  const isPlayPauseDisabled = !audioUrl && !recordedBlob;

  if (permissionError) {
      return (
        <Alert variant="destructive" className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Microphone Access Denied</AlertTitle>
            <AlertDescription>
                To send voice notes, please enable microphone permissions in your browser settings.
            </AlertDescription>
        </Alert>
      )
  }

  return (
    <div className={cn("flex items-center gap-2 p-2 rounded-lg w-full max-w-sm", isRecording ? "bg-muted" : "bg-card/50")}>
      <Button
        variant="ghost"
        size="icon"
        className="text-primary h-10 w-10 flex-shrink-0"
        onClick={recordingState === 'recording' ? stopRecording : togglePlay}
        disabled={recordingState !== 'recording' && isPlayPauseDisabled}
      >
        {recordingState === 'recording' ? <StopCircle className="text-red-500 h-6 w-6" /> : null}
        {recordingState === 'playing' ? <Pause /> : null}
        {recordingState === 'recorded' && !isPlayPauseDisabled ? <Play /> : null}
        {recordingState === 'idle' && isRecording ? <Mic className="h-5 w-5 animate-pulse text-red-500" /> : null}
        {recordingState === 'idle' && !isRecording && isPlayPauseDisabled ? <Mic /> : null }
      </Button>

      <div ref={waveformRef} className="flex-grow h-12" />

      {isRecording && (
        <div className="flex items-center gap-1">
          {recordingState === 'recorded' ? (
            <>
              <Button onClick={handleSend} size="icon" variant="ghost" className="text-green-500 h-10 w-10"><Send /></Button>
              <Button onClick={handleCancel} size="icon" variant="ghost" className="text-destructive h-10 w-10"><Trash2 /></Button>
            </>
          ) : (
             <div className="flex items-center justify-center w-24 h-10">
                {recordingState === 'recording' && <span className="text-red-500 animate-pulse font-mono text-sm">Recording...</span>}
             </div>
          )}
        </div>
      )}
    </div>
  );
};

export default VoiceNote;
