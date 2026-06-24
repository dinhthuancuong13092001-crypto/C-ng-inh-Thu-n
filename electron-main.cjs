const { app, BrowserWindow } = require('electron');
const path = require('path');

// Disable safety warnings for development
process.env.ELECTRON_DISABLE_SECURITY_WARNINGS = 'true';
process.env.NODE_ENV = 'production';
process.env.PORT = '3000';

// Boot our bundled Express server locally
try {
  console.log('Starting local Express server from dist/server.cjs...');
  require('./dist/server.cjs');
} catch (err) {
  console.error('Failed to boot local Express server:', err);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Math Arena Game Studio',
    autoHideMenuBar: true, // Hide menu bar for immersive gameplay
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    },
    // Elegant background color matching our dark UI
    backgroundColor: '#020617'
  });

  // Keep attempting to load localhost:3000 (wait until Express is ready)
  const loadURLWithRetry = () => {
    win.loadURL('http://localhost:3000').catch((err) => {
      console.log('Waiting for local server to boot, retrying in 500ms...');
      setTimeout(loadURLWithRetry, 500);
    });
  };

  loadURLWithRetry();

  // If window is closed, ensure child processes terminate
  win.on('closed', () => {
    app.quit();
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
