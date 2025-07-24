'use server';
/**
 * @fileOverview An AI flow to convert text to speech.
 *
 * - textToSpeech - A function that takes text and returns playable audio data.
 */
import { ai, isApiKeyConfigured } from '@/ai/genkit';
import { googleAI } from '@genkit-ai/googleai';
import { z } from 'zod';
import wav from 'wav';

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs = [] as any[];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

const textToSpeechFlow = ai.defineFlow(
  {
    name: 'textToSpeechFlow',
    inputSchema: z.string(),
    outputSchema: z.string(),
  },
  async (text) => {
    if (!isApiKeyConfigured()) {
        throw new Error("The AI features are not configured. Please set the GEMINI_API_KEY in your environment.");
    }
    
    const maxRetries = 3;
    for (let i = 0; i < maxRetries; i++) {
        try {
            const { media } = await ai.generate({
                model: googleAI.model('gemini-2.5-flash-preview-tts'),
                config: {
                    responseModalities: ['AUDIO'],
                    speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Algenib' },
                    },
                    },
                },
                prompt: text,
            });

            if (media) {
                 const audioBuffer = Buffer.from(
                    media.url.substring(media.url.indexOf(',') + 1),
                    'base64'
                );
                
                const wavBase64 = await toWav(audioBuffer);
                return 'data:audio/wav;base64,' + wavBase64;
            }
        
        } catch (e: any) {
            console.error(`Attempt ${i + 1} failed:`, e.message);
            if (i === maxRetries - 1) {
                // If this was the last retry, rethrow the error.
                throw new Error(`Failed to generate audio after ${maxRetries} attempts: ${e.message}`);
            }
            // Wait for a short period before retrying
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    }
    
    // If the loop completes without returning, it means media was null every time.
    throw new Error(`No audio data was returned from the AI model after ${maxRetries} attempts.`);
  }
);


export async function textToSpeech(text: string): Promise<string> {
  return await textToSpeechFlow(text);
}
