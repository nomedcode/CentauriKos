// "Lite" mode is decided before first paint by the script in index.html (reduced motion, data saver,
// or a low-memory / few-core device) and marked as a class on <html>. Lite devices keep every feature
// but skip continuous decorative motion and backdrop blur, which are the costly bits on weak GPUs.
export const LITE = typeof document !== 'undefined' && document.documentElement.classList.contains('lite')

// Mouse-driven effects (parallax) are pointless on touch screens.
export const FINE_POINTER = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
