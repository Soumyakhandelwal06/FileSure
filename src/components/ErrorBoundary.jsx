import { Component } from 'react';
import ErrorState from './ErrorState.jsx';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while rendering the app.',
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 px-4 py-16">
          <div className="mx-auto max-w-xl">
            <ErrorState
              title="Something went wrong"
              message={this.state.message}
              actionLabel="Reload page"
              onAction={this.handleReload}
            />
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
