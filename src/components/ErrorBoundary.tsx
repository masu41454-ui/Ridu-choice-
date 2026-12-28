import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'অপ্রত্যাশিত ত্রুটি ঘটেছে।',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <h1 className="text-xl font-bold text-slate-900 mb-2">
              সাময়িক সমস্যা হয়েছে
            </h1>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              পেজটি লোড করতে গিয়ে একটি ত্রুটি ঘটেছে। অনুগ্রহ করে পেজটি রিলোড করুন।
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#047857] text-white text-sm font-medium rounded-lg hover:bg-[#065F46] transition-colors"
            >
              পেজ রিলোড করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
