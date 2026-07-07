import { connect, type NatsConnection } from "nats";

let connectionPromise: Promise<NatsConnection> | null = null;

// Shared by publisher.ts and subscriber.ts so a service that both publishes
// and consumes events reuses a single NATS connection instead of opening
// two.
export function getNatsConnection(natsUrl: string): Promise<NatsConnection> {
  connectionPromise ??= connect({ servers: natsUrl });
  return connectionPromise;
}
