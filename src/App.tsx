import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Columns3,
  Images,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { BatchStrip } from './components/BatchStrip';
import { DropZone } from './components/DropZone';
import { PreviewCanvas } from './components/PreviewCanvas';
import { SidebarControls } from './components/SidebarControls';
import {
  decodeSourcePhoto,
  isSupportedImageFile,
  revokeSourcePhoto,
} from './lib/decodeImage';
import {
  exportBatchPhotos,
  exportPanoramaSlides,
  exportSinglePhoto,
  type ExportProgress,
} from './lib/exportEngine';
import {
  loadCustomPresets,
  loadExportSettings,
  loadFrameSettings,
  loadPanoramaSettings,
  loadThemeMode,
  saveCustomPresets,
  saveExportSettings,
  saveFrameSettings,
  savePanoramaSettings,
  saveThemeMode,
} from './lib/storage';
import type {
  CustomPreset,
  ExifMetadata,
  ExportSettings,
  FrameStyleSettings,
  MetadataVisibility,
  PanoramaSettings,
  SourcePhoto,
  ThemeMode,
  WorkspaceMode,
} from './types/domain';

function createPresetId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Root Studio application shell managing Source Photos, framing state, and exports. */
export function App() {
  const [photos, setPhotos] = useState<SourcePhoto[]>([]);
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('batch');
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());

  const [frameSettings, setFrameSettings] = useState<FrameStyleSettings>(() =>
    loadFrameSettings()
  );
  const [panoramaSettings, setPanoramaSettings] = useState<PanoramaSettings>(() =>
    loadPanoramaSettings()
  );
  const [exportSettings, setExportSettings] = useState<ExportSettings>(() =>
    loadExportSettings()
  );
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(() =>
    loadCustomPresets()
  );

  const [isDecoding, setIsDecoding] = useState(false);
  const [decodingStatus, setDecodingStatus] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isStageDragOver, setIsStageDragOver] = useState(false);

  const photosRef = useRef<SourcePhoto[]>(photos);
  photosRef.current = photos;

  useEffect(() => {
    saveFrameSettings(frameSettings);
  }, [frameSettings]);

  useEffect(() => {
    savePanoramaSettings(panoramaSettings);
  }, [panoramaSettings]);

  useEffect(() => {
    saveExportSettings(exportSettings);
  }, [exportSettings]);

  useEffect(() => {
    saveCustomPresets(customPresets);
  }, [customPresets]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveThemeMode(theme);
  }, [theme]);

  // Revoke all remaining object URLs on unmount.
  useEffect(() => {
    return () => {
      for (const photo of photosRef.current) {
        revokeSourcePhoto(photo);
      }
    };
  }, []);

  const activePhoto = useMemo(() => {
    if (photos.length === 0) return null;
    return photos.find((item) => item.id === activePhotoId) ?? photos[0];
  }, [photos, activePhotoId]);

  const handleFilesSelected = useCallback(async (fileInput: FileList | File[]) => {
    const allFiles = Array.from(fileInput);
    if (allFiles.length === 0) return;

    const supported = allFiles.filter(isSupportedImageFile);
    const skippedCount = allFiles.length - supported.length;

    if (supported.length === 0) {
      setErrorMessage(
        'No supported images found. Please choose JPEG, PNG, WebP, or HEIC/HEIF files.'
      );
      return;
    }

    setErrorMessage(null);
    setIsDecoding(true);

    const decodedPhotos: SourcePhoto[] = [];
    const failedNames: string[] = [];

    // Decode sequentially to keep browser tab memory bounded for HEIC and large Batches.
    for (let i = 0; i < supported.length; i += 1) {
      const file = supported[i];
      const isHeic = /\.(heic|heif)$/i.test(file.name);
      setDecodingStatus(
        supported.length === 1
          ? isHeic
            ? `Converting HEIC: ${file.name}...`
            : `Decoding ${file.name}...`
          : `Decoding ${i + 1} of ${supported.length}: ${file.name}...`
      );

      try {
        const decoded = await decodeSourcePhoto(file);
        decodedPhotos.push(decoded);
      } catch {
        failedNames.push(file.name);
      }
    }

    if (decodedPhotos.length > 0) {
      setPhotos((prev) => [...prev, ...decodedPhotos]);
      setActivePhotoId((prevId) => prevId ?? decodedPhotos[0].id);
    }

    const errors: string[] = [];
    if (skippedCount > 0) {
      errors.push(`${skippedCount} unsupported file(s) skipped.`);
    }
    if (failedNames.length > 0) {
      errors.push(`Failed to decode: ${failedNames.join(', ')}.`);
    }
    if (errors.length > 0) {
      setErrorMessage(errors.join(' '));
    }

    setIsDecoding(false);
    setDecodingStatus(null);
  }, []);

  const handleRemovePhoto = useCallback((id: string) => {
    setPhotos((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        revokeSourcePhoto(target);
      }
      const next = prev.filter((item) => item.id !== id);
      setActivePhotoId((currentActive) => {
        if (currentActive !== id) return currentActive;
        if (next.length === 0) return null;
        const removedIndex = prev.findIndex((item) => item.id === id);
        const fallback = next[Math.min(removedIndex, next.length - 1)];
        return fallback.id;
      });
      return next;
    });
  }, []);

  const handleClearAllPhotos = useCallback(() => {
    setPhotos((prev) => {
      for (const photo of prev) {
        revokeSourcePhoto(photo);
      }
      return [];
    });
    setActivePhotoId(null);
  }, []);

  const handleUpdateFrameSettings = useCallback(
    (patch: Partial<FrameStyleSettings>) => {
      setFrameSettings((prev) => ({
        ...prev,
        ...patch,
        visibility: patch.visibility
          ? { ...prev.visibility, ...patch.visibility }
          : prev.visibility,
      }));
    },
    []
  );

  const handleUpdateVisibility = useCallback(
    (key: keyof MetadataVisibility, visible: boolean) => {
      setFrameSettings((prev) => ({
        ...prev,
        visibility: {
          ...prev.visibility,
          [key]: visible,
        },
      }));
    },
    []
  );

  const handleUpdatePanoramaSettings = useCallback(
    (patch: Partial<PanoramaSettings>) => {
      setPanoramaSettings((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleUpdateExportSettings = useCallback(
    (patch: Partial<ExportSettings>) => {
      setExportSettings((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleSaveCustomPreset = useCallback(
    (name: string) => {
      const snapshot: FrameStyleSettings = {
        ...frameSettings,
        visibility: { ...frameSettings.visibility },
      };
      const newPreset: CustomPreset = {
        id: createPresetId(),
        name,
        settings: snapshot,
        createdAt: Date.now(),
      };
      setCustomPresets((prev) => [newPreset, ...prev]);
    },
    [frameSettings]
  );

  const handleApplyCustomPreset = useCallback((preset: CustomPreset) => {
    setFrameSettings({
      ...preset.settings,
      visibility: { ...preset.settings.visibility },
    });
  }, []);

  const handleDeleteCustomPreset = useCallback((id: string) => {
    setCustomPresets((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleUpdatePhotoOverride = useCallback(
    (photoId: string, key: keyof ExifMetadata, value: string) => {
      setPhotos((prev) =>
        prev.map((photo) => {
          if (photo.id !== photoId) return photo;
          const nextOverrides = { ...photo.overrides };
          if (photo.exif[key] === '' && value === '') {
            delete nextOverrides[key];
          } else {
            nextOverrides[key] = value as never;
          }
          return { ...photo, overrides: nextOverrides };
        })
      );
    },
    []
  );

  const handleResetPhotoOverride = useCallback(
    (photoId: string, key?: keyof ExifMetadata) => {
      setPhotos((prev) =>
        prev.map((photo) => {
          if (photo.id !== photoId) return photo;
          if (!key) {
            return { ...photo, overrides: {} };
          }
          const nextOverrides = { ...photo.overrides };
          delete nextOverrides[key];
          return { ...photo, overrides: nextOverrides };
        })
      );
    },
    []
  );

  const handleApplyFieldToAllPhotos = useCallback(
    (key: 'titleLocation' | 'handleCredit', value: string) => {
      setPhotos((prev) =>
        prev.map((photo) => {
          const nextOverrides = { ...photo.overrides };
          if (photo.exif[key] === '' && value === '') {
            delete nextOverrides[key];
          } else {
            nextOverrides[key] = value;
          }
          return { ...photo, overrides: nextOverrides };
        })
      );
    },
    []
  );

  const handleExport = useCallback(async () => {
    if (!activePhoto || exportProgress !== null) return;
    setErrorMessage(null);

    try {
      if (workspaceMode === 'panorama') {
        setExportProgress({
          current: 0,
          total: panoramaSettings.slideCount,
          label: 'Preparing Panorama Slides...',
        });
        await exportPanoramaSlides(
          activePhoto,
          frameSettings,
          panoramaSettings,
          exportSettings,
          setExportProgress
        );
      } else if (photos.length > 1) {
        setExportProgress({
          current: 0,
          total: photos.length,
          label: 'Preparing Batch ZIP...',
        });
        await exportBatchPhotos(
          photos,
          frameSettings,
          exportSettings,
          setExportProgress
        );
      } else {
        setExportProgress({
          current: 1,
          total: 1,
          label: 'Rendering export...',
        });
        await exportSinglePhoto(activePhoto, frameSettings, exportSettings);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Export failed unexpectedly.';
      setErrorMessage(message);
    } finally {
      setExportProgress(null);
    }
  }, [
    activePhoto,
    exportProgress,
    workspaceMode,
    panoramaSettings,
    frameSettings,
    exportSettings,
    photos,
  ]);

  const handleStageDragOver = (event: React.DragEvent<HTMLElement>) => {
    if (!activePhoto) return;
    event.preventDefault();
    if (!isStageDragOver) setIsStageDragOver(true);
  };

  const handleStageDragLeave = (event: React.DragEvent<HTMLElement>) => {
    if (!activePhoto) return;
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setIsStageDragOver(false);
  };

  const handleStageDrop = (event: React.DragEvent<HTMLElement>) => {
    if (!activePhoto) return;
    event.preventDefault();
    setIsStageDragOver(false);
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      void handleFilesSelected(event.dataTransfer.files);
    }
  };

  return (
    <div className="studio-app">
      <header className="studio-header">
        <div className="studio-brand">
          <div className="studio-logo-mark" aria-hidden="true">
            <span />
          </div>
          <div className="studio-brand-text">
            <h1>Photo Gen</h1>
            <span className="studio-privacy-tag">
              <ShieldCheck size={12} />
              100% local in your browser
            </span>
          </div>
        </div>

        <nav className="workspace-switcher" aria-label="Workspace mode">
          <button
            type="button"
            className={`workspace-tab ${
              workspaceMode === 'batch' ? 'is-active' : ''
            }`}
            onClick={() => setWorkspaceMode('batch')}
            aria-pressed={workspaceMode === 'batch'}
          >
            <Images size={15} />
            <span>Single / Batch</span>
          </button>
          <button
            type="button"
            className={`workspace-tab ${
              workspaceMode === 'panorama' ? 'is-active' : ''
            }`}
            onClick={() => setWorkspaceMode('panorama')}
            aria-pressed={workspaceMode === 'panorama'}
          >
            <Columns3 size={15} />
            <span>Panorama Split</span>
          </button>
        </nav>

        <div className="studio-header-actions">
          {photos.length > 0 && (
            <DropZone
              variant="compact"
              isDecoding={isDecoding}
              decodingStatus={decodingStatus}
              onFilesSelected={handleFilesSelected}
            />
          )}
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={() =>
              setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
            }
            aria-label={
              theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
            }
            aria-pressed={theme === 'dark'}
            title={
              theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'
            }
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
          </button>
        </div>
      </header>

      {errorMessage && (
        <div className="studio-error-banner" role="alert">
          <div className="studio-error-content">
            <AlertCircle size={16} />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            className="studio-error-close"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <div className="studio-body">
        <main
          className={`studio-workspace ${isStageDragOver ? 'is-drop-active' : ''}`}
          onDragOver={handleStageDragOver}
          onDragLeave={handleStageDragLeave}
          onDrop={handleStageDrop}
        >
          {activePhoto ? (
            <>
              <PreviewCanvas
                photo={activePhoto}
                workspaceMode={workspaceMode}
                frameSettings={frameSettings}
                panoramaSettings={panoramaSettings}
                exportSettings={exportSettings}
                onPanoramaOffsetChange={(offset) =>
                  handleUpdatePanoramaSettings({ horizontalOffset: offset })
                }
                isDecoding={isDecoding}
                decodingStatus={decodingStatus}
              />

              {workspaceMode === 'batch' && (
                <BatchStrip
                  photos={photos}
                  activePhotoId={activePhoto.id}
                  onSelectPhoto={setActivePhotoId}
                  onRemovePhoto={handleRemovePhoto}
                  onClearAll={handleClearAllPhotos}
                />
              )}
            </>
          ) : (
            <div className="empty-workspace-center">
              <DropZone
                variant="hero"
                isDecoding={isDecoding}
                decodingStatus={decodingStatus}
                onFilesSelected={handleFilesSelected}
              />
            </div>
          )}

          {isStageDragOver && activePhoto && (
            <div className="workspace-drop-overlay" aria-hidden="true">
              <div className="workspace-drop-pill">Drop photos to add to Studio</div>
            </div>
          )}
        </main>

        <SidebarControls
          workspaceMode={workspaceMode}
          photosCount={photos.length}
          activePhoto={activePhoto}
          frameSettings={frameSettings}
          panoramaSettings={panoramaSettings}
          exportSettings={exportSettings}
          customPresets={customPresets}
          exportProgress={exportProgress}
          isDecoding={isDecoding}
          onUpdateFrameSettings={handleUpdateFrameSettings}
          onUpdateVisibility={handleUpdateVisibility}
          onUpdatePanoramaSettings={handleUpdatePanoramaSettings}
          onUpdateExportSettings={handleUpdateExportSettings}
          onApplyCustomPreset={handleApplyCustomPreset}
          onSaveCustomPreset={handleSaveCustomPreset}
          onDeleteCustomPreset={handleDeleteCustomPreset}
          onUpdatePhotoOverride={handleUpdatePhotoOverride}
          onResetPhotoOverride={handleResetPhotoOverride}
          onApplyFieldToAllPhotos={handleApplyFieldToAllPhotos}
          onExport={handleExport}
        />
      </div>
    </div>
  );
}

export default App;
