function timestampOf(settings) {
  const value = Date.parse(settings && settings.updatedAt);
  return Number.isFinite(value) ? value : 0;
}

export function mergeEventCaptureSettings(baseEvents, candidateEvents) {
  const candidates = new Map(
    (Array.isArray(candidateEvents) ? candidateEvents : [])
      .filter((event) => event && event.id && event.captureSettings)
      .map((event) => [event.id, event.captureSettings])
  );
  return (Array.isArray(baseEvents) ? baseEvents : []).map((event) => {
    if (!event || !event.id) return event;
    const candidate = candidates.get(event.id);
    if (!candidate) return event;
    if (!event.captureSettings || timestampOf(candidate) > timestampOf(event.captureSettings)) {
      return { ...event, captureSettings: candidate };
    }
    return event;
  });
}
