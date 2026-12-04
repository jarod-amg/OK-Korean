import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Change appId to a reverse domain you own before the first store upload; it can't change after that.
  appId: "app.okkorean.mobile",
  appName: "OK Korean",
  webDir: "dist",
  ios: { contentInset: "never" },
};

export default config;
