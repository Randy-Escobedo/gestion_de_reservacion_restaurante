import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';

export function useRealtime() {
  const qc = useQueryClient();

  useEffect(() => {
    const socket: Socket = io('/', {
      path: '/api/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 500,
      timeout: 10000,
    });

    const invalidate = () => {
      qc.invalidateQueries({ queryKey: ['reservations'] });
      qc.invalidateQueries({ queryKey: ['availability'] });
    };

    socket.on('reservation:new', invalidate);
    socket.on('reservation:update', invalidate);
    socket.on('reservation:cancel', invalidate);

    return () => {
      socket.off('reservation:new', invalidate);
      socket.off('reservation:update', invalidate);
      socket.off('reservation:cancel', invalidate);
      socket.close();
    };
  }, [qc]);
}
