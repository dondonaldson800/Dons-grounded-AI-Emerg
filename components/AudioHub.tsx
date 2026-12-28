import React, { useState, useRef, useEffect } from 'react';
import { generateTTS, transcribeAudio, connectLive, formatAIError } from '../services/gemini';
import { SubscriptionTier } from '../types';
import { useUser } from '../contexts/UserContext';

interface AudioHubProps {
  tier: SubscriptionTier;
  onOpenSettings?: () => void;
}

const AudioHub: React.FC<AudioHubProps> = ({ onOpenSettings }) => {
  const { incrementTaskCount } = useUser();
  const [ttsInput, setTtsInput] = useState("Welcome to Don's Grounded AI Empire. Audio synthesis and speech recognition are ready.");
  const [selectedVoice, setSelectedVoice] = useState<'Kore' | 'Puck' | 'Fenrir' | 'Aoede' | 'System'>('Kore');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioStatusMsg, setAudioStatusMsg] = useState('Audio Engine Ready');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transcription, setTranscription] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [liveStatus, setLiveStatus] = useState('Disconnected');

  const audioContextRef = useRef<AudioContext | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const liveSessionRef = useRef<any>(null);

  const stopPlayback = () => {
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
      } catch {
        // Ignore already-stopped source
      }
      activeSourceRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(false);
    setAudioStatusMsg('Playback stopped');
  };

  const stopMediaTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const closeLiveSession = () => {
    if (liveSessionRef.current) {
      try {
        liveSessionRef.current.close?.();
      } catch {
        // Ignore close errors
      }
      liveSessionRef.current = null;
    }
  };

  const speakWithBrowserTTS = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v => v.lang.startsWith('en') && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Alex')));
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => {
      setIsPlayingAudio(true);
      setAudioStatusMsg('Speaking via System Speech Engine...');
    };
    utterance.onend = () => {
      setIsPlayingAudio(false);
      setAudioStatusMsg('Playback finished');
    };
    utterance.onerror = () => {
      setIsPlayingAudio(false);
      setAudioStatusMsg('Audio complete');
    };

    window.speechSynthesis.speak(utterance);
    return true;
  };

  const getOrCreateAudioContext = async () => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioCtx({ sampleRate: 24000 });
    }
    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx;
  };

  const playAudioFromBase64 = async (base64: string) => {
    try {
      const ctx = await getOrCreateAudioContext();
      stopPlayback();

      const binaryString = atob(base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const dataInt16 = new Int16Array(bytes.buffer);
      const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
      const channelData = buffer.getChannelData(0);
      for (let i = 0; i < dataInt16.length; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      activeSourceRef.current = source;

      source.onended = () => {
        setIsPlayingAudio(false);
        setAudioStatusMsg('Playback finished');
      };

      setIsPlayingAudio(true);
      setAudioStatusMsg('Playing synthesized audio (24kHz HD)...');
      source.start();
    } catch (e) {
      console.warn("PCM playback error, using browser speech fallback:", e);
      speakWithBrowserTTS(ttsInput);
    }
  };

  const handleTestAudio = async () => {
    try {
      setErrorMsg(null);
      stopPlayback();
      const ctx = await getOrCreateAudioContext();
      setIsPlayingAudio(true);
      setAudioStatusMsg('Playing Audio Engine Diagnostic Chime...');

      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);

        gain.gain.setValueAtTime(0, now + idx * 0.12);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.12 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.6);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.65);
      });

      setTimeout(() => {
        speakWithBrowserTTS("Audio engine is online and ready.");
      }, 700);
    } catch (err) {
      console.error("Audio test error:", err);
      speakWithBrowserTTS("Audio output is active.");
    }
  };

  const handleTTS = async () => {
    if (!ttsInput.trim()) return;
    setIsProcessing(true);
    setErrorMsg(null);
    setAudioStatusMsg('Synthesizing audio...');

    if (selectedVoice === 'System') {
      speakWithBrowserTTS(ttsInput);
      setIsProcessing(false);
      incrementTaskCount();
      return;
    }

    try {
      const base64 = await generateTTS(ttsInput, selectedVoice);
      incrementTaskCount();
      await playAudioFromBase64(base64);
    } catch (error) {
      console.warn("Gemini TTS unavailable, falling back to system speech:", error);
      const ok = speakWithBrowserTTS(ttsInput);
      if (ok) {
        setAudioStatusMsg('Synthesized using System Speech Engine (configure Gemini API key in Settings for HD neural voices)');
      } else {
        setAudioStatusMsg('Audio synthesis unavailable');
        setErrorMsg(formatAIError(error));
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const startTranscription = async () => {
    setErrorMsg(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setAudioStatusMsg('Microphone API unavailable on this device or browser');
      setErrorMsg('Microphone recording is not supported in this browser/WebView environment.');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setAudioStatusMsg('Audio recording is not supported on this device');
      setErrorMsg('MediaRecorder is unavailable on this device.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const mediaRecorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const recordedType = mediaRecorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: recordedType });
        stopMediaTracks();

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const base64Audio = dataUrl.split(',')[1] || '';
          if (!base64Audio) {
            setAudioStatusMsg('No audio captured');
            return;
          }
          setIsProcessing(true);
          setAudioStatusMsg('Transcribing recorded audio with Gemini...');
          try {
            const result = await transcribeAudio(base64Audio, recordedType);
            setTranscription(result || "No speech detected.");
            incrementTaskCount();
            setAudioStatusMsg('Transcription complete');
          } catch (error) {
            console.error("Transcription error", error);
            setAudioStatusMsg('Transcription failed');
            setErrorMsg(formatAIError(error));
          } finally {
            setIsProcessing(false);
          }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
      setAudioStatusMsg('Recording microphone input...');
    } catch (err: any) {
      console.error('Microphone error:', err);
      stopMediaTracks();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setAudioStatusMsg('Microphone permission denied');
        setErrorMsg('Microphone permission was denied. Enable microphone access for Don\'s Grounded AI Empire in your device settings.');
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        setAudioStatusMsg('No microphone detected');
        setErrorMsg('No microphone hardware was found on this device.');
      } else {
        setAudioStatusMsg('Microphone unavailable');
        setErrorMsg(err?.message || 'Unable to access the device microphone.');
      }
    }
  };

  const stopTranscription = () => {
    if (mediaRecorderRef.current && isRecording) {
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        stopMediaTracks();
      }
      setIsRecording(false);
    }
  };

  const toggleLive = async () => {
    setErrorMsg(null);
    if (isLive) {
      closeLiveSession();
      setIsLive(false);
      setLiveStatus('Disconnected');
    } else {
      setIsLive(true);
      setLiveStatus('Connecting...');
      try {
        const session = await connectLive({
          onopen: () => setLiveStatus('Connected'),
          onclose: () => {
            liveSessionRef.current = null;
            setIsLive(false);
            setLiveStatus('Disconnected');
          },
          onerror: (err: any) => {
            console.error('Live session error:', err);
            setLiveStatus('Error');
            setErrorMsg(formatAIError(err));
          },
          onmessage: (msg: any) => {
            const base64Audio = msg?.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              playAudioFromBase64(base64Audio);
            }
          }
        });
        liveSessionRef.current = session;
      } catch (err) {
        console.error('Failed to connect live session:', err);
        closeLiveSession();
        setIsLive(false);
        setLiveStatus('Unavailable');
        setErrorMsg(formatAIError(err));
      }
    }
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      closeLiveSession();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopMediaTracks();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="p-4 sm:p-6 h-full overflow-y-auto bg-slate-950 custom-scrollbar">
      <div className="max-w-2xl mx-auto space-y-6 sm:space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">🎙️</span>
              <h2 className="text-2xl font-black text-cyan-400 uppercase tracking-tighter">Audio Hub</h2>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Active 🔊
              </span>
            </div>
            <p className="text-slate-400 text-xs mt-1">High-fidelity speech synthesis, voice transcription, and live audio.</p>
          </div>

          <button
            type="button"
            onClick={handleTestAudio}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg shrink-0 self-start cursor-pointer"
            title="Play diagnostic sound to verify speakers/headphones"
          >
            <span>🔊</span>
            <span>Test Audio Output</span>
          </button>
        </header>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>{errorMsg}</span>
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black uppercase text-[10px] tracking-wider shrink-0 cursor-pointer"
              >
                Open Settings
              </button>
            )}
          </div>
        )}

        {/* Audio Status Banner */}
        <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isPlayingAudio ? 'bg-cyan-400 animate-ping' : 'bg-emerald-400'}`}></span>
            <span className="text-slate-300 font-mono text-[11px] truncate">{audioStatusMsg}</span>
          </div>
          {isPlayingAudio && (
            <button
              type="button"
              onClick={stopPlayback}
              className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 text-[10px] font-black uppercase tracking-wider transition-all shrink-0 cursor-pointer"
            >
              Stop ⏹
            </button>
          )}
        </div>

        {/* SECTION 1: TEXT TO SPEECH */}
        <section className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5 sm:p-8 space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 bg-indigo-500 rounded-full"></span>
              Text-to-Speech Engine
            </h3>
            <div className="flex items-center gap-2">
              <label className="text-[10px] text-slate-400 font-bold uppercase">Voice:</label>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value as any)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-indigo-300 font-bold focus:outline-none"
              >
                <option value="Kore">Kore (Balanced)</option>
                <option value="Puck">Puck (Energetic)</option>
                <option value="Fenrir">Fenrir (Deep)</option>
                <option value="Aoede">Aoede (Clear)</option>
                <option value="System">System Native</option>
              </select>
            </div>
          </div>

          <textarea
            value={ttsInput}
            onChange={(e) => setTtsInput(e.target.value)}
            placeholder="Type text for speech synthesis..."
            className="w-full bg-slate-950/50 border border-slate-800 rounded-2xl p-4 sm:p-6 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[110px] resize-none text-slate-200"
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleTTS}
              disabled={isProcessing || !ttsInput.trim()}
              className="flex-1 py-4 bg-indigo-600 rounded-2xl font-black uppercase tracking-widest hover:bg-indigo-500 transition-all disabled:opacity-50 shadow-[0_0_20px_rgba(79,70,229,0.3)] text-white text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isProcessing ? '⏳' : '🔊'}</span>
              <span>{isProcessing ? 'Synthesizing...' : 'Speak Text'}</span>
            </button>
            {isPlayingAudio && (
              <button
                type="button"
                onClick={stopPlayback}
                className="px-6 py-4 bg-slate-800 hover:bg-slate-700 rounded-2xl font-black uppercase tracking-widest text-slate-300 text-xs transition-all cursor-pointer"
              >
                Mute
              </button>
            )}
          </div>
        </section>

        {/* SECTION 2: VOICE TRANSCRIPTION */}
        <section className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5 sm:p-8 space-y-5">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full"></span>
              Voice Transcription
            </h3>
            {isRecording && (
              <span className="text-[10px] text-red-400 font-black tracking-widest animate-pulse">
                REC ●
              </span>
            )}
          </div>
          <div className="min-h-[110px] bg-slate-950/50 rounded-2xl p-4 sm:p-6 border border-slate-800 text-sm text-slate-300 italic leading-relaxed">
            {isRecording ? "Listening to microphone... Speak clearly." : transcription || "Transcription results will appear here."}
          </div>
          <button
            type="button"
            onClick={isRecording ? stopTranscription : startTranscription}
            className={`w-full py-4 rounded-2xl flex items-center justify-center gap-2 font-black uppercase tracking-widest transition-all text-white text-xs cursor-pointer ${
              isRecording ? 'bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)] animate-pulse' : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            <span>{isRecording ? '⏹️' : '🎙️'}</span>
            <span>{isRecording ? 'Stop Recording & Transcribe' : 'Start Mic Transcription'}</span>
          </button>
        </section>

        {/* SECTION 3: LIVE DUPLEX CONVERSATION */}
        <section className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5 sm:p-8 space-y-5">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
              Live Conversation
            </h3>
            <span className="text-[10px] text-emerald-400 font-black tracking-widest uppercase">{liveStatus}</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Experience real-time, bidirectional voice interaction with low-latency audio streaming.
          </p>
          <button
            type="button"
            onClick={toggleLive}
            className={`w-full py-4 rounded-2xl flex items-center justify-center gap-2 font-black uppercase tracking-widest transition-all text-white text-xs cursor-pointer ${
              isLive ? 'bg-emerald-600 shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'bg-slate-800 hover:bg-slate-700'
            }`}
          >
            <span>{isLive ? '⏹️' : '⚡'}</span>
            <span>{isLive ? 'End Live Session' : 'Start Live Voice'}</span>
          </button>
        </section>
      </div>
    </div>
  );
};

export default AudioHub;
