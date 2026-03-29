import type { AppMode } from "../types";

interface ModeSelectorProps {
  onSelectMode: (mode: AppMode) => void;
}

export function ModeSelector({ onSelectMode }: ModeSelectorProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full bg-slate-900 p-8">
      <h1 className="text-4xl font-bold gradient-text mb-2">VAANI</h1>
      <p className="text-slate-400 mb-12 text-center">Voice-Activated AI Assistant</p>

      <h2 className="text-xl text-slate-300 mb-8">Choose your mode</h2>

      <div className="flex flex-col md:flex-row gap-6 w-full max-w-2xl">
        {/* Local Mode Card */}
        <button
          onClick={() => onSelectMode("local")}
          className="flex-1 glass rounded-xl p-6 hover:bg-slate-700/50 transition-all duration-300 border border-slate-600 hover:border-emerald-500 group text-left"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/30 transition-colors">
              <svg className="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors">
                Local Mode
              </h3>
              <span className="text-xs text-emerald-400 font-medium">Privacy First</span>
            </div>
          </div>

          <p className="text-slate-400 text-sm mb-4">
            All processing happens on your device. Your data never leaves your computer.
          </p>

          <ul className="text-sm text-slate-500 space-y-2">
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              100% private - no data sent anywhere
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Works offline
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              Requires Ollama installed
            </li>
          </ul>

          <div className="mt-4 pt-4 border-t border-slate-700">
            <span className="text-xs text-slate-500">Powered by Ollama</span>
          </div>
        </button>

        {/* Cloud Mode Card */}
        <button
          onClick={() => onSelectMode("cloud")}
          className="flex-1 glass rounded-xl p-6 hover:bg-slate-700/50 transition-all duration-300 border border-slate-600 hover:border-blue-500 group text-left"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center group-hover:bg-blue-500/30 transition-colors">
              <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-200 group-hover:text-blue-400 transition-colors">
                Cloud Mode
              </h3>
              <span className="text-xs text-blue-400 font-medium">Easy Setup</span>
            </div>
          </div>

          <p className="text-slate-400 text-sm mb-4">
            Use powerful cloud AI models. No local setup required, just start using instantly.
          </p>

          <ul className="text-sm text-slate-500 space-y-2">
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              No installation needed
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Faster responses
            </li>
            <li className="flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Access to latest models
            </li>
          </ul>

          <div className="mt-4 pt-4 border-t border-slate-700">
            <span className="text-xs text-slate-500">Powered by Gemini 3 Flash via OpenRouter</span>
          </div>
        </button>
      </div>

      <p className="text-slate-500 text-xs mt-8 text-center">
        You can change this setting later in the app settings.
      </p>
    </div>
  );
}
