// Toolbar icon opens the side panel. The right-click menu and Alt+Shift+S send the
// selected text to it through storage.session, which is cleared when the browser closes.
import { selectionFromTab, type SelectionResult } from './selection.ts';

const MENU = 'sp-mark';

chrome.runtime.onInstalled.addListener(() => {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  void chrome.contextMenus.removeAll().then(() => {
    chrome.contextMenus.create({ id: MENU, title: 'Mark stress in StressPrompter', contexts: ['selection'] });
  });
});

const send = (r: SelectionResult) => chrome.storage.session.set({ pending: { ...r, at: Date.now() } });

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU || !tab) return;
  // open() has to run inside the click, before any await.
  void chrome.sidePanel.open({ windowId: tab.windowId });
  const text = (info.selectionText ?? '').trim();
  void (text ? send({ ok: true, text }) : selectionFromTab(tab).then(send));
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command !== 'mark-selection' || !tab) return;
  void chrome.sidePanel.open({ windowId: tab.windowId });
  void selectionFromTab(tab).then(send);
});
