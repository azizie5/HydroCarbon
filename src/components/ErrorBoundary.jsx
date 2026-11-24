import React, { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * ErrorBoundary (Class Component)
 * Menangkap kegagalan rendering React pada bagian tertentu agar tidak merusak seluruh halaman.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary tertangkap:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        if (typeof this.props.fallback === 'function') {
          return this.props.fallback(this.state.error, this.handleReset);
        }
        return this.props.fallback;
      }

      return (
        <div className="p-8 m-4 bg-amber-50/90 border border-amber-200 rounded-2xl text-stone-800 text-center shadow-sm">
          <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3 text-amber-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-stone-800 mb-1">
            Terjadi Kendala pada Bagian Ini
          </h3>
          <p className="text-sm text-stone-600 mb-4 max-w-md mx-auto">
            {this.props.errorMessage ||
              'Bagian ini mengalami kendala teknis dan tidak dapat dimuat dengan sempurna.'}
          </p>
          <button
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Coba Muat Ulang
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
