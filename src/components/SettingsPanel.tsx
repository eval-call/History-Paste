import { useState, useEffect } from 'react';

interface SettingsPanelProps {
  onClose: () => void;
}

export default function SettingsPanel({ onClose }: SettingsPanelProps) {
  const [retentionDays, setRetentionDays] = useState('3');
  const [autoLaunch, setAutoLaunch] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.clipmemo.getSetting('retention_days').then((v) => {
      if (v) setRetentionDays(v);
    });
    window.clipmemo.getAutoLaunch().then(setAutoLaunch);
  }, []);

  const handleSave = async () => {
    await window.clipmemo.setSetting('retention_days', retentionDays);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const handleAutoLaunchToggle = async () => {
    const enabled = await window.clipmemo.toggleAutoLaunch();
    setAutoLaunch(enabled);
  };

  const options = [
    { value: '1', label: '1 天' },
    { value: '3', label: '3 天' },
    { value: '5', label: '5 天' },
  ];

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>设置</h2>
          <button className="settings-close" onClick={onClose}>
            {'✕'}
          </button>
        </div>

        <div className="settings-body">
          <div className="settings-group">
            <label className="settings-label">存储时长</label>
            <p className="settings-desc">超过时长的历史记录将自动清理（置顶内容除外）</p>
            <div className="settings-options">
              {options.map((opt) => (
                <button
                  key={opt.value}
                  className={`settings-option ${retentionDays === opt.value ? 'active' : ''}`}
                  onClick={() => setRetentionDays(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-group">
            <label className="settings-label">最大条数</label>
            <p className="settings-desc">超出上限时自动删除最旧的非置顶记录</p>
            <div className="settings-value">500 条</div>
          </div>

          <div className="settings-group">
            <div className="settings-row" onClick={handleAutoLaunchToggle}>
              <div>
                <label className="settings-label">开机自启动</label>
                <p className="settings-desc">电脑开机时自动启动 ClipMemo</p>
              </div>
              <div className={`toggle-switch ${autoLaunch ? 'on' : ''}`}>
                <div className="toggle-knob" />
              </div>
            </div>
          </div>
        </div>

        <div className="settings-footer">
          <button className={`settings-save-btn ${saved ? 'saved' : ''}`} onClick={handleSave}>
            {saved ? '已保存 ✓' : '保存设置'}
          </button>
        </div>
      </div>
    </div>
  );
}
