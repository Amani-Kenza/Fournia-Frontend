const { app, BrowserWindow, ipcMain, shell, safeStorage } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('fs');
const path = require('path');

let encryptedTokenCache = null;
const tokenFilePath = () => path.join(app.getPath('userData'), 'fournia.token.bin');

if (app && app.commandLine) {
  app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
}

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    title: 'Fournia POS, Fournitures & Ingrédients de Gâteaux',
    icon: path.join(__dirname, '../build/icon.png'),
    backgroundColor: '#F5F8FC',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  } else {
    const devUrl = 'http://127.0.0.1:5173';
    mainWindow.loadURL(devUrl).catch(() => {
      mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    });
    mainWindow.webContents.on('did-fail-load', () => {
      mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  }

  ipcMain.handle('app:open-external', async (_event, url) => {
    if (url && typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'))) {
      await shell.openExternal(url);
      return { success: true };
    }
    return { success: false };
  });

  ipcMain.handle('auth:set-token', async (_event, token) => {
    try {
      if (!token) {
        encryptedTokenCache = null;
        if (fs.existsSync(tokenFilePath())) fs.unlinkSync(tokenFilePath());
        return { success: true };
      }
      if (safeStorage && safeStorage.isEncryptionAvailable()) {
        const encrypted = safeStorage.encryptString(String(token));
        fs.writeFileSync(tokenFilePath(), encrypted);
        encryptedTokenCache = encrypted;
      } else {
        encryptedTokenCache = String(token);
      }
      return { success: true };
    } catch {
      return { success: false };
    }
  });

  ipcMain.handle('auth:get-token', async () => {
    try {
      if (safeStorage && safeStorage.isEncryptionAvailable()) {
        if (fs.existsSync(tokenFilePath())) {
          const buf = fs.readFileSync(tokenFilePath());
          return safeStorage.decryptString(buf);
        }
        return null;
      }
      return typeof encryptedTokenCache === 'string' ? encryptedTokenCache : null;
    } catch {
      return null;
    }
  });

  ipcMain.handle('hardware:print-receipt', async (_event, receiptData) => {
    console.log('[ESC/POS Thermal Printer] Printing Fournia receipt:', receiptData?.invoice_number);
    return { success: true, printed_at: new Date().toISOString() };
  });

  ipcMain.handle('hardware:kick-cash-drawer', async (_event, reason) => {
    console.log('[RJ11 Cash Drawer] Pulse signal fired. Reason:', reason);
    return { success: true, kicked_at: new Date().toISOString() };
  });

  ipcMain.handle('updater:check', async () => {
    if (!app.isPackaged) return { status: 'dev' };
    try {
      await autoUpdater.checkForUpdates();
      return { status: 'checking' };
    } catch {
      return { status: 'error' };
    }
  });

  ipcMain.handle('updater:install', () => {
    if (app.isPackaged) {
      autoUpdater.quitAndInstall(false, true);
    }
    return { success: true };
  });
}

function setupAutoUpdater() {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  const sendStatus = (payload) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('updater:status', payload);
    }
  };

  autoUpdater.on('checking-for-update', () => sendStatus({ state: 'checking' }));
  autoUpdater.on('update-available', (info) =>
    sendStatus({ state: 'available', version: info?.version })
  );
  autoUpdater.on('update-not-available', () => sendStatus({ state: 'up-to-date' }));
  autoUpdater.on('download-progress', (progress) =>
    sendStatus({ state: 'downloading', percent: Math.round(progress?.percent || 0) })
  );
  autoUpdater.on('update-downloaded', (info) =>
    sendStatus({ state: 'downloaded', version: info?.version })
  );
  autoUpdater.on('error', () => sendStatus({ state: 'error' }));

  setTimeout(() => {
    autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  }, 3000);
}

app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
