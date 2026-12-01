import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { NavigationHistory } from "./hooks/NavigationHistory";
import AppRoutes from "./routes/AppRoutes";
import "./index.css";
import "./styles/phase1.css";
import "./styles/ui-polish.css";
import "./styles/phase2.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><BrowserRouter><AuthProvider><NavigationHistory><AppRoutes /></NavigationHistory></AuthProvider></BrowserRouter></React.StrictMode>
);
