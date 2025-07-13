
'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, ArrowLeft, CameraOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Link from 'next/link';

function ARViewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rankName = searchParams.get('name') || 'Unknown Location';

  useEffect(() => {
    // Ensure this runs only on the client
    if (typeof window === 'undefined') return;

    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasPermission(true);
      } catch (err) {
        console.error('Error accessing camera:', err);
        let errorMessage = 'Could not access the camera. Please ensure it is not being used by another application.';
        if (err instanceof Error) {
            if (err.name === 'NotAllowedError') {
                errorMessage = 'Camera access was denied. Please enable camera permissions in your browser settings to use this feature.';
            } else if (err.name === 'NotFoundError') {
                errorMessage = 'No suitable camera found on this device. This feature requires a camera.';
            }
        }
        setError(errorMessage);
        setHasPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Error',
          description: errorMessage,
        });
      }
    };

    getCameraPermission();

    return () => {
        // Cleanup: stop camera stream when component unmounts
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
        }
    }
  }, [toast]);

  return (
    <div className="fixed inset-0 bg-black text-white">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover"
        autoPlay
        playsInline
        muted
      />

      {hasPermission === null && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10">
          <Loader2 className="h-12 w-12 animate-spin mb-4" />
          <p>Requesting Camera Access...</p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10 p-8 text-center">
            <CameraOff className="h-12 w-12 text-destructive mb-4" />
            <Alert variant="destructive">
              <AlertTitle>Camera Unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
        </div>
      )}

      {/* UI Overlays */}
      <div className="absolute inset-0 z-20 flex flex-col justify-between p-4">
        {/* Top Bar */}
        <div className="flex justify-between items-center">
          <Button asChild variant="ghost" className="bg-black/50 hover:bg-black/70 text-white hover:text-white">
            <Link href="/rank-finder">
              <ArrowLeft className="mr-2" />
              Back to Map
            </Link>
          </Button>
        </div>

        {/* Bottom Info Panel */}
        <div className="bg-black/60 backdrop-blur-md p-4 rounded-lg text-center">
          <h1 className="text-2xl font-bold">{rankName}</h1>
          <p className="text-sm text-muted-foreground">You are viewing the rank in AR mode.</p>
        </div>
      </div>
    </div>
  );
}


export default function ARViewPage() {
    return (
        <Suspense fallback={<div className="fixed inset-0 bg-black flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-white"/></div>}>
            <ARViewContent />
        </Suspense>
    )
}
