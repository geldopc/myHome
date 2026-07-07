import { JSONCodec, type Subscription } from "nats";
import type { ZodType } from "zod";
import { getNatsConnection } from "./client.js";

const jsonCodec = JSONCodec();

// Subscribes to `subject`, validating each message against `schema` before
// calling `handler`. A message that fails validation or whose handler
// throws is reported via `onError` and skipped — one bad or duplicate
// message must never take down the subscription loop.
export async function subscribeEvent<TPayload>(
  natsUrl: string,
  subject: string,
  schema: ZodType<TPayload>,
  handler: (payload: TPayload) => Promise<void>,
  onError: (error: unknown) => void = () => {},
): Promise<Subscription> {
  const nc = await getNatsConnection(natsUrl);
  const subscription = nc.subscribe(subject);

  void (async () => {
    for await (const message of subscription) {
      try {
        const payload = schema.parse(jsonCodec.decode(message.data));
        await handler(payload);
      } catch (error) {
        onError(error);
      }
    }
  })();

  return subscription;
}
