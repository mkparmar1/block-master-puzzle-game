import { Component, ErrorInfo, ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  declare props: Readonly<{ children: ReactNode }>;
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            width: '100%',
            background: '#0C0518',
            color: '#F8FAFC',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          <h1 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '8px', color: '#FACC15' }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: '14px', color: '#CBD5E1', marginBottom: '20px', maxWidth: '300px' }}>
            The screen hit an unexpected error. Tap below to reload cleanly.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              background: '#FACC15',
              color: '#0C0518',
              fontWeight: 800,
              fontSize: '14px',
              padding: '12px 24px',
              borderRadius: '14px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Reload Game
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
