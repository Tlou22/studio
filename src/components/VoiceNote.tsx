
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import WaveSurfer from 'wavesurfer.js';
import { Button } from './ui/button';
import { Mic, Play, Pause, Send, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface VoiceNoteProps {
  isRecording?: boolean;
  audioUrl?: string;
  onSend?: (blob: Blob) => void;
  onCancel?: () => void;
  waveformColor?: string;
}

const VoiceNote = ({
  isRecording = false,
  audioUrl,
  onSend,
  onCancel,
  waveformColor = '#a855f7' // Default to primary purple color
}: VoiceNoteProps) => {
  const waveformRef = useRef<HTMLDivElement>(null);
  const wavesurfer = useRef<WaveSurfer | null>(null);
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);

  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'recorded' | 'playing'>('idle');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [hasPermission, setHasPermission] = useState(true);
  const { toast } = useToast();

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasPermission(true);
      setRecordingState('recording');
      audioChunks.current = [];

      // Initialize WaveSurfer for live visualization
      if (waveformRef.current) {
          wavesurfer.current?.destroy();
          wavesurfer.current = WaveSurfer.create({
            container: waveformRef.current,
            waveColor: waveformColor,
            progressColor: '#383351',
            height: 64,
            barWidth: 2,
            barGap: 1,
            barRadius: 2,
          });
          wavesurfer.current.microphone.start();
      }

      mediaRecorder.current = new MediaRecorder(stream);
      mediaRecorder.current.ondataavailable = (event) => audioChunks.current.push(event.data);
      mediaRecorder.current.onstop = () => {
        const blob = new Blob(audioChunks.current, { type: 'audio/webm' });
        setRecordedBlob(blob);
        setRecordingState('recorded');
        if(wavesurfer.current?.microphone) {
          wavesurfer.current.microphone.stop();
        }
        stream.getTracks().forEach(track => track.stop());
      };
      mediaRecorder.current.start();
    } catch (err) {
      console.error('Microphone access denied:', err);
      setHasPermission(false);
      setRecordingState('idle');
      toast({
        variant: 'destructive',
        title: 'Microphone Access Denied',
        description: 'Please enable microphone permissions in your browser settings.',
      });
    }
  }, [toast, waveformColor]);

  const stopRecording = useCallback(() => {
    if (mediaRecorder.current?.state === 'recording') {
      mediaRecorder.current.stop();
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
    if (onCancel) onCancel();
  }

  // Effect for recording mode
  useEffect(() => {
    if (isRecording && recordingState === 'idle') {
      startRecording();
    }
    // Cleanup on component unmount
    return () => {
      if(mediaRecorder.current?.state === 'recording'){
        mediaRecorder.current.stop();
      }
      wavesurfer.current?.destroy();
    }
  }, [isRecording, recordingState, startRecording]);

  // Effect for playback mode
  useEffect(() => {
    if (audioUrl && waveformRef.current) {
      wavesurfer.current?.destroy(); // Clean up previous instance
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

      ws.on('play', () => setRecordingState('playing'));
      ws.on('pause', () => setRecordingState('recorded'));
      ws.on('finish', () => setRecordingState('recorded'));
      
      wavesurfer.current = ws;
      setRecordingState('recorded');

      return () => {
        ws.destroy();
      };
    }
  }, [audioUrl, waveformColor]);

  const togglePlay = () => {
    if (wavesurfer.current) {
      wavesurfer.current.playPause();
    } else if (recordedBlob) {
        // Handle case where we have a blob but wavesurfer isn't ready for playback
        const url = URL.createObjectURL(recordedBlob);
        if (waveformRef.current) {
            wavesurfer.current?.destroy();
            const ws = WaveSurfer.create({
                container: waveformRef.current,
                waveColor: waveformColor,
                progressColor: '#383351',
                height: 64, barWidth: 2, barGap: 1, barRadius: 2,
                url,
            });
            ws.on('ready', () => ws.play());
            ws.on('play', () => setRecordingState('playing'));
            ws.on('pause', () => setRecordingState('recorded'));
            ws.on('finish', () => setRecordingState('recorded'));
            wavesurfer.current = ws;
        }
    }
  };

  if (!hasPermission && isRecording) {
      return (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            <AlertCircle className="h-5 w-5"/>
            <p>Microphone permission denied.</p>
            <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/20" onClick={handleCancel}>Cancel</Button>
        </div>
      )
  }

  return (
    <div className={cn("flex items-center gap-2 p-2 rounded-lg w-full max-w-sm", isRecording ? "bg-muted" : "bg-card/50")}>
      <Button
        variant="ghost"
        size="icon"
        className="text-primary h-10 w-10 flex-shrink-0"
        onClick={recordingState === 'recording' ? stopRecording : togglePlay}
        disabled={isRecording && recordingState === 'idle'}
      >
        {recordingState === 'recording' && <Mic className="text-red-500 animate-pulse" />}
        {recordingState === 'playing' && <Pause />}
        {(recordingState === 'recorded' || recordingState === 'idle') && <Play />}
      </Button>

      <div ref={waveformRef} className="flex-grow h-16" />

      {isRecording && (
        <div className="flex items-center gap-1">
          {recordingState === 'recorded' ? (
            <>
              <Button onClick={handleSend} size="icon" variant="ghost" className="text-green-500 h-10 w-10"><Send /></Button>
              <Button onClick={handleCancel} size="icon" variant="ghost" className="text-destructive h-10 w-10"><Trash2 /></Button>
            </>
          ) : recordingState === 'recording' ? (
            <span className="text-xs text-red-500 animate-pulse font-mono w-14 text-center">Rec...</span>
          ) : (
             <Loader2 className="animate-spin w-14" />
          )}
        </div>
      )}
    </div>
  );
};

export default VoiceNote;
