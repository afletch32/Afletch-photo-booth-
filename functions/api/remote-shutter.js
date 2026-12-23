import { createRemoteShutterHandler } from "../../scripts/remote-shutter-api.mjs";

export function onRequest({ request, env }) {
  return createRemoteShutterHandler(env?.PHOTOS_BUCKET)(request);
}
