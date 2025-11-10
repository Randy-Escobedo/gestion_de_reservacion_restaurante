import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { useState } from 'react';

export default function Customers() {
  const [q, setQ] = useState('');
  const { data } = useQuery({ queryKey: ['customers', q], queryFn: async () => (await api.get(`/customers${q ? `?query=${encodeURIComponent(q)}` : ''}`)).data });
  return (
    <div className="grid gap-4">
      <h2 className="text-lg font-semibold">Clientes</h2>
      <input value={q} onChange={e => setQ(e.target.value)} className="input" placeholder="Buscar por nombre o email" />
      <div className="grid gap-2">
        {(data || []).map((c: any) => (
          <div key={c.id} className="rounded border bg-white p-3">
            <div className="font-medium">{c.name}</div>
            <div className="text-sm text-gray-600">{c.email} {c.phone && `• ${c.phone}`}</div>
          </div>
        ))}
        {(!data || data.length === 0) && <p className="text-gray-600">Sin clientes.</p>}
      </div>
    </div>
  );
}

