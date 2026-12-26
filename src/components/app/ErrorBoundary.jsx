import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: String(error?.message || '') };
  }

  componentDidCatch(error, info) {
    console.error('RSR App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4f7fb] flex items-center justify-center p-4 font-khmer">
          <div className="bg-white rounded-3xl border border-[#e8edf5] shadow-lg max-w-md w-full p-7 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-[#053463]">មានបញ្ហាបច្ចេកទេសបន្តិចបន្តួច</h2>
            <p className="text-xs text-[#6b7280] leading-relaxed">
              ទិន្នន័យរបស់អ្នកមិនត្រូវបានបាត់បង់ទេ។ សូមចុចប៊ូតុងខាងក្រោមដើម្បីផ្ទុកទំព័រឡើងវិញ។
            </p>
            {this.state.message && (
              <p className="text-[10px] font-mono bg-slate-50 border border-slate-200 rounded-xl p-2 text-slate-500 break-all">
                {this.state.message}
              </p>
            )}
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#053463] hover:bg-[#0a4a8a] text-white text-xs sm:text-sm font-bold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ព្យាយាមម្ដងទៀត</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
