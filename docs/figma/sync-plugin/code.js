// CoFound Sync — updates the CoFound Figma file to theme v2:
//  1) recolours the "CoFound tokens" colour variables (every component bound to them updates), and
//  2) replaces each hi-fi screen frame's image with the latest screenshot from the GitHub repository.
// Figma desktop: Plugins → Development → Import plugin from manifest… → pick this folder's manifest.json → run it.
const RAW = 'https://raw.githubusercontent.com/Tahir0763/Cofound/main/docs/screenshots/';
const COLORS = {
  'color/primary': '#5B4CF0', 'color/primary-pressed': '#4338CA', 'color/primary-tint': '#EEEDFE',
  'color/secondary': '#0B7A76', 'color/secondary-tint': '#E6F6F5', 'color/bg': '#F5F7FB', 'color/surface': '#FFFFFF',
  'color/surface-2': '#F2F4FA', 'color/text': '#0B1020', 'color/text-muted': '#586179', 'color/border': '#E6E9F2',
  'color/border-strong': '#8A92AD', 'color/error': '#C0263B', 'color/error-bg': '#FFF1F3', 'color/success': '#08805A',
  'color/success-bg': '#E9FBF3', 'color/warning': '#B4530A', 'color/warning-bg': '#FFF7E8', 'color/info': '#1D62D6',
  'color/info-bg': '#EEF5FF', 'color/disabled-bg': '#ECEEF4', 'color/disabled-text': '#6B7186', 'color/inverse': '#0E1430',
  'color/accent': '#F59E0B',
};
const AB = { 'Home (S-04) — Version A': 'S-04-default', 'Home (S-04) — Version B': 'ALT-home-b', 'Idea Input (S-05, task T1) — Version A': 'S-05-filled', 'Idea Input (S-05, task T1) — Version B': 'ALT-idea-b', 'Review and Approve (S-09, task T2) — Version A': 'S-09-default', 'Review and Approve (S-09, task T2) — Version B': 'ALT-review-b' };
const hex = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });

(async () => {
  let vars = 0, images = 0, failed = [];
  for (const v of await figma.variables.getLocalVariablesAsync('COLOR')) {
    if (COLORS[v.name]) {
      const col = await figma.variables.getVariableCollectionByIdAsync(v.variableCollectionId);
      v.setValueForMode(col.modes[0].modeId, hex(COLORS[v.name]));
      vars++;
    }
  }
  await figma.loadAllPagesAsync();
  const rects = figma.root.findAllWithCriteria({ types: ['RECTANGLE'] }).filter((r) => r.name === 'Screen (hi-fi export)');
  for (const r of rects) {
    const frame = r.parent;
    const key = AB[frame.name] || (frame.name.match(/— ((?:S-\d\d|APP)-[a-z0-9-]+)$/) || [])[1];
    if (!key) continue;
    try {
      const img = await figma.createImageAsync(RAW + key + '.png');
      r.locked = false;
      r.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: 'FILL' }];
      r.locked = true;
      images++;
    } catch (e) {
      failed.push(key);
    }
  }
  figma.closePlugin(`CoFound Sync: ${vars} colour variables and ${images} screens updated${failed.length ? ` (${failed.length} failed: ${failed.slice(0, 3).join(', ')})` : ''}.`);
})();
