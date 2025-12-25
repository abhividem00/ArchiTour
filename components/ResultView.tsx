
import React, { useState, useEffect, useRef } from 'react';
import { LandmarkInfo } from '../types';
import { decode, decodeAudioData } from '../services/geminiService';

interface ResultViewProps {
  info: LandmarkInfo;
  onReset: () => void;
}

const ResultView: React.FC<ResultViewProps> = ({ info, onReset }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const playAudio = async () => {
    if (!info.audioBase64) return;
    
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const ctx = audioContextRef.current;
      const audioData = decode(info.audioBase64);
      const audioBuffer = await decodeAudioData(audioData, ctx, 24000, 1);
      
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => setIsPlaying(false);
      
      sourceRef.current = source;
      source.start();
      setIsPlaying(true);
    } catch (err) {
      console.error("Audio playback error:", err);
    }
  };

  useEffect(() => {
    return () => {
      sourceRef.current?.stop();
    };
  }, []);

  return (
    <div className="w-full max-w-2xl mx-auto px-4 pb-20 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="relative h-64 md:h-80 w-full rounded-3xl overflow-hidden shadow-2xl mb-8 group">
        <img 
          src={info.image || 'https://picsum.photos/800/600'} 
          className="w-full h-full object-cover transition duration-700 group-hover:scale-105" 
          alt={info.name} 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-60" />
        <div className="absolute bottom-6 left-6 right-6">
          <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow-md">{info.name}</h1>
          <p className="text-slate-200 flex items-center mt-1">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {info.location}
          </p>
        </div>
      </div>

      <div className="glass rounded-3xl p-6 md:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-sm font-semibold text-slate-400 uppercase tracking-widest">Guide Narration</span>
          </div>
          <button 
            onClick={playAudio}
            disabled={!info.audioBase64}
            className={`flex items-center space-x-2 px-6 py-3 rounded-full transition-all active:scale-95 ${isPlaying ? 'bg-red-500/20 text-red-400 border border-red-500/50' : 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/20'}`}
          >
            {isPlaying ? (
              <><svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg><span>Stop</span></>
            ) : (
              <><svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg><span>Listen</span></>
            )}
          </button>
        </div>

        <div className="prose prose-invert max-w-none">
          <p className="text-lg leading-relaxed text-slate-300 first-letter:text-5xl first-letter:font-bold first-letter:mr-3 first-letter:float-left first-letter:text-blue-400">
            {info.history}
          </p>
        </div>

        {info.sources.length > 0 && (
          <div className="pt-6 border-t border-slate-700">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">References & Search Results</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {info.sources.map((chunk: any, i) => (
                chunk.web && (
                  <a 
                    key={i} 
                    href={chunk.web.uri} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center p-3 bg-slate-800/50 rounded-xl hover:bg-slate-700/50 transition border border-slate-700/50 group"
                  >
                    <div className="bg-slate-700 p-2 rounded-lg mr-3 group-hover:bg-blue-900/40 transition">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400 group-hover:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </div>
                    <span className="text-sm text-slate-300 truncate font-medium">{chunk.web.title}</span>
                  </a>
                )
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-slate-900 to-transparent pointer-events-none">
        <button 
          onClick={onReset}
          className="pointer-events-auto mx-auto block px-8 py-3 bg-white text-slate-900 font-bold rounded-full shadow-2xl hover:bg-slate-100 transition transform active:scale-95"
        >
          New Exploration
        </button>
      </div>
    </div>
  );
};

export default ResultView;
