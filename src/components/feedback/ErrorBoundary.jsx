import { Component } from "react";
import ErrorState from "./ErrorState.jsx";

// Catches render errors so one broken page cannot blank the whole app.
// `resetKey` (the current route id) clears the error when the user navigates elsewhere.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Render error:", error, info?.componentStack);
  }

  componentDidUpdate(previous) {
    if (this.state.error && previous.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    const { fullScreen } = this.props;
    const body = (
      <ErrorState
        title="Halaman ini gagal ditampilkan"
        message={this.state.error?.message || "Kesalahan tidak diketahui."}
        onRetry={fullScreen ? () => window.location.reload() : () => this.setState({ error: null })}
        retryLabel={fullScreen ? "Muat ulang aplikasi" : "Coba lagi"}
      />
    );
    return fullScreen ? <div className="fatal-screen">{body}</div> : body;
  }
}
