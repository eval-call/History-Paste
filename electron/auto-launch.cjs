const { app } = require('electron');

function isEnabled() {
  return app.getLoginItemSettings().openAtLogin;
}

function enable() {
  app.setLoginItemSettings({ openAtLogin: true });
}

function disable() {
  app.setLoginItemSettings({ openAtLogin: false });
}

function toggle() {
  const current = isEnabled();
  if (current) {
    disable();
  } else {
    enable();
  }
  return !current;
}

module.exports = { isEnabled, enable, disable, toggle };
