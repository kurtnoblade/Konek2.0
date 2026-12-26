import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something went wrong loading this page.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-6 text-center text-[#F4F4F5]">
          <div className="max-w-md rounded-2xl border border-white/[0.1] bg-[#111114] p-8">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Unable to load page
            </h1>
            <p className="mt-3 text-sm text-[#A1A1AA]">
              Please refresh the page to reconnect and view the latest Konek links.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-lg bg-[#F4F4F5] px-5 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B]"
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
