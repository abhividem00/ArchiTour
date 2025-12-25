
import React, { useState } from 'react';
import { AppState, LandmarkInfo } from './types';
import { identifyLandmark, fetchLandmarkHistory, generateNarration } from './services/geminiService';
import CameraView from './components/CameraView';
import ResultView from './components/ResultView';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.IDLE);
  const [landmarkInfo, setLandmarkInfo] = useState<LandmarkInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState<string>('');

  const handleCapture = async (base64: string) => {
    setState(AppState.ANALYZING);
    setError(null);
    try {
      setLoadingStep('Identifying Landmark...');
      const basic = await identifyLandmark(base64);
      
      setLoadingStep(`Searching for ${basic.name} history...`);
      const detailed = await fetchLandmarkHistory(basic.name);
      
      setLoadingStep('Generating narration...');
      const audio = await generateNarration(detailed.text || '');
      
      setLandmarkInfo({
        name: basic.name,
        location: basic.location,
        history: detailed.text || 'No history found.',
        sources: detailed.sources,
        audioBase64: audio,
        image: `data:image/jpeg;base64,${base64}`
      });
      setState(AppState.RESULT);
    } catch (err) {
      console.error(err);
      setError('An error occurred while analyzing the image. Please try again.');
      setState(AppState.ERROR);
    }
  };

  const renderContent = () => {
    switch (state) {
      case AppState.IDLE:
        return (
          <div className="flex flex-col items-center justify-center min-h-[80vh] px-6 text-center animate-in fade-in zoom-in duration-700">
            <div className="mb-8 p-4 bg-blue-600/10 rounded-full">
              <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-600/50">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
            </div>
            <h1 className="text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              ArchiTour
            </h1>
            <p className="text-slate-400 text-lg max-w-md mb-12">
              Discover the soul of cities. Aim your camera at any landmark to unveil its history with narrated AI guides.
            </p>
            <div className="space-y-4 w-full max-w-xs">
              <button 
                onClick={() => setState(AppState.CAPTURING)}
                className="w-full py-4 bg-white text-slate-900 font-bold rounded-2xl shadow-xl shadow-white/10 hover:bg-slate-100 transition active:scale-95"
              >
                Start Exploration
              </button>
              <label className="w-full py-4 bg-slate-800 border border-slate-700 text-white font-semibold rounded-2xl flex items-center justify-center cursor-pointer hover:bg-slate-700 transition active:scale-95">
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        const base64 = (reader.result as string).split(',')[1];
                        handleCapture(base64);
                      };
                      reader.readAsDataURL(file);
                    }
                  }} 
                />
                Upload Photo
              </label>
            </div>
          </div>
        );

      case AppState.CAPTURING:
        return (
          <CameraView 
            onCapture={handleCapture} 
            onClose={() => setState(AppState.IDLE)} 
          />
        );

      case AppState.ANALYZING:
        return (
          <div className="flex flex-col items-center justify-center min-h-[80vh] space-y-8 animate-in fade-in duration-500">
            <div className="relative">
              <div className="w-32 h-32 border-4 border-blue-500/20 rounded-full" />
              <div className="absolute inset-0 border-t-4 border-blue-500 rounded-full animate-spin" />
              <div className="absolute inset-4 bg-blue-600/10 rounded-full animate-pulse-slow flex items-center justify-center">
                <svg className="w-8 h-8 text-blue-500" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12,2A10,10,0,1,0,22,12,10,10,0,0,0,12,2Zm1,14.5a1,1,0,0,1-2,0v-4a1,1,0,0,1,2,0Zm-1-7a1.5,1.5,0,1,1,1.5-1.5A1.5,1.5,0,0,1,12,9.5Z" />
                </svg>
              </div>
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">Analyzing Landmark</h2>
              <p className="text-slate-500 italic animate-pulse">{loadingStep}</p>
            </div>
          </div>
        );

      case AppState.RESULT:
        return landmarkInfo ? (
          <ResultView info={landmarkInfo} onReset={() => setState(AppState.IDLE)} />
        ) : null;

      case AppState.ERROR:
        return (
          <div className="flex flex-col items-center justify-center min-h-[80vh] px-6 text-center">
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold mb-2">Whoops!</h2>
            <p className="text-slate-400 mb-8">{error}</p>
            <button 
              onClick={() => setState(AppState.IDLE)}
              className="px-8 py-3 bg-white text-slate-900 font-bold rounded-2xl hover:bg-slate-100 transition"
            >
              Try Again
            </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] selection:bg-blue-500/30">
      <nav className="fixed top-0 w-full z-40 bg-slate-900/50 backdrop-blur-md border-b border-white/5 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-600/30">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </div>
          <span className="font-bold text-lg tracking-tight">ArchiTour</span>
        </div>
        <div className="hidden sm:flex items-center space-x-1 text-xs font-semibold text-slate-400 uppercase tracking-widest">
          <span>Powered by</span>
          <span className="text-blue-400">Gemini AI</span>
        </div>
      </nav>
      
      <main className="pt-24 pb-12">
        {renderContent()}
      </main>

      {state === AppState.IDLE && (
        <footer className="py-12 px-6 border-t border-white/5 text-center text-slate-500 text-sm">
          <p>© 2024 ArchiTour. All landmarks identified in real-time.</p>
        </footer>
      )}
    </div>
  );
};

export default App;
