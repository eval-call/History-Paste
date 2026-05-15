import { useState, useEffect, useCallback, useRef } from 'react';
import { ToastProvider, useToast } from './components/Toast';
import ImageViewer from './components/ImageViewer';
import SettingsPanel from './components/SettingsPanel';

declare global {
  interface Window {
    clipmemo: {
      getClips: (opts?: { search?: string; limit?: number; offset?: number }) => Promise<Clip[]>;
      getCount: () => Promise<number>;
      searchClips: (query: string) => Promise<Clip[]>;
      togglePin: (id: number) => Promise<number | null>;
      deleteClip: (id: number) => Promise<boolean>;
      copyClip: (id: number) => Promise<boolean>;
      getImage: (path: string) => Promise<string | null>;
      getMonitorStatus: () => Promise<boolean>;
      toggleMonitor: () => Promise<boolean>;
      getSetting: (key: string) => Promise<string | null>;
      setSetting: (key: string, value: string) => Promise<boolean>;
      getAutoLaunch: () => Promise<boolean>;
      toggleAutoLaunch: () => Promise<boolean>;
      onNewItem: (cb: (item: Clip) => void) => void;
      onClipsUpdated: (cb: () => void) => void;
      onRefresh: (cb: () => void) => void;
      onMonitorStatus: (cb: (status: boolean) => void) => void;
    };
  }
}

interface Clip {
  id: number;
  type: 'text' | 'image';
  content?: string;
  image_path?: string;
  hash: string;
  created_at: string;
  is_pinned: number;
}

function formatTime(isoString: string) {
  const d = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHour = Math.floor(diffMs / 3600000);

  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin} 分钟前`;
  if (diffHour < 24) return `${diffHour} 小时前`;

  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${month}-${day} ${hours}:${minutes}`;
}

