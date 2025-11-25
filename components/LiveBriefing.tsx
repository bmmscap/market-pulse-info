import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { decodeBase64, decodeAudioData, createPcmBlob } from '../services/liveService';

interface LiveBriefingProps {
    marketContext: string;
    onClose: () => void;
}

const LiveBriefing: React.FC<LiveBriefingProps> = ({ marketContext, onClose }) => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState<{ speaker: 'user' | 'ai', text: string }[]>([]);
    const [status, setStatus] = useState('Idle');
    const [error, setError] = useState<string | null>(null);

    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const sessionPromiseRef = useRef<Promise<any> | null>(null); // To hold the resolved session object
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const nextStartTimeRef = useRef(0);
    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');
    const mediaStreamRef = useRef<MediaStream | null>(null);

    const SYSTEM_INSTRUCTION = `You are MarketPulse AI, a friendly and helpful financial assistant. Your goal is to provide concise and accurate market updates and answer financial questions based on the current market context.
    
    Current Market Context:
    ${marketContext}
    
    Keep your responses brief and to the point. Start the conversation by greeting the user and asking how you can help them understand the market today.`;

    const cleanupAudio = useCallback(() => {
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current.onaudioprocess = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
        }
        sourcesRef.current.forEach(source => {
            try {
                source.stop();
            } catch (e) {
                // AudioContext might already be closed, ignore error
            }
            source.disconnect();
        });
        sourcesRef.current.clear();

        if (inputAudioContextRef.current) {
            inputAudioContextRef.current.close().catch(console.error);
            inputAudioContextRef.current = null;
        }
        if (outputAudioContextRef.current) {
            outputAudioContextRef.current.close().catch(console.error);
            outputAudioContextRef.current = null;
        }
        nextStartTimeRef.current = 0;
        currentInputTranscriptionRef.current = '';
        currentOutputTranscriptionRef.current = '';
        setTranscript([]);
    }, []);

    const startLiveBriefing = useCallback(async () => {
        setError(null);
        setStatus('Starting...');
        setIsListening(true);
        setTranscript([]); // Clear previous transcript

        try {
            cleanupAudio(); // Ensure a clean slate

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatus('AI ready. Start speaking!');
                        
                        // Stream audio from the microphone to the model.
                        const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
                        mediaStreamSourceRef.current = source;
                        const scriptProcessor = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        scriptProcessorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob = createPcmBlob(inputData);
                            sessionPromiseRef.current!.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        // Handle audio output
                        const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64EncodedAudioString && outputAudioContextRef.current) {
                            nextStartTimeRef.current = Math.max(
                                nextStartTimeRef.current,
                                outputAudioContextRef.current.currentTime,
                            );
                            const audioBuffer = await decodeAudioData(
                                decodeBase64(base64EncodedAudioString),
                                outputAudioContextRef.current,
                                24000,
                                1,
                            );
                            const source = outputAudioContextRef.current.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputAudioContextRef.current.destination);
                            source.addEventListener('ended', () => {
                                sourcesRef.current.delete(source);
                                if (sourcesRef.current.size === 0) {
                                    setStatus('AI ready. Speak when ready.'); // AI finished speaking
                                }
                            });
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current = nextStartTimeRef.current + audioBuffer.duration;
                            sourcesRef.current.add(source);
                            setStatus('AI speaking...');
                        }

                        // Handle interruptions (e.g., user started speaking while AI was talking)
                        const interrupted = message.serverContent?.interrupted;
                        if (interrupted) {
                            sourcesRef.current.forEach(source => {
                                source.stop();
                                source.disconnect();
                            });
                            sourcesRef.current.clear();
                            nextStartTimeRef.current = 0;
                            setStatus('AI interrupted. Listening...');
                        }

                        // Handle transcription
                        if (message.serverContent?.inputTranscription) {
                            currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
                        }
                        if (message.serverContent?.outputTranscription) {
                            currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
                        }

                        if (message.serverContent?.turnComplete) {
                            const fullInput = currentInputTranscriptionRef.current.trim();
                            if (fullInput) {
                                setTranscript(prev => [...prev, { speaker: 'user', text: fullInput }]);
                            }
                            const fullOutput = currentOutputTranscriptionRef.current.trim();
                            if (fullOutput) {
                                setTranscript(prev => [...prev, { speaker: 'ai', text: fullOutput }]);
                            }
                            currentInputTranscriptionRef.current = '';
                            currentOutputTranscriptionRef.current = '';
                            setStatus('AI ready. Speak when ready.');
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Gemini Live API error:', e);
                        setError(`Live briefing error: ${e.message}. Please try again.`);
                        setIsListening(false);
                        cleanupAudio();
                        setStatus('Error');
                    },
                    onclose: (e: CloseEvent) => {
                        console.debug('Gemini Live API closed:', e);
                        setIsListening(false);
                        cleanupAudio();
                        if (e.code !== 1000) { // 1000 is normal closure
                           setError(`Live briefing disconnected: ${e.reason || 'Unknown reason'}.`);
                           setStatus('Disconnected');
                        } else {
                            setStatus('Briefing ended.');
                        }
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
                    },
                    systemInstruction: SYSTEM_INSTRUCTION,
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
            });

            // The actual session object resolves from the promise
            await sessionPromiseRef.current; 

        } catch (err: any) {
            console.error('Error starting live briefing:', err);
            setError(`Could not start live briefing: ${err.message || 'Unknown error'}. Please ensure microphone access is granted.`);
            setIsListening(false);
            cleanupAudio();
            setStatus('Error');
        }
    }, [cleanupAudio, marketContext]);

    const stopLiveBriefing = useCallback(() => {
        setStatus('Ending briefing...');
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then((session) => {
                session.close(); // Close the WebSocket connection
            }).catch(console.error);
        }
        setIsListening(false);
        cleanupAudio();
        onClose(); // Notify parent to hide this component
    }, [cleanupAudio, onClose]);

    useEffect(() => {
        // Automatically start the briefing when component mounts
        startLiveBriefing();

        return () => {
            // Cleanup on component unmount
            stopLiveBriefing();
        };
    }, [startLiveBriefing, stopLiveBriefing]);


    return (
        <div className="fixed inset-0 bg-[#003049] bg-opacity-95 flex flex-col items-center justify-center p-4 z-50 text-white">
            <div className="bg-[#1C4E80] rounded-xl shadow-2xl p-6 w-full max-w-3xl flex flex-col h-[calc(100vh-80px)] md:h-[700px]">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-3xl font-bold text-[#FCBF49]">Live Market Briefing</h3>
                    <button onClick={stopLiveBriefing} className="text-white hover:text-[#F77F00] text-3xl font-bold">&times;</button>
                </div>

                <div className="flex-grow bg-[#EAE2B7] text-[#003049] rounded-lg p-4 overflow-y-auto mb-4 custom-scrollbar">
                    {transcript.length === 0 && (
                        <p className="text-center text-gray-500 mt-8">
                            {error ? error : "Starting live briefing... please wait."}
                        </p>
                    )}
                    {transcript.map((msg, index) => (
                        <div key={index} className={`mb-2 p-2 rounded-lg ${msg.speaker === 'user' ? 'bg-[#FCBF49] text-[#003049] self-end ml-auto' : 'bg-gray-200 text-[#003049] self-start mr-auto'}`} style={{maxWidth: '85%'}}>
                            <span className="font-semibold">{msg.speaker === 'user' ? 'You: ' : 'AI: '}</span>{msg.text}
                        </div>
                    ))}
                    {isListening && (
                         <div className="mb-2 p-2 rounded-lg bg-gray-200 text-[#003049] self-start mr-auto animate-pulse" style={{maxWidth: '85%'}}>
                             <span className="font-semibold">AI: </span>{status}
                         </div>
                    )}
                </div>

                <div className="text-center text-lg font-semibold text-[#FCBF49] mb-4">
                    {error ? <span className="text-red-400">{error}</span> : status}
                </div>

                <div className="flex justify-center items-center gap-4">
                    <button
                        onClick={stopLiveBriefing}
                        className="bg-[#D62828] text-white font-bold py-3 px-8 rounded-full shadow-lg hover:bg-[#F77F00] transition duration-300 ease-in-out text-lg"
                        disabled={!isListening && status !== 'Error'}
                    >
                        Stop Briefing
                    </button>
                </div>
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 8px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #003049;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #FCBF49;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #F77F00;
                }
            `}</style>
        </div>
    );
};

export default LiveBriefing;