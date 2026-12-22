import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected rendering error',
    };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6 text-center text-slate-100">
          <div className="max-w-md rounded-2xl border border-blunder/40 bg-surface p-6 shadow-card">
            <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-blunder" />
            <h1 className="text-lg font-bold">Something went wrong</h1>
            <p className="mt-2 text-xs text-slate-400">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold px-4 py-2 text-sm font-bold text-slate-950"
            >
              <RotateCcw className="h-4 w-4" />
              Reload MoveGrades
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
