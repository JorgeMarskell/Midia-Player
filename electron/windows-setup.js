const { app, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

const PROG_ID = 'MidiaPlayer.Video';
const VIDEO_EXTENSIONS = ['.mp4', '.mkv', '.avi', '.mov', '.wmv', '.webm', '.m4v', '.flv', '.mpeg', '.mpg', '.3gp'];

function getConfigPath() {
  return path.join(app.getPath('userData'), 'setup-config.json');
}

function loadSetupConfig() {
  try {
    return JSON.parse(fs.readFileSync(getConfigPath(), 'utf8'));
  } catch {
    return { setupCompleted: false, copyToDesktop: false, setAsDefault: false };
  }
}

function saveSetupConfig(config) {
  fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
  fs.writeFileSync(getConfigPath(), JSON.stringify(config, null, 2));
}

function copyExeToDesktop() {
  const desktop = app.getPath('desktop');
  const dest = path.join(desktop, 'MidiaPlayer.exe');
  fs.copyFileSync(process.execPath, dest);
  return dest;
}

function registerFileAssociations() {
  const appPath = process.execPath.replace(/\\/g, '\\\\');
  const commands = [];

  commands.push(`reg add "HKCU\\Software\\Classes\\${PROG_ID}" /ve /d "MidiaPlayer Video" /f`);
  commands.push(`reg add "HKCU\\Software\\Classes\\${PROG_ID}\\DefaultIcon" /ve /d "\\"${process.execPath.replace(/\\/g, '\\\\')}\\",0" /f`);
  commands.push(`reg add "HKCU\\Software\\Classes\\${PROG_ID}\\shell\\open\\command" /ve /d "\\"${process.execPath.replace(/\\/g, '\\\\')}\\" \\"%1\\"" /f`);

  for (const ext of VIDEO_EXTENSIONS) {
    commands.push(`reg add "HKCU\\Software\\Classes\\${ext}\\OpenWithProgids" /v "${PROG_ID}" /t REG_SZ /d "" /f`);
    commands.push(`reg add "HKCU\\Software\\Classes\\${ext}" /ve /d "${PROG_ID}" /f`);
  }

  commands.push(`reg add "HKCU\\Software\\${app.getName()}\\Capabilities\\FileAssociations" /v ".mp4" /d "${PROG_ID}" /f`);
  commands.push(`reg add "HKCU\\Software\\RegisteredApplications" /v "${app.getName()}" /t REG_SZ /d "Software\\${app.getName()}\\Capabilities" /f`);

  for (const cmd of commands) {
    try {
      execSync(cmd, { windowsHide: true });
    } catch (err) {
      console.error('Registro falhou:', cmd, err.message);
    }
  }

  return true;
}

function setAsDefaultPlayer() {
  if (process.platform !== 'win32') return { success: false, message: 'Disponível apenas no Windows' };

  registerFileAssociations();

  try {
    shell.openExternal('ms-settings:defaultapps');
  } catch {
    /* ignore */
  }

  return {
    success: true,
    message: 'Associações registradas. Confirme nas Configurações do Windows se necessário.',
  };
}

function applySetupOptions({ copyToDesktop, setAsDefault }) {
  const results = { copyToDesktop: null, setAsDefault: null };

  if (copyToDesktop) {
    try {
      results.copyToDesktop = { success: true, path: copyExeToDesktop() };
    } catch (err) {
      results.copyToDesktop = { success: false, message: err.message };
    }
  }

  if (setAsDefault) {
    results.setAsDefault = setAsDefaultPlayer();
  }

  const config = loadSetupConfig();
  config.setupCompleted = true;
  config.copyToDesktop = copyToDesktop;
  config.setAsDefault = setAsDefault;
  saveSetupConfig(config);

  return results;
}

module.exports = {
  loadSetupConfig,
  saveSetupConfig,
  copyExeToDesktop,
  setAsDefaultPlayer,
  applySetupOptions,
};
