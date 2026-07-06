import { connect, JSONCodec, type NatsConnection } from "nats";
import type { ZodType } from "zod";

let connectionPromise: Promise<NatsConnection> | null = null;
const jsonCodec = JSONCodec();

function getConnection(natsUrl: string): Promise<NatsConnection> {
  connectionPromise ??= connect({ servers: natsUrl });
  return connectionPromise;
}

// Every publish validates against its schema before sending — a service
// must never publish a payload packages/events doesn't recognize as valid
// for that subject.
export async function publishEvent<TPayload>(
  natsUrl: string,
  subject: string,
  schema: ZodType<TPayload>,
  payload: TPayload,
): Promise<void> {
  const validated = schema.parse(payload);
  const nc = await getConnection(natsUrl);
  nc.publish(subject, jsonCodec.encode(validated));
}
