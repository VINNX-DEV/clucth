/* Clutch — app desktop (Electron)
 * Shell fino que carrega o app web. A URL pode ser apontada via
 * CLUTCH_APP_URL (padrão: http://localhost:3000 para dev).
 */
const { app, BrowserWindow, session, shell } = require("electron");
const path = require("node:path");

// dev (npm run desktop) -> localhost; app empacotado -> produção (Discloud)
// ajuste o domínio se o sufixo for .discloud.dev ou outro
const APP_URL =
  process.env.CLUTCH_APP_URL ||
  (app.isPackaged ? "https://clutch.discloud.app" : "http://localhost:3000");

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: "Clutch",
    backgroundColor: "#0a0a12",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // voz/câmera precisam de permissão de mídia
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(["media", "display-capture", "notifications"].includes(permission));
  });
  session.defaultSession.setPermissionCheckHandler((_wc, permission) =>
    ["media", "display-capture"].includes(permission)
  );

  // links externos abrem no navegador do sistema
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url) && !url.startsWith(APP_URL)) {
      void shell.openExternal(url);
      return { action: "deny" };
    }
    return { action: "allow" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (!url.startsWith(APP_URL) && /^https?:\/\//.test(url)) {
      e.preventDefault();
      void shell.openExternal(url);
    }
  });

  void win.loadURL(APP_URL);
  if (!app.isPackaged) win.webContents.openDevTools({ mode: "detach" });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
