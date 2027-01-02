import { type CSSProperties } from "react";
import { type AppOrderStore } from "./appOrder.js";
import { type AppLink } from "./apps.js";
interface AppSwitcherProps {
    apps: AppLink[];
    /** `apps` as the host passed them, before an order saved on this page. */
    hostApps: AppLink[];
    currentSlug?: string;
    /** Identifies the person, so a saved order never shows on another account's menu. */
    who: string;
    /** Where to save. `null` hides Edit. */
    store: AppOrderStore | null;
    editing: boolean;
    onEditingChange: (editing: boolean) => void;
    /** Told whether there are unsaved changes, so an outside click does not drop them. */
    onDirtyChange: (dirty: boolean) => void;
    /** Widest the menu may be, in px; a change re-fits the grid. */
    maxWidth?: number;
}
/**
 * The "Switch app" section of {@link ProfileMenu}: the person's apps in two
 * content-sized columns, read left to right then down, and an edit mode that
 * rearranges them by mouse, touch or keyboard.
 *
 * Tiles are links only outside edit mode, so nothing can launch while editing.
 */
export declare function AppSwitcher({ apps, hostApps, currentSlug, who, store, editing, onEditingChange, onDirtyChange, maxWidth, }: AppSwitcherProps): import("react").JSX.Element;
/** Text that wraps to the menu's width instead of setting it. */
export declare const ownWidth: CSSProperties;
export {};
