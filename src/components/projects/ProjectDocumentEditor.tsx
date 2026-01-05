'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { X, Trash2, FileText, Check, Loader2 } from 'lucide-react';

interface ProjectDocument {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface ProjectDocumentEditorProps {
  projectId: string;
  document: ProjectDocument | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (doc: ProjectDocument) => void;
  onDelete: (docId: string) => void;
}

export function ProjectDocumentEditor({
  projectId,
  document,
  isOpen,
  onClose,
  onSave,
  onDelete,
}: ProjectDocumentEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasChangesRef = useRef(false);

  // Initialize form with document data
  useEffect(() => {
    if (document) {
      setTitle(document.title);
      setContent(document.content);
    } else {
      setTitle('Untitled');
      setContent('');
    }
    hasChangesRef.current = false;
  }, [document]);

  // Auto-save function with debouncing
  const saveDocument = useCallback(async () => {
    if (!hasChangesRef.current) return;

    setIsSaving(true);

    try {
      if (document) {
        // Update existing document
        const response = await fetch(`/api/projects/${projectId}/documents/${document.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, content }),
        });

        if (response.ok) {
          const updated = await response.json();
          onSave(updated);
          hasChangesRef.current = false;
          setShowSaved(true);
          setTimeout(() => setShowSaved(false), 2000);
        }
      }
    } catch (error) {
      console.error('Failed to save document:', error);
    } finally {
      setIsSaving(false);
    }
  }, [document, projectId, title, content, onSave]);

  // Handle content changes with debounced auto-save
  const handleChange = useCallback((newTitle: string, newContent: string) => {
    setTitle(newTitle);
    setContent(newContent);
    hasChangesRef.current = true;

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Set new timeout for auto-save (1.5 seconds after typing stops)
    saveTimeoutRef.current = setTimeout(() => {
      saveDocument();
    }, 1500);
  }, [saveDocument]);

  // Save on blur
  const handleBlur = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveDocument();
  }, [saveDocument]);

  // Handle delete
  const handleDelete = async () => {
    if (!document) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/documents/${document.id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        onDelete(document.id);
        onClose();
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={() => {
          handleBlur();
          onClose();
        }}
      />

      {/* Modal */}
      <div className="relative w-full max-w-3xl h-[80vh] bg-[var(--background)] rounded-lg border border-[var(--border)] shadow-xl flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--muted)]" />
            <span className="text-sm text-[var(--muted)]">Document</span>

            {/* Save status */}
            <div className="flex items-center gap-1 ml-2">
              {isSaving && (
                <span className="flex items-center gap-1 text-xs text-[var(--muted)]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Saving...
                </span>
              )}
              {showSaved && !isSaving && (
                <span className="flex items-center gap-1 text-xs text-green-500">
                  <Check className="w-3 h-3" />
                  Saved
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {document && (
              <>
                {showDeleteConfirm ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--muted)]">Delete document?</span>
                    <button
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors disabled:opacity-50"
                    >
                      {isDeleting ? 'Deleting...' : 'Confirm'}
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-2 py-1 text-xs bg-[var(--card)] text-[var(--foreground)] rounded hover:bg-[var(--card-hover)] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="p-1.5 text-[var(--muted)] hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
                    title="Delete document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}

            <button
              onClick={() => {
                handleBlur();
                onClose();
              }}
              className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--card-hover)] rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Title */}
        <div className="px-6 py-4 border-b border-[var(--border)]">
          <input
            type="text"
            value={title}
            onChange={(e) => handleChange(e.target.value, content)}
            onBlur={handleBlur}
            placeholder="Untitled"
            className="w-full text-2xl font-semibold bg-transparent border-none outline-none placeholder:text-[var(--muted)]"
          />
          {document && (
            <p className="text-xs text-[var(--muted)] mt-1">
              Last updated {new Date(document.updatedAt).toLocaleString()}
            </p>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          <textarea
            value={content}
            onChange={(e) => handleChange(title, e.target.value)}
            onBlur={handleBlur}
            placeholder="Start writing... (Markdown supported)"
            className={cn(
              'w-full h-full min-h-[300px] resize-none',
              'bg-transparent border-none outline-none',
              'font-mono text-sm leading-relaxed',
              'placeholder:text-[var(--muted)]'
            )}
          />
        </div>
      </div>
    </div>
  );
}
