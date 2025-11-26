console.log('>>> MAIN PROCESS STARTED');
const { app, BrowserWindow, ipcMain } = require('electron');

// Force the app to run on CPU only to prevent Intel GPU crashes
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');
const path = require('path');
const fs = require('fs');
const matter = require('gray-matter');

const stoicOSPath = path.join(app.getPath('userData'), 'StoicOS');
const dailyPath = path.join(stoicOSPath, 'daily');
const philosophyPath = path.join(stoicOSPath, 'philosophy');
const templatesPath = path.join(stoicOSPath, 'templates');

function createDirectories() {
  const paths = [stoicOSPath, dailyPath, philosophyPath, templatesPath];
  paths.forEach(p => {
    if (!fs.existsSync(p)) {
      fs.mkdirSync(p, { recursive: true });
    }
  });
}

function createWindow () {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
  createDirectories();
  createWindow();

  ipcMain.handle('get-daily-logs', async () => {
    const files = fs.readdirSync(dailyPath);
    return Promise.all(
      files.map(async (file) => {
        const filePath = path.join(dailyPath, file);
        const content = await fs.promises.readFile(filePath, 'utf-8');
        return { fileName: file, content };
      })
    );
  });

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  ipcMain.handle('get-templates', async () => {
    const files = fs.readdirSync(templatesPath).filter(file => file.endsWith('.json'));
    return Promise.all(
      files.map(async (file) => {
        const filePath = path.join(templatesPath, file);
        const content = await fs.promises.readFile(filePath, 'utf-8');
        return JSON.parse(content);
      })
    );
  });

  ipcMain.handle('get-template', async (event, name) => {
    const filePath = path.join(templatesPath, `${name}.json`);
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return JSON.parse(content);
  });

  ipcMain.handle('get-weekly-logs', async () => {
    const files = fs.readdirSync(dailyPath);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const weeklyLogs = await Promise.all(
      files.map(async (file) => {
        const filePath = path.join(dailyPath, file);
        const content = await fs.promises.readFile(filePath, 'utf-8');
        const { data } = matter(content);
        if (data.date) {
          const fileDate = new Date(data.date);
          if (fileDate >= sevenDaysAgo) {
            return content;
          }
        }
        return null;
      })
    );
    return weeklyLogs.filter(Boolean).join('\n---\n');
  });

  ipcMain.handle('save-log', async (event, data) => {
    const { date, mood, content } = data;
    const frontmatter = `---
type: daily
date: ${date}
mood: ${mood}
tags: []
---
`;
    const fileName = `${date}.md`;
    const filePath = path.join(dailyPath, fileName);
    await fs.promises.writeFile(filePath, frontmatter + content);
    return { success: true, filePath };
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
