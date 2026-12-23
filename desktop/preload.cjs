// preload mínimo — sem Node exposto (contextIsolation ligado)
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("clutchDesktop", {
  platform: process.platform,
  version: process.versions.electron,
});
