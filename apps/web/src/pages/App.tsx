import { Link, Outlet, useLocation } from 'react-router-dom';
import { useRealtime } from '../hooks/useRealtime.js';

export default function App() {
  useRealtime();
  const { pathname } = useLocation();
  const active = (p: string) => (pathname === p ? 'text-white bg-white/10' : 'text-white/80 hover:text-white hover:bg-white/10');
  return (
    <div className="min-h-full app-bg">
      <header className="bg-gradient-to-r from-brand to-orange-500 shadow">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-white">Reservas Restaurante</h1>
          <nav className="flex gap-2 text-sm">
            <Link className={`px-3 py-2 rounded ${active('/')}`} to="/">Dashboard</Link>
            <Link className={`px-3 py-2 rounded ${active('/reservations/new')}`} to="/reservations/new">Nueva Reserva</Link>
            <Link className={`px-3 py-2 rounded ${active('/tables')}`} to="/tables">Mesas</Link>
            <Link className={`px-3 py-2 rounded ${active('/customers')}`} to="/customers">Clientes</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
