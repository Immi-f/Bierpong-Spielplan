import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminView } from './components/admin/AdminView';
import { BeamerView } from './components/beamer/BeamerView';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<AdminView />} />
        <Route path="/beamer" element={<BeamerView />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
