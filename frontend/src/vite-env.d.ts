/// <reference types="vite/client" />

interface Window {
  showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
  showSaveFilePicker?: (options?: unknown) => Promise<FileSystemFileHandle>;
}
