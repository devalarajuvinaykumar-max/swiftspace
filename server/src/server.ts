import http from "node:http";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import mongoSanitize from "express-mongo-sanitize";
import { Server as SocketServer } from "socket.io";
import pinoHttp from "pino-http";
import { env, allowedOrigins } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { errorHandler } from "./middlewares/errorHandler";
import { logger } from "./utils/logger";
import { AppError } from "./utils/AppError";
import authRoutes from "./routes/authRoutes";
import designerRoutes from "./routes/designerRoutes";
import adminDesignerRoutes from "./routes/adminDesignerRoutes";
import rateCardRoutes from "./routes/rateCardRoutes";
import bookingRoutes from "./routes/bookingRoutes";
import adminBookingRoutes from "./routes/adminBookingRoutes";
import { initSocket } from "./sockets/socketService";

const corsOrigin = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
): void => {
  if (!origin) {
    callback(null, true);
    return;
  }
  const normalized = origin.trim().replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized)) {
    callback(null, true);
    return;
  }
  callback(new AppError(`Origin ${origin} not allowed by CORS`, 403, 'CORS_NOT_ALLOWED'));
};

const app = express();
const httpServer = http.createServer(app);
const io = new SocketServer(httpServer, {
  cors: { origin: corsOrigin, credentials: true },
});

app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
const sanitizeObject = (obj: unknown): void => {
  if (!obj || typeof obj !== 'object') return;
  for (const key of Object.keys(obj as Record<string, unknown>)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete (obj as Record<string, unknown>)[key];
    } else {
      sanitizeObject((obj as Record<string, unknown>)[key]);
    }
  }
};

app.use((req, _res, next) => {
  sanitizeObject(req.body);
  try {
    sanitizeObject(req.query);
  } catch {
    // Express 5 getter-only query
  }
  next();
});
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/designers', designerRoutes);
app.use('/api/v1/admin/designers', adminDesignerRoutes);
app.use('/api/v1/rate-cards', rateCardRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/admin/bookings', adminBookingRoutes);
app.use(pinoHttp({ logger }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);

app.get("/api/v1/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: "SwiftSpace API",
    timestamp: new Date().toISOString(),
  });
});

app.use((_req: Request, _res: Response, next: NextFunction) => {
  next(new AppError("Route not found", 404, "NOT_FOUND"));
});

app.use(errorHandler);

initSocket(io);

async function start(): Promise<void> {
  try {
    await connectDatabase();
    httpServer.listen(env.PORT, () => {
      logger.info({ port: env.PORT }, "SwiftSpace server listening");
    });
  } catch (error) {
    logger.error({ err: error }, "Failed to start SwiftSpace server");
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "Shutting down SwiftSpace server");
  io.close();
  httpServer.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

void start();

export { app, httpServer, io };
