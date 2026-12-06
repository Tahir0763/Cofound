"""Injects tokens + the prototype plan into docs/figma/build.template.js -> docs/figma/build.js (for use_figma)."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
plan = json.load(open(os.path.join(ROOT, 'docs/figma/plan.json'), encoding='utf-8'))

# name, hex, css var, scope (f fill, t text, s stroke, a all-three), role, text-on, ratio  (role != '' => shown as swatch)
colors = [
    ['primary', '#4338CA', '--c-primary', 'a', 'Main buttons, active nav, links', 'White text', '7.90:1'],
    ['primary-pressed', '#3730A3', '--c-primary-hover', 'a', 'Pressed / hover state', 'White text', '9.93:1'],
    ['primary-tint', '#EEF0FF', '--c-primary-tint', 'f', 'Selected backgrounds', 'Primary text', '6.98:1'],
    ['secondary', '#0F766E', '--c-secondary', 'a', 'Market desk, Source badges', 'White text', '5.47:1'],
    ['secondary-tint', '#E6F4F2', '--c-secondary-tint', 'f', '', '', ''],
    ['bg', '#F6F7FB', '--c-bg', 'f', 'App background', 'Text #1B1D2E', '15.55:1'],
    ['surface', '#FFFFFF', '--c-surface', 'a', 'Cards, sidebar, dialogs', 'Text #1B1D2E', '16.64:1'],
    ['surface-2', '#F3F3FA', '--c-surface-2', 'f', '', '', ''],
    ['text', '#1B1D2E', '--c-text', 'a', 'Body text and headings', 'on Surface', '16.64:1'],
    ['text-muted', '#52566E', '--c-text-muted', 't', 'Hints and captions', 'on Background', '6.73:1'],
    ['border', '#E2E4EE', '--c-border', 's', '', '', ''],
    ['border-strong', '#8B8FA8', '--c-border-strong', 's', 'Input borders (non-text)', 'vs White', '3.19:1'],
    ['error', '#B42318', '--c-error', 'a', 'Errors — always with icon + words', 'on Error tint', '6.05:1'],
    ['error-bg', '#FEF3F2', '--c-error-bg', 'f', '', '', ''],
    ['success', '#067647', '--c-success', 'a', 'Complete, saved', 'on Success tint', '5.40:1'],
    ['success-bg', '#ECFDF3', '--c-success-bg', 'f', '', '', ''],
    ['warning', '#B54708', '--c-warning', 'a', 'Waiting for you, low confidence', 'on Warning tint', '5.20:1'],
    ['warning-bg', '#FFFAEB', '--c-warning-bg', 'f', '', '', ''],
    ['info', '#175CD3', '--c-info', 'a', 'Working, moderate confidence', 'on Info tint', '5.57:1'],
    ['info-bg', '#EFF8FF', '--c-info-bg', 'f', '', '', ''],
    ['disabled-bg', '#ECEDF3', '--c-disabled-bg', 'f', 'Disabled controls', 'Text #6B6F86', '4.24:1'],
    ['disabled-text', '#6B6F86', '--c-disabled-text', 't', '', '', ''],
    ['on-primary', '#FFFFFF', '--c-on-primary', 't', '', '', ''],
    ['inverse', '#1B1D2E', '--c-inverse', 'f', '', '', ''],
    ['success-on-dark', '#75E0A7', '--c-success-on-dark', 'a', '', '', ''],
    ['error-on-dark', '#FDA29B', '--c-error-on-dark', 'a', '', '', ''],
    ['info-on-dark', '#C7CBFF', '--c-info-on-dark', 'a', '', '', ''],
    ['accent', '#FDB022', '--c-accent', 'f', '', '', ''],
]
numbers = [['space/0', 0, 'g'], ['space/1', 4, 'g'], ['space/2', 8, 'g'], ['space/3', 12, 'g'], ['space/4', 16, 'g'], ['space/5', 24, 'g'], ['space/6', 32, 'g'], ['space/7', 40, 'g'], ['space/8', 48, 'g'], ['space/9', 64, 'g'],
           ['radius/button', 10, 'r'], ['radius/card', 16, 'r'], ['radius/pill', 999, 'r']]
type_ = [['Display', 'Bold', 32, 40, 'splash, page groups'], ['Heading 1', 'Bold', 28, 34, 'screen titles'], ['Heading 2', 'Semi Bold', 20, 26, 'card titles'], ['Heading 3', 'Semi Bold', 17, 24, 'sub-headings'],
         ['Body', 'Regular', 16, 24, 'reading text'], ['Label', 'Semi Bold', 15, 20, 'field labels, nav'], ['Caption', 'Medium', 14, 20, 'hints, meta'], ['Button', 'Semi Bold', 16, 20, 'buttons'], ['Micro', 'Semi Bold', 13, 16, 'chips, badges']]

kinds = {'NAV': 'N', 'OVERLAY': 'O', 'BACK': 'B', 'CLOSE': 'C'}
links = [[l['from'], l['x'], l['y'], l['w'], l['h'], l['to'], kinds[l['kind']], l['name'][:28]] for l in plan['links']]
ab = [
    ['Home (S-04)', 'S-04-default', 'ALT-home-b', 'Real decision: layout and grouping. A = one searchable list (table) sorted by last edit, one New Plan action. B = a board with four status columns and a quick-action grid (New Plan, Continue last plan, Help).'],
    ['Idea Input (S-05, task T1)', 'S-05-filled', 'ALT-idea-b', 'Real decision: input method and order. A = all five questions on one guided form with a “What happens next” panel. B = a one-question-at-a-time wizard with a progress bar.'],
    ['Review and Approve (S-09, task T2)', 'S-09-default', 'ALT-review-b', 'Real decision: how approval is earned. A = summary + labelled claims + a decision panel (Approve opens a confirmation). B = a claims checklist; Approve unlocks only after every claim is ticked, in a sticky bottom bar.'],
]
data = {
    'colors': colors, 'numbers': numbers, 'type': type_, 'links': links,
    'timeouts': [[t['from'], t['to'], t['s']] for t in plan['timeouts']],
    'flows': [[f['name'], f['start']] for f in plan['flows']],
    'screens': plan['screens'], 'ab': ab,
}
src = open(os.path.join(ROOT, 'docs/figma/build.template.js'), encoding='utf-8').read()
out = src.replace('__DATA__', json.dumps(data, separators=(',', ':'), ensure_ascii=False))
open(os.path.join(ROOT, 'docs/figma/build.js'), 'w', encoding='utf-8').write(out)
print('chars', len(out))
