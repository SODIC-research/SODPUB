import { Component, Suspense, type ReactNode } from 'react';

type Props = { title: string; loading: string; error: string; children: ReactNode };

/** Local loading/failure presentation; never retries requests, reloads the page or restores input. */
export default class WorkbenchModuleBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    const { title, loading, error, children } = this.props;
    if (this.state.failed) return <p className="muted" role="alert"><strong>{title}.</strong> {error}</p>;
    return <Suspense fallback={<p className="muted" role="status"><strong>{title}.</strong> {loading}</p>}>
      {children}
    </Suspense>;
  }
}
