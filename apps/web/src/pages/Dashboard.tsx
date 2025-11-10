import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.js';
import { useMemo, useState } from 'react';

function formatTime(dt: string) {
  const d = new Date(dt);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function todayLocalYMD() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${da}`;
}

export default function Dashboard() {
  const [date, setDate] = useState(todayLocalYMD());
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['reservations', date],
    queryFn: async () => (await api.get(`/reservations?date=${date}`)).data,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTime, setEditTime] = useState('');
  const [editDate, setEditDate] = useState(date);

  const onEdit = (r: any) => {
    setEditingId(r.id);
    const d = new Date(r.startAt);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    setEditTime(`${hh}:${mm}`);
    setEditDate(r.startAt.slice(0, 10));
  };

  const saveEdit = useMutation({
    mutationFn: async ({ r, newStart }: { r: any; newStart: string }) => {
      const duration = new Date(r.endAt).getTime() - new Date(r.startAt).getTime();
      const end = new Date(new Date(newStart).getTime() + duration);
      const pad = (n: number) => String(n).padStart(2, '0');
      const endStr = `${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}T${pad(end.getHours())}:${pad(end.getMinutes())}:00`;
      return (await api.patch(`/reservations/${r.id}`, { startAt: newStart, endAt: endStr })).data;
    },
    onSuccess: () => {
      setEditingId(null);
      qc.invalidateQueries({ queryKey: ['reservations'] });
    },
    onError: (e: any) => alert(e?.response?.data?.message || 'No se pudo actualizar'),
  });

  const cancelRes = useMutation({
    mutationFn: async (id: string) => (await api.delete(`/reservations/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
    onError: (e: any) => alert(e?.response?.data?.message || 'No se pudo cancelar'),
  });

  const completeRes = useMutation({
    mutationFn: async (id: string) => (await api.patch(`/reservations/${id}/complete`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
    onError: (e: any) => alert(e?.response?.data?.message || 'No se pudo finalizar'),
  });

  const changeBy = (days: number) => {
    const d = new Date(date + 'T00:00:00');
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const da = String(d.getDate()).padStart(2, '0');
    setDate(`${y}-${m}-${da}`);
  };

  const total = (data || []).length;
  const [checkTime, setCheckTime] = useState('');
  const [checkSize, setCheckSize] = useState(2);
  const { data: avail } = useQuery({
    queryKey: ['availability', date, checkTime, checkSize],
    enabled: Boolean(checkTime),
    queryFn: async () => (await api.get(`/availability?date=${date}&time=${checkTime}&partySize=${checkSize}&durationMins=60`)).data,
  });

  return (
    <div className="grid gap-4">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Reservas</h2>
          <p className="text-sm text-gray-600">Fecha seleccionada: {date} • {total} reservas</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-primary" onClick={() => changeBy(-1)}>◀ Ayer</button>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
          <button className="btn-primary" onClick={() => setDate(todayLocalYMD())}>Hoy</button>
          <button className="btn-primary" onClick={() => changeBy(1)}>Mañana ▶</button>
        </div>
      </div>

      {isLoading ? (
        <p>Cargando…</p>
      ) : (
        <div className="grid gap-2">
          {(data || []).map((r: any) => {
            const now = Date.now();
            const live = new Date(r.startAt).getTime() <= now && new Date(r.endAt).getTime() > now && r.status === 'CONFIRMED';
            const statusClass = r.status === 'CANCELLED' ? 'status status-cancelled' : r.status === 'COMPLETED' ? 'status status-completed' : live ? 'status status-live' : 'status status-confirmed';
            const statusText = r.status === 'CANCELLED' ? 'Cancelada' : r.status === 'COMPLETED' ? 'Completada' : live ? 'En curso' : 'Confirmada';
            return (
            <div key={r.id} className="card p-3 grid gap-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-medium">Mesa {r.table?.number} • {r.customer?.name}</div>
                  <div className="text-sm text-gray-600 flex items-center gap-2">
                    <span>{formatTime(r.startAt)} – {formatTime(r.endAt)} • {r.partySize} pers.</span>
                    <span className={statusClass}>{statusText}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="btn-secondary" onClick={() => onEdit(r)}>Editar hora</button>
                  {r.status !== 'CANCELLED' && r.status !== 'COMPLETED' && (
                    <button className="btn-secondary" onClick={() => {
                      if (confirm('¿Finalizar esta reserva?')) completeRes.mutate(r.id);
                    }}>Finalizar</button>
                  )}
                  {r.status !== 'CANCELLED' && (
                    <button className="btn-danger" onClick={() => {
                      if (confirm('¿Cancelar esta reserva?')) cancelRes.mutate(r.id);
                    }}>Cancelar</button>
                  )}
                </div>
              </div>

              {editingId === r.id && (
                <div className="flex items-end gap-2 flex-wrap">
                  <label className="grid text-sm gap-1">
                    <span>Fecha</span>
                    <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="input" />
                  </label>
                  <label className="grid text-sm gap-1">
                    <span>Hora</span>
                    <input type="time" value={editTime} onChange={(e) => setEditTime(e.target.value)} className="input" />
                  </label>
                  <div className="flex gap-2 mb-1">
                    <button className="btn-primary" onClick={() => {
                      const newStart = `${editDate}T${editTime}:00`;
                      saveEdit.mutate({ r, newStart });
                    }}>Guardar</button>
                    <button className="btn-secondary" onClick={() => setEditingId(null)}>Cerrar</button>
                  </div>
                </div>
              )}
            </div>
          )})}
          {(!data || data.length === 0) && <p className="text-gray-600">Sin reservas para esta fecha.</p>}
        </div>
      )}

      <div className="rounded border bg-white p-3 grid gap-3">
        <div className="flex items-end gap-3 flex-wrap justify-between">
          <div className="font-medium">Disponibilidad rápida</div>
          <div className="flex gap-2 items-end">
            <label className="grid gap-1 text-sm">
              <span>Hora</span>
              <input type="time" value={checkTime} onChange={(e) => setCheckTime(e.target.value)} className="input" />
            </label>
            <label className="grid gap-1 text-sm">
              <span>Personas</span>
              <input type="number" value={checkSize} onChange={(e) => setCheckSize(Number(e.target.value || 1))} className="input w-24" />
            </label>
          </div>
        </div>
        {checkTime && (
          <div className="text-sm text-gray-600">{avail ? `${avail.available?.length || 0} mesas libres` : 'Consultando…'}</div>
        )}
        {checkTime && (
          <div className="flex flex-wrap gap-2">
            {(avail?.available || []).map((t: any) => (
              <span key={t.id} className="chip">Mesa {t.number} • {t.capacity}</span>
            ))}
            {avail && avail.available?.length === 0 && <span className="text-sm text-gray-600">Sin disponibilidad</span>}
          </div>
        )}
      </div>
    </div>
  );
}
