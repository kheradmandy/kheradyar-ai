/**
 * Frontend Anti-Copying, Anti-Scraping & UI Intellectual Property Protection
 * Preserves full copying/editing functionality inside user inputs and AI-generated legal outputs.
 */

const ALLOWED_COPY_SELECTOR = [
    'input',
    'textarea',
    'select',
    '[contenteditable="true"]',
    '.article-content',
    '.article-response',
    '.markdown-body',
    '[data-boxed-segment="true"]',
    '[data-allow-copy="true"]',
    '.select-all',
].join(', ');

function nodeMatchesAllowed(node: EventTarget | Node | null): boolean {
    if (!node) return false;
    let el: Element | null = null;
    if (node instanceof Element) {
        el = node;
    } else if (node instanceof Node) {
        el = node.parentElement;
    }
    if (!el) return false;
    return Boolean(el.closest(ALLOWED_COPY_SELECTOR));
}

function isAllowedCopyContext(target: EventTarget | null): boolean {
    if (nodeMatchesAllowed(target)) return true;
    if (typeof document !== 'undefined' && document.activeElement && nodeMatchesAllowed(document.activeElement)) {
        return true;
    }
    if (typeof window !== 'undefined' && window.getSelection) {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && sel.anchorNode && nodeMatchesAllowed(sel.anchorNode)) {
            return true;
        }
    }
    return false;
}

export function installAntiCopyProtection(isOwner: boolean): () => void {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
        return () => {};
    }

    if (document.body) {
        document.body.classList.toggle('kheradyar-protected', !isOwner);
    }

    if (isOwner) {
        return () => {};
    }

    const handleContextMenu = (e: MouseEvent) => {
        if (!isAllowedCopyContext(e.target)) {
            e.preventDefault();
        }
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
        if (!isAllowedCopyContext(e.target)) {
            e.preventDefault();
        }
    };

    const handleDragStart = (e: DragEvent) => {
        if (!isAllowedCopyContext(e.target)) {
            e.preventDefault();
        }
    };

    const handleSelectStart = (e: Event) => {
        if (!isAllowedCopyContext(e.target)) {
            e.preventDefault();
        }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        const key = (e.key || '').toLowerCase();
        const mod = e.ctrlKey || e.metaKey;

        // Block DevTools / View Source / Save Page / Print UI Chrome shortcuts
        if (
            e.key === 'F12' ||
            (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 'k')) ||
            (mod && (key === 'u' || key === 's' || key === 'p'))
        ) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }

        // Block Ctrl/Cmd+A (Select All) outside user inputs and legal outputs
        if (mod && key === 'a' && !isAllowedCopyContext(e.target)) {
            e.preventDefault();
        }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
        document.removeEventListener('contextmenu', handleContextMenu);
        document.removeEventListener('copy', handleCopyOrCut);
        document.removeEventListener('cut', handleCopyOrCut);
        document.removeEventListener('dragstart', handleDragStart);
        document.removeEventListener('selectstart', handleSelectStart);
        document.removeEventListener('keydown', handleKeyDown, { capture: true });
        if (document.body) {
            document.body.classList.remove('kheradyar-protected');
        }
    };
}
