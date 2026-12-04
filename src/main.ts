import "@fontsource-variable/noto-sans-kr";
import "@fontsource/black-han-sans/400.css";
import "./styles.css";
import { registerSW } from "virtual:pwa-register";
import { initAudio } from "./lib/audio";
import { initSrs } from "./lib/srs";
import { start } from "./ui/app";

await Promise.all([initSrs(), initAudio().catch(() => undefined)]);
start();

// Offline support. Skipped inside the native app, which ships its files locally.
const native = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
if (!native) registerSW({ immediate: true });
