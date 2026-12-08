/**
 * Robust Text Selection Popover Geometry & Containment Utilities
 * Ensures the floating selection action bar reliably appears for mouse drag
 * (including releases outside text margins), double/triple clicks, keyboard
 * selection, and touch handles, and stays clamped inside the visible viewport.
 */

export interface SelectionPopoverState {
  x: number;
  y: number;
  text: string;
  placeBelow: boolean;
}

const INTERACTIVE_SKIP_SELECTOR = 'button, input, textarea, select, [role="button"], .selection-popover';

function toElement(node: Node | null): Element | null {
  if (!node) return null;
  if (node instanceof Element) return node;
  return node.parentElement;
}

function isNodeEligibleForSelection(node: Node | null, rootContainer: HTMLElement): boolean {
  const el = toElement(node);
  if (!el) return false;
  if (!rootContainer.contains(el)) return false;

  // Never trigger selection toolbar if the user started selecting a button or UI control
  const skipEl = el.closest(INTERACTIVE_SKIP_SELECTOR);
  if (skipEl && rootContainer.contains(skipEl)) {
    return false;
  }

  // Allow boxed draft body content (select-text) while skipping .select-none box header toolbars
  const noSelectEl = el.closest('.select-none');
  if (noSelectEl && rootContainer.contains(noSelectEl) && !el.closest('.select-text')) {
    return false;
  }

  return true;
}

function getBestVisibleBoundingRect(range: Range): {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
} | null {
  if (typeof window === 'undefined') return null;

  const rawClientRects = Array.from(range.getClientRects()).filter(
    (r) => r.width > 0.5 || r.height > 0.5
  );

  const fallbackRect = range.getBoundingClientRect();
  const nonZeroFallback =
    fallbackRect && (fallbackRect.width > 0.5 || fallbackRect.height > 0.5)
      ? [fallbackRect]
      : [];

  const candidateRects = rawClientRects.length > 0 ? rawClientRects : nonZeroFallback;
  if (candidateRects.length === 0) return null;

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Prefer lines intersecting the visible viewport so multi-paragraph tall selections stay anchored on screen
  const visibleRects = candidateRects.filter(
    (r) => r.bottom > 56 && r.top < vh - 56 && r.right > 0 && r.left < vw
  );
  const rectsToMeasure = visibleRects.length > 0 ? visibleRects : candidateRects;

  let minLeft = Infinity;
  let maxRight = -Infinity;
  let minTop = Infinity;
  let maxBottom = -Infinity;

  for (const r of rectsToMeasure) {
    if (r.left < minLeft) minLeft = r.left;
    if (r.right > maxRight) maxRight = r.right;
    if (r.top < minTop) minTop = r.top;
    if (r.bottom > maxBottom) maxBottom = r.bottom;
  }

  if (!Number.isFinite(minLeft) || !Number.isFinite(minTop)) return null;

  return {
    left: minLeft,
    right: maxRight,
    top: minTop,
    bottom: maxBottom,
    width: Math.max(0, maxRight - minLeft),
    height: Math.max(0, maxBottom - minTop),
  };
}

export function extractSelectionPopoverState(
  rootContainer: HTMLElement | null,
  options?: { headerClearance?: number; bottomClearance?: number }
): SelectionPopoverState | null {
  if (typeof window === 'undefined' || !rootContainer) return null;

  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return null;
  }

  const selectedText = selection.toString().trim();
  if (!selectedText) return null;

  const range = selection.getRangeAt(0);
  const anchorOk = isNodeEligibleForSelection(selection.anchorNode, rootContainer);
  const focusOk = isNodeEligibleForSelection(selection.focusNode, rootContainer);
  const ancestorOk = isNodeEligibleForSelection(range.commonAncestorContainer, rootContainer);

  // Accept if selection starts inside the answer or spans into it (even if mouse drifted out on release)
  if (!anchorOk && !focusOk && !ancestorOk) {
    return null;
  }

  const rect = getBestVisibleBoundingRect(range);
  if (!rect || (rect.width < 2 && rect.height < 2)) {
    return null;
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const headerClearance = options?.headerClearance ?? 74;
  const bottomClearance = options?.bottomClearance ?? 82;

  // Estimate half-width conservatively; rendered popover also self-clamps on mount
  const maxAllowedHalfW = Math.max(120, Math.floor((vw - 24) / 2));
  const halfW = Math.min(265, maxAllowedHalfW);
  const rawCenterX = rect.left + rect.width / 2;
  const safeX =
    vw <= halfW * 2 + 24
      ? vw / 2
      : Math.max(halfW + 12, Math.min(vw - halfW - 12, rawCenterX));

  const hasRoomAbove = rect.top >= headerClearance + 56;
  const hasRoomBelow = rect.bottom + 58 <= vh - bottomClearance;

  let safeY: number;
  let placeBelow: boolean;

  if (hasRoomAbove) {
    safeY = Math.min(vh - bottomClearance, Math.max(headerClearance + 50, rect.top - 10));
    placeBelow = false;
  } else if (hasRoomBelow) {
    safeY = Math.max(headerClearance + 6, Math.min(vh - bottomClearance - 48, rect.bottom + 10));
    placeBelow = true;
  } else {
    // Tall selection spanning nearly the entire screen: pin cleanly below the top header bar
    safeY = headerClearance + 8;
    placeBelow = true;
  }

  return {
    x: Math.round(safeX),
    y: Math.round(safeY),
    text: selectedText,
    placeBelow,
  };
}
