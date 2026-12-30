import { useEffect, useRef, useState } from 'react';
import { Loader2, Trash2, Upload, X } from 'lucide-react';
import {
  LIMITS,
  OPTIONAL_ACTION_URL_REGEX,
  OPTIONAL_HEX_COLOR_REGEX,
  isValidImageSource,
  normalizeUrl,
} from '../data/defaultSocials';
import type {
  BlockAlign,
  BlockPlacement,
  BlockType,
  ImageAspect,
  PageBlockItem,
} from '../types/social';
import { compressBlockImageFile } from '../utils/imageCompress';

interface EditBlockModalProps {
  block: PageBlockItem | null;
  onClose: () => void;
  onSave: (block: PageBlockItem) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function EditBlockModal({ block, onClose, onSave, onDelete }: EditBlockModalProps) {
  const [type, setType] = useState<BlockType>('text');
  const [placement, setPlacement] = useState<BlockPlacement>('above');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageAspect, setImageAspect] = useState<ImageAspect>('wide');
  const [linkUrl, setLinkUrl] = useState('');
  const [align, setAlign] = useState<BlockAlign>('center');
  const [bgColor, setBgColor] = useState('');
  const [textColor, setTextColor] = useState('');
  const [visible, setVisible] = useState(true);

  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!block) return;
    setType(block.type);
    setPlacement(block.placement);
    setTitle(block.title);
    setBody(block.body);
    setImageUrl(block.imageUrl);
    setImageAspect(block.imageAspect);
    setLinkUrl(block.linkUrl);
    setAlign(block.align);
    setBgColor(block.bgColor || '');
    setTextColor(block.textColor || '');
    setVisible(block.visible);
    setError('');
    setConfirmDelete(false);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [block, onClose]);

  if (!block) return null;

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setProcessing(true);
    setError('');
    try {
      const compressed = await compressBlockImageFile(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setProcessing(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!block || saving) return;

    const cleanTitle = title.trim().slice(0, LIMITS.BLOCK_TITLE_MAX);
    const cleanBody = body.trim().slice(0, LIMITS.BLOCK_BODY_MAX);
    const cleanImage = imageUrl.trim();
    const rawLink = linkUrl.trim();
    const normalizedLink = rawLink ? normalizeUrl(rawLink).slice(0, LIMITS.URL_MAX) : '';

    if (type === 'image' && !cleanImage) {
      setError('Upload a photo or paste an HTTPS image URL.');
      return;
    }
    if (cleanImage && !isValidImageSource(cleanImage, LIMITS.BLOCK_IMAGE_URL_MAX)) {
      setError('Photo must be an uploaded file or valid HTTPS image URL.');
      return;
    }
    if (!OPTIONAL_ACTION_URL_REGEX.test(normalizedLink)) {
      setError('Enter a valid URL (like https://...) or leave it empty.');
      return;
    }
    if ((type === 'text' || type === 'quote' || type === 'callout') && !cleanTitle && !cleanBody) {
      setError('Add a title or some text for this block.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({
        ...block,
        type,
        placement,
        title: cleanTitle,
        body: cleanBody,
        imageUrl: type === 'image' ? cleanImage : '',
        imageAspect,
        linkUrl: normalizedLink,
        align,
        bgColor: OPTIONAL_HEX_COLOR_REGEX.test(bgColor) ? bgColor : '',
        textColor: OPTIONAL_HEX_COLOR_REGEX.test(textColor) ? textColor : '',
        visible,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save block.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!block || deleting) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await onDelete(block.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove block.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-block-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-white/[0.12] bg-[#111114] text-[#F4F4F5]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <h2 id="edit-block-title" className="font-display text-lg font-semibold tracking-tight">
            {title || block.title ? `Edit ${type}` : `Edit ${type} block`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close block editor"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Type & placement */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="block-type" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Block type
              </label>
              <select
                id="block-type"
                value={type}
                onChange={(event) => {
                  setType(event.target.value as BlockType);
                  setError('');
                }}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] focus:border-[#F59E0B] focus:outline-none"
              >
                <option value="image">Photo / Gallery</option>
                <option value="text">Text section</option>
                <option value="quote">Quote</option>
                <option value="callout">Featured link card</option>
                <option value="divider">Divider line</option>
              </select>
            </div>
            <div>
              <label htmlFor="block-placement" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Position
              </label>
              <select
                id="block-placement"
                value={placement}
                onChange={(event) => setPlacement(event.target.value as BlockPlacement)}
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] focus:border-[#F59E0B] focus:outline-none"
              >
                <option value="above">Above socials</option>
                <option value="below">Below socials</option>
              </select>
            </div>
          </div>

          {/* Photo upload for image blocks */}
          {type === 'image' && (
            <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#09090B] p-4">
              {imageUrl && (
                <div className="overflow-hidden rounded-lg border border-white/[0.08]">
                  <img
                    src={imageUrl}
                    alt="Block preview"
                    referrerPolicy="no-referrer"
                    className="max-h-48 w-full object-cover"
                  />
                </div>
              )}

              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={processing}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 text-xs font-medium text-[#F4F4F5] hover:border-white/[0.26]"
                >
                  {processing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{imageUrl ? 'Replace photo' : 'Upload photo'}</span>
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="text-xs text-[#A1A1AA] hover:text-white"
                  >
                    Remove
                  </button>
                )}
              </div>

              <input
                type="text"
                value={imageUrl.startsWith('data:') ? '' : imageUrl}
                onChange={(event) => {
                  setImageUrl(event.target.value);
                  setError('');
                }}
                placeholder="Or paste image URL (https://...)"
                aria-label="Block image URL"
                className="h-9 w-full rounded-lg border border-white/[0.12] bg-[#16161A] px-3 text-xs text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
              />

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">Frame shape</span>
                <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111114] p-1">
                  {(
                    [
                      { id: 'wide', label: 'Wide' },
                      { id: 'square', label: 'Square' },
                      { id: 'portrait', label: 'Portrait' },
                      { id: 'auto', label: 'Natural' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setImageAspect(opt.id)}
                      className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${
                        imageAspect === opt.id
                          ? 'bg-white/[0.14] text-white'
                          : 'text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Title / label */}
          <div>
            <label htmlFor="block-title-input" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
              {type === 'quote'
                ? 'Author / attribution (optional)'
                : type === 'divider'
                  ? 'Center label (optional)'
                  : 'Heading / caption (optional)'}
            </label>
            <input
              id="block-title-input"
              type="text"
              maxLength={LIMITS.BLOCK_TITLE_MAX}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError('');
              }}
              placeholder={
                type === 'quote'
                  ? 'Konek Studio'
                  : type === 'divider'
                    ? 'Featured'
                    : 'About us'
              }
              className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          {/* Body text */}
          {type !== 'divider' && (
            <div>
              <label htmlFor="block-body-input" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                {type === 'quote' ? 'Quote text' : type === 'image' ? 'Caption (optional)' : 'Text'}
              </label>
              <textarea
                id="block-body-input"
                rows={type === 'image' ? 2 : 4}
                maxLength={LIMITS.BLOCK_BODY_MAX}
                value={body}
                onChange={(event) => {
                  setBody(event.target.value);
                  setError('');
                }}
                placeholder={
                  type === 'quote'
                    ? 'Write a short quote or announcement...'
                    : 'Write anything you want visitors to read...'
                }
                className="w-full resize-none rounded-lg border border-white/[0.1] bg-[#16161A] p-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          )}

          {/* Optional clickable link */}
          {type !== 'divider' && type !== 'quote' && (
            <div>
              <label htmlFor="block-link-input" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Link URL (optional)
              </label>
              <input
                id="block-link-input"
                type="text"
                maxLength={LIMITS.URL_MAX}
                value={linkUrl}
                onChange={(event) => {
                  setLinkUrl(event.target.value);
                  setError('');
                }}
                placeholder="https://..."
                className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#16161A] px-3 text-sm text-[#F4F4F5] placeholder:text-[#71717A] focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          )}

          {/* Alignment + Visibility */}
          {type !== 'divider' && (
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090B] p-1">
                {(['left', 'center'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setAlign(option)}
                    className={`h-7 rounded-md px-3 text-xs font-medium capitalize transition-colors ${
                      align === option
                        ? 'bg-white/[0.14] text-white'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#D4D4D8]">
                <input
                  type="checkbox"
                  checked={visible}
                  onChange={(event) => setVisible(event.target.checked)}
                  className="h-4 w-4 accent-[#F59E0B]"
                />
                <span>Visible</span>
              </label>
            </div>
          )}

          {/* Optional per-block color overrides */}
          {(type === 'text' || type === 'quote' || type === 'callout') && (
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#A1A1AA]">Card color</span>
                  {bgColor && (
                    <button
                      type="button"
                      onClick={() => setBgColor('')}
                      className="text-[11px] text-[#A1A1AA] hover:text-white"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-[#18181B]">
                    <input
                      type="color"
                      value={bgColor || '#1E1E24'}
                      onChange={(event) => setBgColor(event.target.value)}
                      aria-label="Custom block card color"
                      className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <span className="truncate text-[11px] tabular-nums text-[#D4D4D8]">
                    {bgColor || 'Default'}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#A1A1AA]">Text color</span>
                  {textColor && (
                    <button
                      type="button"
                      onClick={() => setTextColor('')}
                      className="text-[11px] text-[#A1A1AA] hover:text-white"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-white/20 bg-[#18181B]">
                    <input
                      type="color"
                      value={textColor || '#F4F4F5'}
                      onChange={(event) => setTextColor(event.target.value)}
                      aria-label="Custom block text color"
                      className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <span className="truncate text-[11px] tabular-nums text-[#D4D4D8]">
                    {textColor || 'Default'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {error && <p className="text-xs text-[#F87171]">{error}</p>}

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
                disabled={saving || processing}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#F4F4F5] px-5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F59E0B] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save block'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
