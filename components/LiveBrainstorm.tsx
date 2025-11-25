import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { decodeBase64, decodeAudioData, createPcmBlob } from '../services/liveService';
import { BrainIcon, MicrophoneIcon, StopIcon } from './icons/IntelligenceIcons';

const LiveBrainstorm: React.FC = () => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState<{ speaker: 'user' | 'ai', text: string }[]>([]);
    const [status, setStatus] = useState('Ready');
    const [volume, setVolume] = useState(0);

    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    const nextStartTimeRef = useRef(0);
    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const animationFrameRef = useRef<number>(0);

    const SYSTEM_INSTRUCTION = `You are a creative financial brainstorming partner. Your goal is to help the user generate investment ideas, explore "what-if" scenarios, and understand complex market dynamics in a conversational way. Be energetic, encouraging, and insightful. Keep responses relatively brief to maintain a conversational flow.`;

    const cleanupAudio = useCallback(() => {
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
        }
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
            try { source.stop(); } catch (e) { }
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
        setVolume(0);
    }, []);

    const visualize = () => {
        if (!analyserRef.current) return;
        const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setVolume(average);
        animationFrameRef.current = requestAnimationFrame(visualize);
    };

    const toggleSession = useCallback(async () => {
        if (isListening) {
            setStatus('Ending...');
            if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then((session) => session.close()).catch(console.error);
            }
            setIsListening(false);
            cleanupAudio();
            setStatus('Ready');
            return;
        }

        setStatus('Connecting...');
        setTranscript([]);

        try {
            cleanupAudio();
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            
            // Visualization setup
            analyserRef.current = inputAudioContextRef.current.createAnalyser();
            analyserRef.current.fftSize = 256;

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatus('Listening...');
                        setIsListening(true);
                        
                        const source = inputAudioContextRef.current!.createMediaStreamSource(stream);
                        mediaStreamSourceRef.current = source;
                        source.connect(analyserRef.current!);
                        visualize();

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
                        const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64EncodedAudioString && outputAudioContextRef.current) {
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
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
                                if (sourcesRef.current.size === 0) setStatus('Listening...');
                            });
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                            setStatus('Speaking...');
                        }

                        const interrupted = message.serverContent?.interrupted;
                        if (interrupted) {
                            sourcesRef.current.forEach(source => { source.stop(); source.disconnect(); });
                            sourcesRef.current.clear();
                            nextStartTimeRef.current = 0;
                            setStatus('Listening...');
                        }

                        if (message.serverContent?.inputTranscription) {
                            currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
                        }
                        if (message.serverContent?.outputTranscription) {
                            currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
                        }

                        if (message.serverContent?.turnComplete) {
                            const fullInput = currentInputTranscriptionRef.current.trim();
                            const fullOutput = currentOutputTranscriptionRef.current.trim();
                            if (fullInput) setTranscript(prev => [...prev, { speaker: 'user', text: fullInput }]);
                            if (fullOutput) setTranscript(prev => [...prev, { speaker: 'ai', text: fullOutput }]);
                            currentInputTranscriptionRef.current = '';
                            currentOutputTranscriptionRef.current = '';
                        }
                    },
                    onerror: (e) => {
                        console.error(e);
                        setStatus('Error');
                        setIsListening(false);
                        cleanupAudio();
                    },
                    onclose: (e) => {
                        setIsListening(false);
                        cleanupAudio();
                        setStatus('Disconnected');
                    }
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
                    systemInstruction: SYSTEM_INSTRUCTION,
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
            });
            await sessionPromiseRef.current;
        } catch (err: any) {
            console.error(err);
            setStatus('Error connecting');
            setIsListening(false);
            cleanupAudio();
        }
    }, [isListening, cleanupAudio]);

    // Cleanup on unmount
    useEffect(() => { return () => cleanupAudio(); }, [cleanupAudio]);

    return (
        <div className="bg-[#003049] rounded-xl shadow-lg p-6 text-white flex flex-col h-full relative overflow-hidden">
            {/* Background effect */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#F77F00] rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#D62828] rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>

            <div className="flex items-center justify-between mb-6 relative z-10">
                <div className="flex items-center gap-3">
                    <div className="bg-[#FCBF49] p-2 rounded-lg text-[#003049]">
                        <BrainIcon className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">Live Brainstorm</h2>
                        <p className="text-xs text-gray-300">{status}</p>
                    </div>
                </div>
                
                <button 
                    onClick={toggleSession}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                        isListening ? 'bg-[#D62828] hover:bg-red-700 scale-110 shadow-[0_0_15px_rgba(214,40,40,0.5)]' : 'bg-[#2a9d8f] hover:bg-[#21867a]'
                    }`}
                >
                    {isListening ? <StopIcon className="w-6 h-6 text-white" /> : <MicrophoneIcon className="w-6 h-6 text-white" />}
                </button>
            </div>

            {/* Transcript Area */}
            <div className="flex-1 overflow-y-auto custom-scrollbar mb-4 space-y-3 relative z-10 pr-2 bg-[#00263a] rounded-lg p-4 min-h-[200px]">
                 {transcript.length === 0 && !isListening && (
                    <div className="h-full flex items-center justify-center text-gray-400 text-sm text-center">
                        Start a session to brainstorm investment ideas with Gemini Live.
                    </div>
                )}
                {transcript.map((msg, i) => (
                    <div key={i} className={`text-sm p-2 rounded-lg ${msg.speaker === 'user' ? 'bg-[#778DA9] text-white ml-8' : 'bg-[#EAE2B7] text-[#003049] mr-8'}`}>
                        <span className="font-bold text-xs block opacity-70 mb-1">{msg.speaker === 'user' ? 'You' : 'Gemini'}</span>
                        {msg.text}
                    </div>
                ))}
                {isListening && volume > 10 && (
                     <div className="flex gap-1 items-center justify-center h-4 mt-auto">
                        <div className="w-1 bg-[#FCBF49] animate-bounce" style={{height: Math.min(20, volume / 2) + 'px', animationDuration: '0.4s'}}></div>
                        <div className="w-1 bg-[#FCBF49] animate-bounce" style={{height: Math.min(20, volume / 1.5) + 'px', animationDuration: '0.5s'}}></div>
                        <div className="w-1 bg-[#FCBF49] animate-bounce" style={{height: Math.min(20, volume / 2) + 'px', animationDuration: '0.6s'}}></div>
                     </div>
                )}
            </div>
            <style>{`
                 .animate-blob { animation: blob 7s infinite; }
                 .animation-delay-2000 { animation-delay: 2s; }
                 @keyframes blob {
                    0% { transform: translate(0px, 0px) scale(1); }
                    33% { transform: translate(30px, -50px) scale(1.1); }
                    66% { transform: translate(-20px, 20px) scale(0.9); }
                    100% { transform: translate(0px, 0px) scale(1); }
                 }
            `}</style>
        </div>
    );
};

export default LiveBrainstorm;