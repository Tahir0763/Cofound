/** Present only inside the CoFound desktop app (Electron preload). */
interface DesktopBridge {
  isDesktop: true;
  openKeyDialog: () => Promise<void>;
  keyStatus: () => Promise<{ hasKey: boolean; encrypted: boolean }>;
}
export const desktop: DesktopBridge | undefined = (window as unknown as { cofoundDesktop?: DesktopBridge }).cofoundDesktop;
