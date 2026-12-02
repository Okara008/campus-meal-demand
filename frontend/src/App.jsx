import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Overview from "./pages/Overview.jsx";
import Dataset from "./pages/Dataset.jsx";
import Analysis from "./pages/Analysis.jsx";
import Visualizations from "./pages/Visualizations.jsx";
import About from "./pages/About.jsx";
import Predict from "./pages/Predict.jsx";

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/dataset" element={<Dataset />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/visualizations" element={<Visualizations />} />
          <Route path="/predict" element={<Predict />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        Campus Meal Demand Analysis · Student project · Data is simulated practice data
      </footer>
    </>
  );
}
