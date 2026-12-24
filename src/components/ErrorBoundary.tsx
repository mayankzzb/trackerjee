import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Uncaught app error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0C0D0E] text-[#ECEFF4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#131518] border border-[#3B4252] p-6 v4-shell-shadow">
            <h1 className="font-display text-lg font-extrabold text-white">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs text-[#8C96A5] leading-relaxed">
              Your tracker encountered an unexpected error. Refresh the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#FF5A36] hover:bg-[#FF6B4A] transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
