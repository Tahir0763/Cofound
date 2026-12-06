"""Builds the Figma prototype plan (screens + hotspots) from docs/screenshots/boxes.json.
Output: docs/figma/plan.json, consumed by the Figma build script."""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
boxes = json.load(open(os.path.join(ROOT, 'docs/screenshots/boxes.json'), encoding='utf-8'))

SCREENS = [
    ('S-01', 'Splash and start-up status', ['S-01-default', 'S-01-error']),
    ('S-02', 'Onboarding', ['S-02-step1', 'S-02-step2']),
    ('S-03', 'Login / Sign Up (optional)', ['S-03-default', 'S-03-error', 'S-03-wrong-password', 'S-03-locked']),
    ('S-04', 'Home / My Plans', ['S-04-empty', 'S-04-default', 'S-04-signed-in', 'S-04-loading', 'S-04-error', 'S-04-no-results', 'S-04-delete-confirm', 'S-04-undo-toast']),
    ('S-05', 'Idea Input', ['S-05-default', 'S-05-error', 'S-05-filled']),
    ('S-06', 'AI Consent', ['S-06-default', 'S-06-loading', 'S-06-error']),
    ('S-07', 'Team Floor (AI team progress)', ['S-07-working', 'S-07-waiting', 'S-07-business-working', 'S-07-disagreement', 'S-07-error', 'S-07-complete']),
    ('S-08', 'Agent Office View', ['S-08-default', 'S-08-working', 'S-08-not-started']),
    ('S-09', 'Review and Approve (Approval Gate)', ['S-09-default', 'S-09-confirm', 'S-09-error', 'S-09-empty', 'S-09-business-gate']),
    ('S-10', 'Sources and Confidence Inspector', ['S-10-default', 'S-10-estimate']),
    ('S-11', 'Assumption Editor', ['S-11-default', 'S-11-choice-error', 'S-11-preview', 'S-11-unsaved']),
    ('S-12', 'Final Report Preview (Report and Download)', ['S-12-default', 'S-12-not-ready', 'S-12-loading']),
    ('S-13', 'Download and Success', ['S-13-loading', 'S-13-default', 'S-13-error']),
    ('S-14', 'Settings and Help', ['S-14-default', 'S-14-delete-confirm', 'S-14-help']),
    ('APP', 'App-wide states', ['APP-offline', 'APP-session-expired', 'APP-permission-denied']),
]
OVERLAYS = {'S-09-confirm', 'S-04-delete-confirm', 'S-11-unsaved', 'S-14-delete-confirm'}

