import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBFBF8] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full bg-white border border-[#E4E2DA] rounded-xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#1C2520] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#57635B] mb-6 leading-relaxed">
              We hit an unexpected issue while loading this view. Please refresh or return to the resort catalog.
            </p>
            <button
              type="button"
              onClick={() => { window.location.hash = '/explore'; window.location.reload(); }}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E4D3B] hover:bg-[#163B2D] rounded-lg transition-colors cursor-pointer"
            >
              Return to Malabar Haven
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
