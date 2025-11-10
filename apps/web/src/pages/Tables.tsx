import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { useState } from 'react';

export default function Tables() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['tables'], queryFn: async () => (await api.get('/tables')).data });

  const [form, setForm] = useState({ number: '', capacity: '', location: '' });
  const create = useMutation({
    mutationFn: async () => (await api.post('/tables', { number: Number(form.number), capacity: Number(form.capacity), location: form.location || undefined })).data,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tables'] }); setForm({ number: '', capacity: '', location: '' }); },
  });

  return (
    <div className="grid gap-4">
      <h2 className="text-lg font-semibold">Mesas</h2>
      <div className="flex gap-2">
        <input className="input w-24" placeholder="#" value={form.number} onChange={e => setForm(v => ({ ...v, number: e.target.value }))} />
        <input className="input w-32" placeholder="Capacidad" value={form.capacity} onChange={e => setForm(v => ({ ...v, capacity: e.target.value }))} />
        <input className="input" placeholder="Ubicación (opcional)" value={form.location} onChange={e => setForm(v => ({ ...v, location: e.target.value }))} />
        <button className="btn-primary" onClick={() => create.mutate()}>Agregar</button>
      </div>
      <div className="grid gap-2">
        {(data || []).map((t: any) => (
          <div key={t.id} className="rounded border bg-white p-3 flex justify-between">
            <div>Mesa {t.number} • {t.capacity} pers. {t.location && <span className="text-gray-500">({t.location})</span>}</div>
          </div>
        ))}
        {(!data || data.length === 0) && <p className="text-gray-600">No hay mesas.</p>}
      </div>
    </div>
  );
}

