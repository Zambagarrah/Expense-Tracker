import { Component } from 'react';

/** Catches render errors so a single bad component can't blank the whole app. */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          <h2 className="h5">Something went wrong</h2>
          <p className="mb-3 small">{String(this.state.error?.message ?? this.state.error)}</p>
          <button type="button" className="btn btn-sm btn-danger" onClick={() => window.location.reload()}>
            Reload the app
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
