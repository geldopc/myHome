import { JSONCodec } from "nats";
import type { ZodType } from "zod";
import { getNatsConnection } from "./client.js";

const jsonCodec = JSONCodec();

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
  const nc = await getNatsConnection(natsUrl);
  nc.publish(subject, jsonCodec.encode(validated));
}
