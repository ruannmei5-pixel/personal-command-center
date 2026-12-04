import AppShell from "./app/AppShell.jsx";
import DataProvider from "./app/DataProvider.jsx";
import ErrorBoundary from "./components/feedback/ErrorBoundary.jsx";

// Application root. Everything else lives in app/ (shell, routing, data), components/ (shared UI)
// and features/ (pages). `startup` carries the result of the storage migration run in main.jsx.
function App({ startup }) {
  return (
    <ErrorBoundary fullScreen>
      <DataProvider>
        <AppShell startup={startup} />
      </DataProvider>
    </ErrorBoundary>
  );
}

export default App;
