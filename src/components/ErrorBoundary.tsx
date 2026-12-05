import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Ocorreu um erro inesperado na aplicação.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#0e1014] text-[#f3f1ec] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#161920] border border-white/10 rounded-xl p-6 space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[#f3f1ec]">
              Algo deu errado
            </h1>
            <p className="text-sm text-[#a8a49c] leading-relaxed">
              Não foi possível concluir esta operação. Verifique sua conexão ou tente recarregar a página.
            </p>
            <div className="text-xs font-mono-tabular text-[#d97757] bg-[#0e1014] p-3 rounded-lg overflow-auto max-h-32">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-lg bg-[#c89d54] text-[#0e1014] font-semibold text-sm hover:bg-[#d8ae66] transition-colors cursor-pointer"
            >
              Recarregar Atelier Xadrez 3D
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
