const EXTERNAL_CAMERA = /\b(usb|external|continuity|capture card|webcam)\b/i;
const BUILT_IN_CAMERA = /\b(facetime|built[ -]?in|integrated|front camera|back camera|ipad camera|iphone camera)\b/i;

export function describeCameraDevice(label = "") {
  const name = String(label || "").trim();
  if (!name) return { name: "Camera detected", type: "Camera" };
  if (EXTERNAL_CAMERA.test(name)) return { name, type: "External camera" };
  if (BUILT_IN_CAMERA.test(name)) return { name, type: "Built-in camera" };
  return { name, type: "Camera" };
}
