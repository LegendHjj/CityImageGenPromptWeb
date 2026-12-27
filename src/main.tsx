import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app/App";
import { Provider } from "./app/Store";
import "@fontsource-variable/inter";
import "./styles.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {/* Search and filters are URL-controlled. Commit each change before the next input. */}
    <BrowserRouter basename={import.meta.env.BASE_URL} useTransitions={false}>
      <Provider>
        <App />
      </Provider>
    </BrowserRouter>
  </React.StrictMode>,
);