function App() {
  const [clips, setClips] = useState<Clip[]>([]);
  const [clipsCount, setClipsCount] = useState(0);
  const [searchText, setSearchText] = useState('');
  const [monitorPaused, setMonitorPaused] = useState(false);
  const [images, setImages] = useState<Record<string, string>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const toast = useToast();

  // 加载剪贴板列表
  const loadClips = useCallback(async () => {
    const search = searchText.trim();
    let result: Clip[];
    if (search) {
      result = await window.clipmemo.searchClips(search);
    } else {
      result = await window.clipmemo.getClips({ limit: 100 });
    }
    setClips(result);

    const imageClips = result.filter((c) => c.type === 'image' && c.image_path);
    for (const clip of imageClips) {
      if (clip.image_path && !images[clip.image_path]) {
        const dataUrl = await window.clipmemo.getImage(clip.image_path);
        if (dataUrl) {
          setImages((prev) => ({ ...prev, [clip.image_path!]: dataUrl }));
        }
      }
    }
  }, [searchText]);

  // 初始化
  useEffect(() => {
    loadClips();
    window.clipmemo.getCount().then(setClipsCount);
    window.clipmemo.getMonitorStatus().then(setMonitorPaused);

    window.clipmemo.onNewItem(() => {
      loadClips();
      window.clipmemo.getCount().then(setClipsCount);
    });
    window.clipmemo.onClipsUpdated(() => {
      loadClips();
      window.clipmemo.getCount().then(setClipsCount);
    });
    window.clipmemo.onRefresh(() => {
      loadClips();
      window.clipmemo.getCount().then(setClipsCount);
    });
    window.clipmemo.onMonitorStatus(setMonitorPaused);
  }, [loadClips]);

  // 搜索防抖
  useEffect(() => {
    const timer = setTimeout(() => loadClips(), 200);
    return () => clearTimeout(timer);
  }, [searchText]);

  // 复制
  const handleCopy = async (clip: Clip) => {
    await window.clipmemo.copyClip(clip.id);
    toast.show('已复制到剪贴板');
  };

  // 置顶
  const handlePin = async (id: number) => {
    const result = await window.clipmemo.togglePin(id);
    toast.show(result === 1 ? '已置顶' : '已取消置顶');
    loadClips();
  };

  // 删除
  const handleDelete = async (id: number) => {
    if (deletingId === id) {
      await window.clipmemo.deleteClip(id);
      setDeletingId(null);
      toast.show('已删除');
      loadClips();
      window.clipmemo.getCount().then(setClipsCount);
    } else {
      setDeletingId(id);
      setTimeout(() => setDeletingId(null), 3000);
    }
  };

  // 暂停/恢复
  const toggleMonitor = async () => {
    const newStatus = await window.clipmemo.toggleMonitor();
    setMonitorPaused(newStatus);
    toast.show(newStatus ? '已暂停记录' : '已恢复记录');
  };

  const pinnedClips = clips.filter((c) => c.is_pinned);
  const normalClips = clips.filter((c) => !c.is_pinned);

  return (
    <div className="app">
      {/* 顶部栏 */}
      <header className="header">
        <div className="header-top">
          <h1 className="title">ClipMemo</h1>
          <div className="header-actions">
            <button
              className={`monitor-btn ${monitorPaused ? 'paused' : ''}`}
              onClick={toggleMonitor}
              title={monitorPaused ? '已暂停记录' : '正在记录'}
            >
              {monitorPaused ? '⏸' : '●'}
            </button>
            <button
              className="monitor-btn settings-gear"
              onClick={() => setShowSettings(true)}
              title="设置"
            >
              {'⚙'}
            </button>
          </div>
        </div>
        <div className="search-box">
          <span className="search-icon">{'🔍'}</span>
          <input
            type="text"
            className="search-input"
            placeholder="搜索历史记录..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          {searchText && (
            <button className="search-clear" onClick={() => setSearchText('')}>
              {'✕'}
            </button>
          )}
        </div>
      </header>

      {/* 列表区域 */}
      <main className="content">
        {clips.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">{'📋'}</div>
            <p className="empty-text">还没有复制记录</p>
            <p className="empty-hint">试试 Ctrl+C 复制点内容吧</p>
          </div>
        ) : (
          <>
            {pinnedClips.length > 0 && (
              <div className="section">
                <div className="section-label">置顶</div>
                {pinnedClips.map((clip) => (
                  <ClipCard
                    key={clip.id}
                    clip={clip}
                    imageDataUrl={clip.image_path ? images[clip.image_path] : undefined}
                    isDeleting={deletingId === clip.id}
                    onCopy={handleCopy}
                    onPin={handlePin}
                    onDelete={handleDelete}
                    onImageClick={(dataUrl) => setPreviewImage(dataUrl)}
                  />
                ))}
              </div>
            )}

            {normalClips.length > 0 && (
              <div className="section">
                {pinnedClips.length > 0 && <div className="section-label">历史记录</div>}
                {normalClips.map((clip) => (
                  <ClipCard
                    key={clip.id}
                    clip={clip}
                    imageDataUrl={clip.image_path ? images[clip.image_path] : undefined}
                    isDeleting={deletingId === clip.id}
                    onCopy={handleCopy}
                    onPin={handlePin}
                    onDelete={handleDelete}
                    onImageClick={(dataUrl) => setPreviewImage(dataUrl)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* 底部状态栏 */}
      <footer className="footer">
        <span className="footer-count">共 {clipsCount} 条</span>
        <span className="footer-status">{monitorPaused ? '已暂停' : '监控中'}</span>
      </footer>

      {/* 图片大图预览 */}
      {previewImage && (
        <ImageViewer dataUrl={previewImage} onClose={() => setPreviewImage(null)} />
      )}

      {/* 设置面板 */}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </div>
  );
}

// ========== 卡片组件 ==========

function ClipCard({
  clip,
  imageDataUrl,
  isDeleting,
  onCopy,
  onPin,
  onDelete,
  onImageClick,
}: {
  clip: Clip;
  imageDataUrl?: string;
  isDeleting: boolean;
  onCopy: (clip: Clip) => void;
  onPin: (id: number) => void;
  onDelete: (id: number) => void;
  onImageClick: (dataUrl: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const textPreview =
    clip.content && clip.content.length > 200
      ? clip.content.slice(0, 200) + '...'
      : clip.content || '';

  return (
    <div className={`clip-card ${clip.is_pinned ? 'pinned' : ''}`}>
      <div
        className="clip-body"
        onClick={() => {
          if (clip.type === 'image' && imageDataUrl) {
            onImageClick(imageDataUrl);
          } else {
            onCopy(clip);
          }
        }}
        title={clip.type === 'image' ? '点击查看大图' : '点击复制'}
      >
        {clip.type === 'text' ? (
          <div className="clip-text">
            {expanded ? clip.content : textPreview}
            {clip.content && clip.content.length > 200 && (
              <button
                className="expand-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(!expanded);
                }}
              >
                {expanded ? '收起' : '展开'}
              </button>
            )}
          </div>
        ) : (
          <div className="clip-image">
            {imageDataUrl ? (
              <img src={imageDataUrl} alt="" className="clip-thumb" />
            ) : (
              <div className="clip-image-placeholder">加载中...</div>
            )}
          </div>
        )}
      </div>

      <div className="clip-footer">
        <span className="clip-time">
          {'🕐'} {formatTime(clip.created_at)}
        </span>
        <div className="clip-actions">
          <button
            className={`action-btn ${clip.is_pinned ? 'pinned' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onPin(clip.id);
            }}
            title={clip.is_pinned ? '取消置顶' : '置顶'}
          >
            {'📌'}
          </button>
          <button
            className="action-btn"
            onClick={(e) => {
              e.stopPropagation();
              onCopy(clip);
            }}
            title="复制"
          >
            {'📋'}
          </button>
          <button
            className={`action-btn delete-btn ${isDeleting ? 'confirming' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete(clip.id);
            }}
            title={isDeleting ? '再次点击确认删除' : '删除'}
          >
            {isDeleting ? '✓' : '🗑'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ========== 根组件包装 ==========

export default function AppWrapper() {
  return (
    <ToastProvider>
      <App />
    </ToastProvider>
  );
}
