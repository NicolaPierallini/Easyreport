import React from 'react';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import PlanningBudget from './pages/PlanningBudget'; // Importa la nuova pagina

function App() {
  return (
    <Router>
      <div style={{ padding: '20px' }}>
        <h1>Benvenuto nell'App CPM</h1>
        <p>Questa è la landing page iniziale.</p>
        {/* Aggiungi link alla nuova sezione */}
        <Link to="/planning-budget" style={{ textDecoration: 'none', color: 'blue' }}>
          <button style={{ padding: '10px', backgroundColor: '#1976d2', color: 'white', border: 'none', borderRadius: '4px' }}>
            Accedi a Planning & Budget
          </button>
        </Link>
      </div>
      <Routes>
        <Route path="/planning-budget" element={<PlanningBudget />} />
        {/* Aggiungi altre route se necessario */}
      </Routes>
    </Router>
  );
}

export default App;