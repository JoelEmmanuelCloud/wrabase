import { Logger } from "@nestjs/common";
import { OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { SESSION_COOKIE_NAME, verifySession } from "../auth/session";
import { PORTAL_SESSION_COOKIE_NAME, verifyPortalSession } from "../auth/portal-session";

interface SocketContext {
  tenantId: string;
  tenantCustomerId?: string;
}

export type RealtimeEvent =
  | "case.stage_changed"
  | "case.sla_alert"
  | "dispatch.completed"
  | "putaway.mismatch"
  | "document.generated"
  | "notification.created";

@WebSocketGateway({
  cors: { origin: process.env.WEB_APP_URL ?? "http://localhost:3000", credentials: true },
  namespace: "/ws",
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket): void {
    try {
      const context = this.resolveContext(client);
      client.data.context = context;
      client.join(`tenant:${context.tenantId}`);
      if (context.tenantCustomerId) {
        client.join(`tenant:${context.tenantId}:customer:${context.tenantCustomerId}`);
      }
    } catch (error) {
      this.logger.warn(`Rejecting unauthenticated socket connection: ${(error as Error).message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(): void {
    // no per-disconnect bookkeeping needed; rooms are cleaned up by socket.io automatically
  }

  emitToTenant(tenantId: string, event: RealtimeEvent, payload: unknown): void {
    this.server.to(`tenant:${tenantId}`).emit(event, payload);
  }

  emitToCustomer(tenantId: string, tenantCustomerId: string, event: RealtimeEvent, payload: unknown): void {
    this.server.to(`tenant:${tenantId}:customer:${tenantCustomerId}`).emit(event, payload);
  }

  private resolveContext(client: Socket): SocketContext {
    const authToken = client.handshake.auth?.token as string | undefined;
    const cookieHeader = client.handshake.headers.cookie;
    const portalToken = this.extractCookie(cookieHeader, PORTAL_SESSION_COOKIE_NAME);
    if (portalToken) {
      const claims = verifyPortalSession(portalToken);
      return { tenantId: claims.tenantId, tenantCustomerId: claims.tenantCustomerId };
    }

    const token = this.extractCookie(cookieHeader, SESSION_COOKIE_NAME) ?? authToken;
    if (!token) {
      throw new Error("Missing session");
    }
    const claims = verifySession(token);
    return { tenantId: claims.tenantId };
  }

  private extractCookie(header: string | undefined, name: string): string | undefined {
    if (!header) {
      return undefined;
    }
    const match = header
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
  }
}
