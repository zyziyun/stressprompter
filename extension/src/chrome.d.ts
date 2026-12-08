// The few chrome.* APIs the extension uses. Kept local so the repo needs no extra dependency.
declare namespace chrome {
  namespace runtime {
    const onInstalled: { addListener(cb: () => void): void };
    function getURL(path: string): string;
  }
  namespace tabs {
    interface Tab { id?: number; windowId: number; url?: string }
    function query(q: { active: boolean; currentWindow: boolean }): Promise<Tab[]>;
    function create(p: { url: string }): Promise<Tab>;
  }
  namespace storage {
    interface Area {
      get(keys?: string | string[] | null): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
    }
    const local: Area;
    const session: Area;
    const onChanged: { addListener(cb: (changes: Record<string, { newValue?: unknown }>, area: string) => void): void };
  }
  namespace contextMenus {
    function create(p: { id: string; title: string; contexts: string[] }): void;
    function removeAll(): Promise<void>;
    const onClicked: { addListener(cb: (info: { menuItemId: string | number; selectionText?: string }, tab?: tabs.Tab) => void): void };
  }
  namespace commands {
    const onCommand: { addListener(cb: (command: string, tab?: tabs.Tab) => void): void };
  }
  namespace sidePanel {
    function setPanelBehavior(p: { openPanelOnActionClick: boolean }): Promise<void>;
    function open(p: { tabId?: number; windowId?: number }): Promise<void>;
  }
  namespace scripting {
    function executeScript<R>(p: { target: { tabId: number; allFrames?: boolean }; func: () => R }): Promise<{ result?: R; frameId: number }[]>;
  }
}
