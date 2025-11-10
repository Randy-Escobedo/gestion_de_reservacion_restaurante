import { useForm } from 'react-hook-form';
import { useEffect } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client.js';

const schema = z.object({
  tableId: z.string().min(1),
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().optional(),
  date: z.string(),
  time: z.string(),
  durationMins: z.coerce.number().min(30).max(180).default(60),
  partySize: z.coerce.number().min(1),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function NewReservation() {
  const qc = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data: tables } = useQuery({ queryKey: ['tables'], queryFn: async () => (await api.get('/tables')).data });

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { date: today, durationMins: 60, partySize: 2 },
  });

  const date = watch('date');
  const time = watch('time');
  const partySize = watch('partySize');
  const duration = watch('durationMins');

  // Disponibilidad basada en API (simple)
  const { data: avail, isFetching: isFetchingAvail } = useQuery({
    queryKey: ['availability', date, time, partySize, duration],
    enabled: Boolean(date && time && partySize),
    queryFn: async () => (await api.get(`/availability?date=${date}&time=${time}&partySize=${partySize}&durationMins=${duration}`)).data,
  });

  // Reservas del día para marcar ocupadas en el select (defensa extra)
  const { data: dayRes } = useQuery({
    queryKey: ['reservations', date],
    enabled: Boolean(date),
    queryFn: async () => (await api.get(`/reservations?date=${date}`)).data,
  });

  const occupiedIds = (() => {
    if (!date || !time) return new Set<string>();
    const start = new Date(`${date}T${time}:00`).getTime();
    const end = start + Number(duration || 60) * 60000;
    const overlaps = (s: string, e: string) => new Date(s).getTime() < end && new Date(e).getTime() > start;
    const ids = new Set<string>();
    (dayRes || [])
      .filter((r: any) => r.status !== 'CANCELLED')
      .forEach((r: any) => { if (overlaps(r.startAt, r.endAt)) ids.add(r.tableId); });
    return ids;
  })();

  // Limpiar mesa si deja de estar disponible/queda ocupada al cambiar filtro
  useEffect(() => {
    const current = (watch('tableId') as unknown as string) || '';
    const ids = (avail?.available || []).map((t: any) => t.id);
    if ((current && ids.length && !ids.includes(current)) || occupiedIds.has(current)) {
      setValue('tableId', '');
    }
  }, [avail?.available?.length, occupiedIds.size, date, time, partySize]);

  const mutation = useMutation({
    mutationFn: async (payload: any) => (await api.post('/reservations', payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['availability'] });
      qc.invalidateQueries({ queryKey: ['reservations'] });
      setValue('tableId', '');
      alert('Reserva creada');
    },
    onError: (e: any) => alert(e?.response?.data?.message || 'Error al crear'),
  });

  const onSubmit = (data: FormData) => {
    const startLocal = `${data.date}T${data.time}:00`;
    const endMs = new Date(startLocal).getTime() + data.durationMins * 60000;
    const endLocal = new Date(endMs);
    const pad = (n: number) => String(n).padStart(2, '0');
    const endLocalStr = `${endLocal.getFullYear()}-${pad(endLocal.getMonth() + 1)}-${pad(endLocal.getDate())}T${pad(endLocal.getHours())}:${pad(endLocal.getMinutes())}:00`;

    return mutation.mutate({
      tableId: data.tableId,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      customerPhone: data.customerPhone,
      startAt: startLocal,
      endAt: endLocalStr,
      partySize: data.partySize,
      notes: data.notes,
    });
  };

  const selectedTable = ((avail?.available || tables) || []).find((t: any) => t.id === watch('tableId'));

  return (
    <div className="grid gap-6 lg:grid-cols-3 max-w-6xl">
      <div className="lg:col-span-2">
        <div className="glass-card p-6 shadow-lg">
          <h2 className="text-2xl font-semibold mb-2">Nueva reserva</h2>
          <p className="text-sm text-gray-600 mb-4">Completa los datos y elige una mesa disponible.</p>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5">
            <div>
              <div className="section-title mb-2">Datos del cliente</div>
              <div className="grid gap-4">
                <label className="grid gap-1">
                  <span className="text-sm">Cliente</span>
                  <input {...register('customerName')} className="input input-filled" placeholder="Nombre" />
                  {errors.customerName && <span className="text-red-600 text-sm">Nombre requerido</span>}
                </label>

                <label className="grid gap-1">
                  <span className="text-sm">Email</span>
                  <input {...register('customerEmail')} className="input input-filled" placeholder="cliente@email.com" />
                  {errors.customerEmail && <span className="text-red-600 text-sm">Email inválido</span>}
                </label>
              </div>
            </div>

            <div className="divider" />

            <div>
              <div className="section-title mb-2">Detalles de la reserva</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="grid gap-1">
                  <span className="text-sm">Fecha</span>
                  <input type="date" {...register('date')} className="input input-filled" />
                </label>
                <label className="grid gap-1">
                  <span className="text-sm">Hora</span>
                  <input type="time" {...register('time')} className="input input-filled" />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <label className="grid gap-1">
                  <span className="text-sm">Duración (min)</span>
                  <input type="number" {...register('durationMins', { valueAsNumber: true })} className="input input-filled" />
                </label>
                <label className="grid gap-1">
                  <span className="text-sm">Personas</span>
                  <input type="number" {...register('partySize', { valueAsNumber: true })} className="input input-filled" />
                </label>
              </div>
            </div>

            <div>
              <div className="section-title mb-2">Selecciona mesa</div>
              <label className="grid gap-1">
                <span className="text-sm">Mesa</span>
                <select {...register('tableId')} className="input input-filled">
                  <option value="">Selecciona…</option>
                  {(tables || []).map((t: any) => {
                    const ids = (avail?.available || []).map((x: any) => x.id);
                    const isApiFree = ids.includes(t.id);
                    const isOccupied = occupiedIds.has(t.id);
                    const disabled = !isApiFree || isOccupied || Number(partySize || 1) > t.capacity;
                    return (
                      <option key={t.id} value={t.id} disabled={disabled}>
                        Mesa {t.number} • {t.capacity}p {disabled ? '(ocupada)' : ''}
                      </option>
                    );
                  })}
                </select>
              </label>

              {date && time && partySize ? (
                <div className="card p-4 border-brand/20">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">Disponibilidad</div>
                    <div className="text-sm text-gray-600">{isFetchingAvail ? 'Consultando…' : `${avail?.available?.length || 0} mesas libres`}</div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {((avail?.available || []).filter((t: any) => !occupiedIds.has(t.id))).map((t: any) => (
                      <button
                        type="button"
                        key={t.id}
                        className={`chip ${watch('tableId') === t.id ? 'chip-active' : ''}`}
                        onClick={() => setValue('tableId', t.id, { shouldValidate: true })}
                      >
                        Mesa {t.number} • {t.capacity}
                      </button>
                    ))}
                    {avail && ((avail.available?.length || 0) - Array.from(occupiedIds).filter(id => (avail.available || []).some((t:any)=>t.id===id)).length) === 0 && (
                      <span className="text-sm text-gray-600">No hay mesas libres para ese horario.</span>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <div>
              <div className="section-title mb-2">Notas</div>
              <label className="grid gap-1">
                <span className="text-sm">Notas</span>
                <input {...register('notes')} className="input input-filled" placeholder="Opcional" />
              </label>
            </div>

            <button disabled={isSubmitting} className="btn-primary h-12 w-full flex items-center justify-center gap-2">
              {isSubmitting && <span className="spinner" />}<span>{isSubmitting ? 'Creando…' : 'Crear reserva'}</span>
            </button>
          </form>
        </div>
      </div>
      <aside className="space-y-4">
        <div className="glass-card p-4">
          <div className="font-semibold mb-2">Resumen</div>
          <div className="text-sm text-gray-700 grid gap-1">
            <div><span className="text-gray-500">Fecha:</span> {date || '—'}</div>
            <div><span className="text-gray-500">Hora:</span> {time || '—'}</div>
            <div><span className="text-gray-500">Duración:</span> {watch('durationMins')} min</div>
            <div><span className="text-gray-500">Personas:</span> {partySize || '—'}</div>
            <div><span className="text-gray-500">Mesa:</span> {selectedTable ? `Mesa ${selectedTable.number}` : '—'}</div>
          </div>
        </div>
        <div className="glass-card p-4">
          <div className="font-semibold mb-2">Consejos</div>
          <ul className="text-sm text-gray-600 list-disc pl-5 space-y-1">
            <li>Elige mesas con capacidad cercana al grupo para optimizar ocupación.</li>
            <li>Usa “Finalizar” para liberar mesas si los clientes se van antes.</li>
            <li>Duración máxima: 180 minutos.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
