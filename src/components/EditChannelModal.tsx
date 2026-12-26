import { useEffect, useRef, useState } from 'react';
import { Loader2, Trash2, Upload, X } from 'lucide-react';
import {
  ACTION_URL_REGEX,
  LIMITS,
  PLATFORM_PRESETS,
  isValidImageSource,
  normalizeUrl,
} from '../data/defaultSocials';
import type { QrMode, SocialLinkItem, SocialPlatform } from '../types/social';
import { compressQrImageFile } from '../utils/imageCompress';
import { QrDisplay } from './QrDisplay';

interface EditChannelModalProps {
  item: SocialLinkItem | null;
  onClose: () => void;
  onSave: (item: SocialLinkItem) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function EditChannelModal({
  item,
  onClose,
  onSave,
  onDelete,
}: EditChannelModalProps) {
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [label, setLabel] = useState('');
  const [handle, setHandle] = useState('');
  const [url, setUrl] = useState('');
  const [qrMode, setQrMode] = useState<QrMode>('auto');
  const [qrValue, setQrValue] = useState('');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [visible, setVisible] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!item) return;
    setPlatform(item.platform);
    setLabel(item.label);
    setHandle(item.handle);
    setUrl(item.url);
    setQrMode(item.qrMode);
    setQrValue(item.qrValue);
    setQrImageUrl(item.qrImageUrl);
    setVisible(item.visible);
    setError('');
    setConfirmDelete(false);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const normalizedPreviewUrl = normalizeUrl(url) || 'https://konek.co';
  const previewQrValue =
    qrMode === 'custom_value' && qrValue.trim()
      ? qrValue.trim()
      : normalizedPreviewUrl;

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessingImage(true);
    setError('');
    try {
      const compressed = await compressQrImageFile(file);
      setQrImageUrl(compressed);
      setQrMode('custom_image');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process QR image.');
    } finally {
      setProcessingImage(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!item || saving) return;

    const cleanLabel = label.trim().slice(0, LIMITS.LABEL_MAX);
    if (!cleanLabel) {
      setError('Display name is required.');
      return;
    }

    const normalized = normalizeUrl(url);
    if (!normalized || !ACTION_URL_REGEX.test(normalized) || normalized.length > LIMITS.URL_MAX) {
      setError('Enter a valid URL (like https://instagram.com/konek).');
      return;
    }

    if (qrMode === 'custom_value' && !qrValue.trim()) {
      setError('Enter text or a URL for the custom QR code, or switch to From link.');
      return;
    }

    if (qrMode === 'custom_image') {
      if (!qrImageUrl.trim()) {
        setError('Upload a QR image or paste an HTTPS image URL.');
        return;
      }
      if (!isValidImageSource(qrImageUrl, LIMITS.QR_IMAGE_URL_MAX)) {
        setError('QR image must be an uploaded file or valid HTTPS image URL.');
        return;
      }
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        ...item,
        platform,
        label: cleanLabel,
        handle: handle.trim().slice(0, LIMITS.HANDLE_MAX),
        url: normalized,
        qrMode,
        qrValue: qrValue.trim().slice(0, LIMITS.QR_VALUE_MAX),
        qrImageUrl: qrImageUrl.trim(),
        visible,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!item || deleting) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await onDelete(item.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove channel.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-channel-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-white/[0.12] bg-[#111114]"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <h2
            id="edit-channel-title"
            className="font-display text-lg font-semibold tracking-tight text-[#F4F4F5]"
          >
            Edit {item.label}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close channel editor"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="edit-platform"
                className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
              >
                Platform
              </label>
              <select
                id="edit-platform"
                value={platform}
                onChange={(event) => setPlatform(event.target.value as SocialPlatform)}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] focus:border-[#F59E0B] focus:outline-none"
              >
                {PLATFORM_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="edit-label"
                className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
              >
                Display name
              </label>
              <input
                id="edit-label"
                type="text"
                maxLength={LIMITS.LABEL_MAX}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-handle"
                className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
              >
                Handle (optional)
              </label>
              <input
                id="edit-handle"
                type="text"
                maxLength={LIMITS.HANDLE_MAX}
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
                placeholder="@yourhandle"
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-url"
                className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
              >
                Link URL
              </label>
              <input
                id="edit-url"
                type="text"
                maxLength={LIMITS.URL_MAX}
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setError('');
                }}
                placeholder="https://..."
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          </div>

          <hr className="border-white/[0.08]" />

          {/* QR Code Source */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#A1A1AA]">QR code</span>
              <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1">
                {(
                  [
                    { id: 'auto', label: 'From link' },
                    { id: 'custom_value', label: 'Custom code' },
                    { id: 'custom_image', label: 'Upload image' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setQrMode(tab.id);
                      setError('');
                    }}
                    className={`h-7 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                      qrMode === tab.id
                        ? 'bg-white/[0.14] text-[#F4F4F5]'
                        : 'text-[#A1A1AA] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-xl border border-white/[0.08] bg-[#09090B] p-4 sm:flex-row">
              <div className="shrink-0 rounded-lg bg-white p-2.5">
                <QrDisplay
                  value={previewQrValue}
                  imageUrl={qrMode === 'custom_image' ? qrImageUrl : undefined}
                  size={104}
                  alt="QR code preview"
                />
              </div>

              <div className="w-full min-w-0 flex-1 space-y-2.5">
                {qrMode === 'auto' && (
                  <p className="text-xs leading-relaxed text-[#A1A1AA]">
                    Automatically generates a crisp scannable QR code matching the link
                    URL above.
                  </p>
                )}

                {qrMode === 'custom_value' && (
                  <div>
                    <label
                      htmlFor="edit-qr-value"
                      className="mb-1 block text-xs font-medium text-[#D4D4D8]"
                    >
                      Custom QR destination or text
                    </label>
                    <input
                      id="edit-qr-value"
                      type="text"
                      maxLength={LIMITS.QR_VALUE_MAX}
                      value={qrValue}
                      onChange={(event) => {
                        setQrValue(event.target.value);
                        setError('');
                      }}
                      placeholder="https://... or any text"
                      className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#16161A] px-3 text-xs text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                )}

                {qrMode === 'custom_image' && (
                  <div className="space-y-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={processingImage}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5] transition-colors hover:border-white/[0.26] hover:bg-white/[0.08] disabled:opacity-50"
                      >
                        {processingImage ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        <span>{processingImage ? 'Processing...' : 'Upload QR image'}</span>
                      </button>
                      {qrImageUrl && (
                        <button
                          type="button"
                          onClick={() => setQrImageUrl('')}
                          className="h-9 rounded-lg px-2.5 text-xs text-[#A1A1AA] hover:text-white"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={qrImageUrl.startsWith('data:') ? '' : qrImageUrl}
                      onChange={(event) => {
                        setQrImageUrl(event.target.value);
                        setError('');
                      }}
                      placeholder="Or paste an image URL (https://...)"
                      aria-label="Custom QR image URL"
                      className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#16161A] px-3 text-xs text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/[0.08] bg-[#09090B] px-4 py-3 text-sm text-[#E4E4E7]">
            <span>Show on page</span>
            <input
              type="checkbox"
              checked={visible}
              onChange={(event) => setVisible(event.target.checked)}
              className="h-4 w-4 accent-[#F59E0B]"
            />
          </label>

          {error && <p className="text-xs text-[#F87171]">{error}</p>}

          {/* Footer actions inside form */}
          <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors disabled:opacity-50 ${
                confirmDelete
                  ? 'bg-red-500/15 text-[#F87171] hover:bg-red-500/25'
                  : 'text-[#A1A1AA] hover:bg-white/[0.06] hover:text-[#F87171]'
              }`}
            >
              {deleting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>{confirmDelete ? 'Confirm remove' : 'Remove'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-lg border border-white/[0.12] px-4 text-xs font-medium text-[#D4D4D8] hover:border-white/[0.24] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || processingImage}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#F4F4F5] px-5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save changes'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
