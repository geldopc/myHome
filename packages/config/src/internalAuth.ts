import { createHmac, timingSafeEqual } from "node:crypto";

const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

type SignaturePayloadInput = {
  timestamp: string;
  method: string;
  path: string;
  body: string;
};

function buildSignaturePayload({ timestamp, method, path, body }: SignaturePayloadInput): string {
  return `${timestamp}.${method.toUpperCase()}.${path}.${body}`;
}

function signInternalRequest(secret: string, input: SignaturePayloadInput): string {
  const payload = buildSignaturePayload(input);
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function verifyInternalSignature(
  secret: string,
  input: SignaturePayloadInput & { signature: string },
): boolean {
  const timestampMs = Number(input.timestamp);

  if (!Number.isFinite(timestampMs)) {
    return false;
  }

  if (Math.abs(Date.now() - timestampMs) > MAX_CLOCK_SKEW_MS) {
    return false;
  }

  const expectedSignature = signInternalRequest(secret, input);
  const expectedBuffer = Buffer.from(expectedSignature, "hex");
  const actualBuffer = Buffer.from(input.signature, "hex");

  if (expectedBuffer.length !== actualBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, actualBuffer);
}

const INTERNAL_SIGNATURE_HEADER = "x-internal-signature";
const INTERNAL_TIMESTAMP_HEADER = "x-internal-timestamp";

export {
  buildSignaturePayload,
  INTERNAL_SIGNATURE_HEADER,
  INTERNAL_TIMESTAMP_HEADER,
  MAX_CLOCK_SKEW_MS,
  signInternalRequest,
  verifyInternalSignature,
};
