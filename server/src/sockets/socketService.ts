import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { AuthUserPayload } from '../middlewares/authMiddleware';

let ioInstance: SocketServer | null = null;

export function initSocket(io: SocketServer): void {
  ioInstance = io;

  io.use((socket: Socket, next) => {
    const rawToken =
      (socket.handshake.auth?.token as string | undefined) ||
      socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (!rawToken) {
      next(new Error('Authentication token missing'));
      return;
    }

    try {
      const decoded = jwt.verify(rawToken, env.JWT_ACCESS_SECRET) as AuthUserPayload;
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error('Invalid or expired access token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as AuthUserPayload | undefined;
    if (user) {
      void socket.join(`user:${user.userId}`);
      if (user.role === 'admin') {
        void socket.join('role:admin');
      }
      logger.debug({ socketId: socket.id, userId: user.userId, role: user.role }, 'Socket connected');
    }

    socket.on('disconnect', () => {
      logger.debug({ socketId: socket.id }, 'Socket disconnected');
    });
  });
}

export interface BookingSocketPayload {
  booking: unknown;
  customerId?: string | null;
  designerId?: string | null;
}

export function emitBookingEvent(
  event: 'booking:created' | 'booking:status_updated',
  payload: BookingSocketPayload
): void {
  if (!ioInstance) return;

  const rooms = new Set<string>(['role:admin']);
  if (payload.customerId) rooms.add(`user:${payload.customerId}`);
  if (payload.designerId) rooms.add(`user:${payload.designerId}`);

  ioInstance.to(Array.from(rooms)).emit(event, {
    event,
    booking: payload.booking,
    timestamp: new Date().toISOString(),
  });
}

