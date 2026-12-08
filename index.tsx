import React from 'react';
import ReactDOM from 'react-dom/client';
import { AIAssistant } from './App';
import ErrorBoundary from './components/ErrorBoundary';
import './index.css';
import { initAppVersionUpdater } from './utils/appVersionUpdater';

initAppVersionUpdater();

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}
const root = ReactDOM.createRoot(rootElement);
root.render(
    <ErrorBoundary>
      <AIAssistant />
    </ErrorBoundary>
);