# (from, text to find, how to match, destination or 'BACK'/'CLOSE', kind)
LINKS = [
    ('S-01-default', 'Continue', 'eq', 'S-02-step1', 'NAV'),
    ('S-02-step1', 'Next', 'eq', 'S-02-step2', 'NAV'),
    ('S-02-step2', 'Next', 'eq', 'S-04-empty', 'NAV'),
    ('S-02-step2', 'Back', 'eq', 'S-02-step1', 'NAV'),
    ('S-04-empty', 'New Plan', 'eq', 'S-05-default', 'NAV'),
    ('S-05-default', 'Continue', 'eq', 'S-05-error', 'NAV'),
    ('S-05-error', 'e.g. A tiffin', 'start', 'S-05-filled', 'NAV'),
    ('S-05-filled', 'Continue', 'eq', 'S-06-default', 'NAV'),
    ('S-06-default', 'Allow and Start', 'eq', 'S-06-loading', 'NAV'),
    ('S-06-default', 'Cancel and keep draft', 'eq', 'S-04-default', 'NAV'),
    ('S-06-default', 'Back to New Plan', 'eq', 'S-05-filled', 'NAV'),
    ('S-07-working', 'Market Research Agent', 'start', 'S-08-working', 'NAV'),
    ('S-08-working', 'Back to Team Floor', 'eq', 'S-07-working', 'NAV'),
    ('S-07-waiting', 'Review', 'eq', 'S-09-default', 'NAV'),
    ('S-07-waiting', 'Market Research Agent', 'start', 'S-08-default', 'NAV'),
    ('S-08-default', 'Review and Approve', 'eq', 'S-09-default', 'NAV'),
    ('S-08-default', 'Back to Team Floor', 'eq', 'S-07-waiting', 'NAV'),
    ('S-04-default', 'Home Bakery Online Orders', 'start', 'S-09-default', 'NAV'),
    ('S-04-default', 'Student Tiffin Service', 'start', 'S-12-default', 'NAV'),
    ('S-04-default', 'Search plans', 'start', 'S-04-no-results', 'NAV'),
    ('S-04-default', 'More actions for Weekend', 'start', 'S-04-delete-confirm', 'OVERLAY'),
    ('S-04-delete-confirm', 'Delete plan', 'eq', 'S-04-undo-toast', 'NAV'),
    ('S-04-delete-confirm', 'Keep plan', 'eq', 'CLOSE', 'CLOSE'),
    ('S-04-undo-toast', 'Undo', 'eq', 'S-04-default', 'NAV'),
    ('S-04-no-results', 'Clear search', 'eq', 'S-04-default', 'NAV'),
    ('S-04-no-results', 'New Plan', 'eq', 'S-05-default', 'NAV'),
    ('S-04-error', 'Try again', 'eq', 'S-04-default', 'NAV'),
    ('S-09-default', 'Source', 'source', 'S-10-default', 'NAV'),
    ('S-09-default', 'Model estimate', 'start', 'S-10-estimate', 'NAV'),
    ('S-09-default', 'Approve', 'eq', 'S-09-confirm', 'OVERLAY'),
    ('S-09-default', 'Back to Team Floor', 'eq', 'S-07-waiting', 'NAV'),
    ('S-09-confirm', 'Approve and start business plan', 'eq', 'S-07-business-working', 'NAV'),
    ('S-09-confirm', 'Cancel', 'eq', 'CLOSE', 'CLOSE'),
    ('S-09-error', 'Try again', 'eq', 'S-09-confirm', 'OVERLAY'),
    ('S-10-default', 'Back to Review and Approve', 'eq', 'BACK', 'BACK'),
    ('S-10-estimate', 'Back to Review and Approve', 'eq', 'BACK', 'BACK'),
    ('S-04-signed-in', 'Student Tiffin Service', 'start', 'S-12-default', 'NAV'),
    ('S-12-default', 'Download PDF', 'eq', 'S-13-loading', 'NAV'),
    ('S-12-default', 'Download Word', 'eq', 'S-13-loading', 'NAV'),
    ('S-13-default', 'Back to My Plans', 'eq', 'S-04-default', 'NAV'),
    ('S-13-default', 'Back to Report', 'eq', 'S-12-default', 'NAV'),
    ('S-13-error', 'Try again', 'eq', 'S-13-loading', 'NAV'),
    ('S-13-error', 'Back to Report', 'eq', 'S-12-default', 'NAV'),
    ('S-07-disagreement', 'Fix disagreement', 'eq', 'S-11-default', 'NAV'),
    ('S-11-default', 'Save and settle', 'eq', 'S-11-choice-error', 'NAV'),
    ('S-11-choice-error', 'PKR 300', 'start', 'S-11-preview', 'NAV'),
    ('S-11-preview', 'Save and settle', 'eq', 'S-07-complete', 'NAV'),
    ('S-11-preview', 'My Plans', 'eq', 'S-11-unsaved', 'OVERLAY'),
    ('S-11-unsaved', 'Keep editing', 'eq', 'CLOSE', 'CLOSE'),
    ('S-11-unsaved', 'Discard changes', 'eq', 'S-04-default', 'NAV'),
    ('S-07-complete', 'Open report', 'eq', 'S-12-default', 'NAV'),
    ('S-12-not-ready', 'Fix disagreement', 'eq', 'S-11-default', 'NAV'),
    ('S-07-error', 'Try again', 'eq', 'S-07-working', 'NAV'),
    ('S-14-default', 'Delete all my data', 'eq', 'S-14-delete-confirm', 'OVERLAY'),
    ('S-14-default', 'Help', 'eq', 'S-14-help', 'NAV'),
    ('S-14-delete-confirm', 'Keep my data', 'eq', 'CLOSE', 'CLOSE'),
    ('S-14-help', 'Privacy', 'eq', 'S-14-default', 'NAV'),
    ('S-03-error', 'Continue without signing in', 'eq', 'S-04-default', 'NAV'),
    ('S-03-default', 'Continue without signing in', 'eq', 'S-04-default', 'NAV'),
    ('APP-session-expired', 'Sign in again', 'eq', 'S-03-default', 'NAV'),
    ('APP-session-expired', 'Continue as guest', 'eq', 'S-04-default', 'NAV'),
    ('S-01-error', 'Try again', 'eq', 'S-01-default', 'NAV'),
]
TIMEOUTS = [('S-06-loading', 'S-07-working', 1.5), ('S-13-loading', 'S-13-default', 1.5), ('S-04-loading', 'S-04-default', 1.5), ('S-12-loading', 'S-12-default', 1.5)]

shell = {s for _, _, ss in SCREENS for s in ss if s not in OVERLAYS and not s.startswith(('S-01', 'S-02'))}
GLOBAL = [('My Plans', 'S-04-default'), ('Settings and Help', 'S-14-default')]


def find(frame, text, how):
    for b in boxes.get(frame, []):
        t = b['t']
        if (how == 'eq' and t == text) or (how == 'start' and t.startswith(text)) or (how == 'source' and t.startswith('Source:')):
            return b
    return None


links, missing = [], []
for f, text, how, to, kind in LINKS:
    b = find(f, text, how)
    if not b:
        missing.append((f, text))
        continue
    links.append({'from': f, 'name': text, 'x': b['x'], 'y': b['y'], 'w': b['w'], 'h': b['h'], 'to': to, 'kind': kind})
for f in sorted(shell):
    for text, to in GLOBAL:
        if f == to:
            continue
        if any(l['from'] == f and l['name'] == text for l in links):
            continue
        b = next((b for b in boxes.get(f, []) if b['t'] == text and b['x'] < 248), None)
        if b:
            links.append({'from': f, 'name': text, 'x': b['x'], 'y': b['y'], 'w': b['w'], 'h': b['h'], 'to': to, 'kind': 'NAV'})

plan = {
    'screens': [{'id': sid, 'name': name, 'states': states} for sid, name, states in SCREENS],
    'overlays': sorted(OVERLAYS),
    'links': links,
    'timeouts': [{'from': a, 'to': b, 's': s} for a, b, s in TIMEOUTS],
    'flows': [
        {'name': 'Onboarding (first launch)', 'start': 'S-01-default'},
        {'name': 'T1 Start a new plan from my business idea', 'start': 'S-04-empty'},
        {'name': 'T2 Approve the market research', 'start': 'S-04-default'},
        {'name': 'T3 Download my saved plan as a PDF', 'start': 'S-04-signed-in'},
        {'name': 'T3b Settle a disagreement before download', 'start': 'S-07-disagreement'},
    ],
}
os.makedirs(os.path.join(ROOT, 'docs/figma'), exist_ok=True)
json.dump(plan, open(os.path.join(ROOT, 'docs/figma/plan.json'), 'w'), separators=(',', ':'))
n = sum(len(s['states']) for s in plan['screens'])
print('frames', n, 'links', len(links), 'missing', missing)
