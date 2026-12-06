import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Text } from 'pixi.js';
import type { AgentId, StageStatus } from '../lib/types';

/**
 * The Team Floor: one open-plan office drawn with PixiJS (FR-11). Four AI teammates live in it and behave
 * according to their real state — typing while working, walking to the bookshelf / whiteboard / printer,
 * standing with the report when it waits for approval, relaxing with tea when done, scratching their head on
 * an error, chatting at the tea counter before they start. The Project Manager patrols the desks.
 * Documents fly between desks on every hand-off. Windows follow the real time of day.
 *
 * Everything readable or clickable is HTML (agent cards and hit areas in TeamFloor.tsx); the canvas is
 * decorative (aria-hidden). "Reduce motion" freezes all movement and places each teammate at their spot.
 */

export const OFFICE_W = 1000;
export const OFFICE_H = 560;
const WALL = 205; // y where the floor starts
const AISLE_Y = 392; // middle aisle between desk rows
const SPEED = 95; // logical px per second

type Pt = { x: number; y: number };
export const DESKS: Record<AgentId, Pt> = {
  market: { x: 330, y: 330 },
  business: { x: 670, y: 330 },
  finance: { x: 330, y: 482 },
  pm: { x: 670, y: 482 },
};
const COLOR: Record<AgentId, number> = { market: 0x0b7a76, business: 0x5145e5, finance: 0xc2560c, pm: 0xc0306b };
const LABEL: Record<AgentId, string> = { market: 'Market Research', business: 'Business Plan', finance: 'Finance', pm: 'Project Manager' };
const SPOT = {
  whiteboard: { x: 118, y: 242 },
  bookshelf: { x: 890, y: 246 },
  printer: { x: 842, y: 506 },
  coffee: [
    { x: 172, y: 500 },
    { x: 206, y: 532 },
    { x: 140, y: 538 },
    { x: 232, y: 498 },
  ],
};
const seatOf = (a: AgentId): Pt => ({ x: DESKS[a].x + 14, y: DESKS[a].y - 9 });
const sideOf = (a: AgentId): Pt => ({ x: DESKS[a].x < 500 ? 452 : 548, y: DESKS[a].y + 14 });

/** Hit areas for the HTML overlay, in percent of the office. */
export function deskArea(a: AgentId) {
  const d = DESKS[a];
  return { left: ((d.x - 118) / OFFICE_W) * 100, top: ((d.y - 150) / OFFICE_H) * 100, width: (250 / OFFICE_W) * 100, height: (178 / OFFICE_H) * 100 };
}

type Pose = 'stand' | 'walk' | 'sit-type' | 'sit-relax' | 'present' | 'read' | 'draw' | 'print' | 'think' | 'chat' | 'check';

/* ======================================================================== person */
interface Look {
  skin: number;
  hair: number;
  style: 'long' | 'short' | 'hijab' | 'grey';
  glasses?: boolean;
}
const LOOKS: Record<AgentId, Look> = {
  market: { skin: 0xd9a47a, hair: 0x2a1a12, style: 'long' },
  business: { skin: 0xc2875c, hair: 0x1f1712, style: 'short' },
  finance: { skin: 0xe2b48c, hair: 0x8e3b46, style: 'hijab' },
  pm: { skin: 0xb47650, hair: 0x5a4d44, style: 'grey', glasses: true },
};

class Person {
  root = new Container();
  shadow = new Graphics();
  body = new Container();
  legL = new Container();
  legR = new Container();
  armL = new Container();
  armR = new Container();
  foreL = new Container();
  foreR = new Container();
  head = new Container();
  eyes = new Graphics();
  prop = new Graphics(); // book / paper / mug / clipboard in the right hand
  bubble = new Container();
  bubbleIcon = new Graphics();
  x = 0;
  y = 0;
  path: Pt[] = [];
  pose: Pose = 'stand';
  t = Math.random() * 10;
  blinkAt = 2 + Math.random() * 3;
  facing = 1;
  sitting = false;

  id: AgentId;
  constructor(id: AgentId) {
    this.id = id;
    const look = LOOKS[id];
    const shirt = COLOR[id];
    this.shadow.ellipse(0, 0, 20, 5).fill({ color: 0x000000, alpha: 0.16 });
    this.root.addChild(this.shadow, this.body);
    this.root.scale.set(1.22); // people read clearly at the office's usual on-screen size

    // legs (pivot at hip)
    for (const [leg, x] of [[this.legL, -7], [this.legR, 7]] as const) {
      const g = new Graphics();
      g.roundRect(-4.5, 0, 9, 30, 3).fill(0x2f3346);
      g.ellipse(1.5, 31, 6.5, 3.4).fill(0x1b1d2e);
      leg.addChild(g);
      leg.position.set(x, -33);
      this.body.addChild(leg);
    }
    // torso
    const torso = new Graphics();
    torso.roundRect(-16, -74, 32, 44, 11).fill(shirt);
    torso.poly([-6, -74, 0, -64, 6, -74]).fill(0xffffff);
    torso.rect(-16, -36, 32, 6).fill({ color: 0x000000, alpha: 0.12 });
    if (id === 'business') torso.poly([-2, -66, 2, -66, 3, -48, 0, -44, -3, -48]).fill(0x1b1d2e); // tie
    this.body.addChild(torso);
    // arms: shoulder pivot, upper arm + forearm + hand
    for (const [arm, fore, x] of [[this.armL, this.foreL, -16], [this.armR, this.foreR, 16]] as const) {
      const up = new Graphics().roundRect(-4.5, -2, 9, 22, 4).fill(shirt);
      const fg = new Graphics();
      fg.roundRect(-3.8, 0, 7.6, 18, 3.5).fill(shirt);
      fg.circle(0, 20, 4.6).fill(look.skin);
      fore.addChild(fg);
      fore.position.set(0, 18);
      arm.addChild(up, fore);
      arm.position.set(x, -68);
      this.body.addChild(arm);
    }
    this.foreR.addChild(this.prop);
    // head
    const neck = new Graphics().rect(-4, -6, 8, 8).fill(look.skin);
    const hairBack = new Graphics();
    const face = new Graphics();
    const hairFront = new Graphics();
    if (look.style === 'long') {
      hairBack.roundRect(-15, -14, 30, 34, 12).fill(look.hair);
      hairFront.arc(0, -2, 14, Math.PI, 0).fill(look.hair);
      hairFront.ellipse(-6, -11, 9, 5).fill(look.hair);
    } else if (look.style === 'hijab') {
      hairBack.roundRect(-18, -18, 36, 44, 16).fill(look.hair);
      hairBack.poly([-18, 14, 18, 14, 24, 30, -24, 30]).fill(look.hair);
    } else {
      hairFront.arc(0, -3, 14.5, Math.PI * 1.02, -0.02).fill(look.hair);
      hairFront.rect(-14, -6, 4, 6).fill(look.hair);
      hairFront.rect(10, -6, 4, 6).fill(look.hair);
    }
    face.circle(0, 0, 13).fill(look.skin);
    face.arc(0, 4, 4.5, 0.25, Math.PI - 0.25).stroke({ width: 1.6, color: 0x7a3a2a, cap: 'round' });
    face.circle(-8.5, 3, 2.2).fill({ color: 0xe57373, alpha: 0.25 });
    face.circle(8.5, 3, 2.2).fill({ color: 0xe57373, alpha: 0.25 });
    this.eyes.circle(-4.6, -1.5, 1.9).fill(0x1b1d2e).circle(4.6, -1.5, 1.9).fill(0x1b1d2e);
    const extras = new Graphics();
    if (look.glasses) extras.circle(-4.8, -1.5, 4.2).stroke({ width: 1.3, color: 0x1b1d2e }).circle(4.8, -1.5, 4.2).stroke({ width: 1.3, color: 0x1b1d2e }).moveTo(-0.6, -1.5).lineTo(0.6, -1.5).stroke({ width: 1.3, color: 0x1b1d2e });
    this.head.addChild(neck, hairBack, face, this.eyes, hairFront, extras);
    this.head.position.set(0, -86);
    this.body.addChild(this.head);
    // status bubble
    const b = new Graphics();
    b.circle(0, 0, 15).fill(0xffffff).stroke({ width: 2.5, color: 0xd0d3e0 });
    b.poly([-4, 13, 4, 13, 0, 20]).fill(0xffffff);
    this.bubble.addChild(b, this.bubbleIcon);
    this.bubble.position.set(0, -128);
    this.root.addChild(this.bubble);
  }

  place(p: Pt) {
    this.x = p.x;
    this.y = p.y;
    this.path = [];
  }

  /** Route through the middle aisle so nobody walks through a desk. */
  goTo(target: Pt) {
    const last = this.path.length ? this.path[this.path.length - 1] : { x: this.x, y: this.y };
    if (Math.hypot(last.x - target.x, last.y - target.y) < 2) return;
    const route: Pt[] = [];
    const sameRowFree = Math.abs(this.y - target.y) < 30 && !this.sitting;
    if (!sameRowFree) {
      route.push({ x: this.sitting ? sideXFor(this.x) : this.x, y: this.sitting ? this.y + 22 : this.y });
      route.push({ x: route[0].x, y: AISLE_Y });
      route.push({ x: target.x, y: AISLE_Y });
    }
    route.push(target);
    this.path = route;
    this.sitting = false;
  }

  get atRest() {
    return this.path.length === 0;
  }

  setBubble(status: StageStatus | 'disagree' | 'chat', color: number) {
    const g = this.bubbleIcon;
    g.clear();
    const frame = this.bubble.children[0] as Graphics;
    frame.clear();
    const ring = status === 'error' ? 0xb42318 : status === 'complete' ? 0x067647 : status === 'awaiting_approval' || status === 'disagree' ? 0xb54708 : status === 'working' ? color : 0xb8bbcc;
    frame.circle(0, 0, 15).fill(0xffffff).stroke({ width: 2.5, color: ring });
    frame.poly([-4, 13, 4, 13, 0, 20]).fill(0xffffff);
    if (status === 'complete') g.moveTo(-6, 0).lineTo(-1.5, 5).lineTo(7, -5).stroke({ width: 3.4, color: 0x067647, cap: 'round', join: 'round' });
    else if (status === 'awaiting_approval') {
      g.poly([-6, -8, 6, -8, 0, 0]).fill(0xb54708);
      g.poly([-6, 8, 6, 8, 0, 0]).fill(0xb54708);
    } else if (status === 'disagree') {
      g.moveTo(0, -8).lineTo(0, 7).stroke({ width: 2, color: 0xb54708 });
      g.moveTo(-8, -4).lineTo(8, -4).stroke({ width: 2, color: 0xb54708 });
      g.arc(-6, 0, 3.4, 0, Math.PI).stroke({ width: 1.8, color: 0xb54708 });
      g.arc(6, 0, 3.4, 0, Math.PI).stroke({ width: 1.8, color: 0xb54708 });
    } else if (status === 'error') {
      g.roundRect(-2, -9, 4, 11, 2).fill(0xb42318);
      g.circle(0, 6, 2.3).fill(0xb42318);
    } else if (status === 'working') for (let i = 0; i < 3; i++) g.circle(-7 + i * 7, 0, 2.6).fill(color);
    else if (status === 'chat') {
      g.roundRect(-8, -6, 16, 10, 3).fill(0xb8bbcc);
      g.poly([-4, 4, 0, 4, -5, 8]).fill(0xb8bbcc);
    } else g.moveTo(-6, 0).lineTo(6, 0).stroke({ width: 2.6, color: 0x8b8fa8, cap: 'round' });
  }

  setProp(kind: 'none' | 'paper' | 'book' | 'mug' | 'clipboard') {
    const p = this.prop;
    p.clear();
    if (kind === 'paper') p.rect(-7, 16, 15, 19).fill(0xffffff).stroke({ width: 1, color: 0xc5c8da }).moveTo(-4, 21).lineTo(5, 21).moveTo(-4, 25).lineTo(5, 25).moveTo(-4, 29).lineTo(2, 29).stroke({ width: 1, color: 0x8b8fa8 });
    if (kind === 'book') p.rect(-8, 14, 16, 20).fill(0x175cd3).rect(-6, 15, 1.5, 18).fill(0xffffff);
    if (kind === 'mug') p.roundRect(-4, 12, 9, 10, 2).fill(0xffffff).stroke({ width: 1, color: 0xc5c8da });
    if (kind === 'clipboard') p.rect(-8, 14, 16, 21).fill(0x9c7650).rect(-6, 17, 12, 16).fill(0xffffff).rect(-3, 12, 6, 4).fill(0x8b8fa8);
  }

  update(dt: number, motion: boolean) {
    this.t += dt;
    // movement
    let moving = false;
    if (this.path.length) {
      if (!motion) {
        const end = this.path[this.path.length - 1];
        this.x = end.x;
        this.y = end.y;
        this.path = [];
      } else {
        const tgt = this.path[0];
        const dx = tgt.x - this.x;
        const dy = tgt.y - this.y;
        const dist = Math.hypot(dx, dy);
        const step = SPEED * dt;
        if (dist <= step) {
          this.x = tgt.x;
          this.y = tgt.y;
          this.path.shift();
        } else {
          this.x += (dx / dist) * step;
          this.y += (dy / dist) * step;
          moving = true;
          if (Math.abs(dx) > 1) this.facing = dx > 0 ? 1 : -1;
        }
      }
    }
    const pose: Pose = moving ? 'walk' : this.pose;
    this.sitting = !moving && (pose === 'sit-type' || pose === 'sit-relax');
    this.root.position.set(this.x, this.y);
    this.root.zIndex = this.y;
    this.shadow.visible = !this.sitting;
    this.legL.visible = this.legR.visible = !this.sitting;

    // limbs
    const T = this.t;
    const m = motion ? 1 : 0;
    let lA = 0.12, rA = -0.12, lF = 0, rF = 0, legSwing = 0, bob = Math.sin(T * 2.2) * 0.6 * m, headTilt = 0;
    switch (pose) {
      case 'walk':
        legSwing = Math.sin(T * 10) * 0.45;
        lA = -legSwing * 0.8;
        rA = legSwing * 0.8;
        bob = Math.abs(Math.sin(T * 10)) * -2.2;
        break;
      case 'sit-type':
        lA = 0.75;
        rA = -0.75;
        lF = -1.25 + Math.sin(T * 18) * 0.12 * m;
        rF = 1.25 + Math.sin(T * 18 + 1.6) * 0.12 * m;
        headTilt = Math.sin(T * 0.9) * 0.05 * m;
        break;
      case 'sit-relax': {
        const sip = m ? (Math.sin(T * 0.7) > 0.75 ? 1 : 0) : 0;
        lA = 0.2;
        rA = sip ? -2.2 : -0.5;
        rF = sip ? 1.9 : 0.8;
        headTilt = -0.08;
        break;
      }
      case 'present':
        rA = -2.3 + Math.sin(T * 3) * 0.12 * m;
        rF = 0.4;
        lA = 0.25;
        break;
      case 'read':
        lA = -0.9;
        lF = -0.9;
        rA = 0.9;
        rF = 0.9;
        headTilt = 0.12;
        break;
      case 'draw':
        rA = -2.6 + Math.sin(T * 5) * 0.35 * m;
        rF = Math.sin(T * 5 + 1) * 0.3 * m;
        lA = 0.15;
        headTilt = -0.05;
        break;
      case 'print':
        rA = -0.6;
        rF = -0.6;
        lA = 0.5;
        lF = 0.4;
        headTilt = 0.1;
        break;
      case 'think':
        rA = -2.7;
        rF = 2.2 + Math.sin(T * 4) * 0.2 * m;
        lA = 0.4;
        lF = -1.2;
        headTilt = Math.sin(T * 2) * 0.08 * m;
        break;
      case 'chat':
        rA = -0.6 + Math.sin(T * 2.5) * 0.35 * m;
        rF = -0.8;
        lA = 0.15;
        headTilt = Math.sin(T * 1.3) * 0.1 * m;
        break;
      case 'check':
        rA = -0.8;
        rF = -1.0;
        lA = 0.6;
        lF = -1.3;
        headTilt = 0.1;
        break;
    }
    this.armL.rotation = lA;
    this.armR.rotation = rA;
    this.foreL.rotation = lF;
    this.foreR.rotation = rF;
    this.legL.rotation = legSwing;
    this.legR.rotation = -legSwing;
    this.body.y = bob;
    this.head.rotation = headTilt;
    this.body.scale.x = this.facing;
    // blink
    if (m && this.t > this.blinkAt) {
      this.eyes.scale.y = 0.1;
      if (this.t > this.blinkAt + 0.12) {
        this.eyes.scale.y = 1;
        this.blinkAt = this.t + 2.5 + Math.random() * 3.5;
      }
    }
    // bubble bounce
    this.bubble.y = -128 + (this.sitting ? 4 : 0) + Math.sin(T * 3) * 2 * m;
  }
}
const sideXFor = (x: number) => (x < 500 ? 452 : 548);

/* ======================================================================== scene */
class OfficeScene {
  world = new Container();
  screens = {} as Record<AgentId, Graphics>; // monitor + steam per desk, layered with that desk
  ink = new Graphics(); // whiteboard drawing
  paper = new Graphics(); // printer output
  sky = new Graphics();
  clouds = new Graphics();
  clockHands = new Graphics();
  plants: Container[] = [];
  people = {} as Record<AgentId, Person>;
  highlight = new Graphics();
  papers: { g: Graphics; from: Pt; to: Pt; t: number }[] = [];
  states: Record<AgentId, StageStatus>;
  errand: Partial<Record<AgentId, { until: number; next: number }>> = {};
  time = 0;
  cloudX = 0;
  inkProgress = 0;
  printOut = 0;
  hovered: AgentId | null = null;

  constructor(states: Record<AgentId, StageStatus>) {
    this.states = states;
    this.world.sortableChildren = true;
    this.drawRoom();
    for (const id of Object.keys(DESKS) as AgentId[]) this.drawDesk(id);
    for (const id of Object.keys(DESKS) as AgentId[]) {
      const p = new Person(id);
      this.people[id] = p;
      this.world.addChild(p.root);
      this.errand[id] = { until: 0, next: 4 + Math.random() * 6 };
    }
    this.ink.zIndex = -990;
    this.paper.zIndex = 535;
    this.world.addChild(this.ink, this.paper);
    this.highlight.zIndex = WALL + 1;
    this.world.addChild(this.highlight);
    this.applyStates(states, true);
  }

  /* ---------- static room ---------- */
  drawRoom() {
    const g = new Graphics();
    g.zIndex = -1000;
    // wall
    g.rect(0, 0, OFFICE_W, WALL).fill(0xeef0f7);
    g.rect(0, 0, OFFICE_W, 14).fill(0xe2e4ee);
    g.rect(0, WALL - 10, OFFICE_W, 10).fill(0xd6d0c4);
    // floor with perspective planks
    g.rect(0, WALL, OFFICE_W, OFFICE_H - WALL).fill(0xeadfcd);
    for (let i = -14; i <= 28; i++) {
      const bx = i * 62;
      const tx = 500 + (bx - 500) * 0.42;
      g.moveTo(tx, WALL).lineTo(bx, OFFICE_H).stroke({ width: 1, color: 0xd9ccb5 });
    }
    for (const y of [250, 305, 370, 445, 530]) g.moveTo(0, y).lineTo(OFFICE_W, y).stroke({ width: 1, color: 0xe0d4bf, alpha: 0.7 });
    // rug in the aisle
    g.ellipse(500, AISLE_Y + 6, 200, 34).fill({ color: 0xdfe3f3, alpha: 0.75 });
    g.ellipse(500, AISLE_Y + 6, 184, 27).stroke({ width: 2, color: 0xc7cbff, alpha: 0.7 });
    // windows (sky drawn in this.sky, masked)
    g.roundRect(292, 34, 416, 136, 8).fill(0xffffff);
    this.world.addChild(g);
    const skyMask = new Graphics().rect(300, 42, 400, 120).fill(0xffffff);
    const skyLayer = new Container();
    skyLayer.zIndex = -999;
    skyLayer.addChild(this.sky, this.clouds);
    skyLayer.mask = skyMask;
    this.world.addChild(skyLayer, skyMask);
    const frames = new Graphics();
    frames.zIndex = -998;
    frames.rect(300, 42, 400, 120).stroke({ width: 5, color: 0xffffff });
    frames.rect(431, 42, 5, 120).fill(0xffffff).rect(565, 42, 5, 120).fill(0xffffff);
    frames.rect(292, 168, 416, 8).fill(0xd6d9e6);
    // whiteboard
    frames.roundRect(28, 52, 180, 112, 6).fill(0xffffff).stroke({ width: 4, color: 0xb8bbcc });
    frames.rect(60, 164, 116, 5).fill(0xb8bbcc);
    for (const [x, y, c] of [[44, 66, 0xfde68a], [44, 96, 0xa7f3d0], [76, 66, 0xc7d2fe]] as const) frames.rect(x, y, 26, 24).fill(c);
    // bookshelf
    frames.rect(822, 40, 140, 166).fill(0x8a6a50);
    for (let r = 0; r < 4; r++) {
      frames.rect(830, 48 + r * 40, 124, 34).fill(0x6e543f);
      let bx = 834;
      for (let k = 0; k < 9; k++) {
        const w = 8 + ((k * 7 + r * 3) % 6);
        const h = 22 + ((k * 5 + r) % 10);
        const c = [0x0f766e, 0x4338ca, 0xb54708, 0x7a2e98, 0x175cd3, 0x067647, 0xb42318][(k + r) % 7];
        frames.rect(bx, 48 + r * 40 + 34 - h, w, h).fill(c);
        bx += w + 2;
        if (bx > 944) break;
      }
    }
    // clock
    frames.circle(764, 84, 26).fill(0xffffff).stroke({ width: 4, color: 0x52566e });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      frames.moveTo(764 + Math.cos(a) * 20, 84 + Math.sin(a) * 20).lineTo(764 + Math.cos(a) * 23, 84 + Math.sin(a) * 23).stroke({ width: 2, color: 0x52566e });
    }
    // pendant lamps
    for (const x of [330, 670]) {
      frames.moveTo(x, 0).lineTo(x, 18).stroke({ width: 2, color: 0x52566e });
      frames.poly([x - 22, 34, x + 22, 34, x + 12, 18, x - 12, 18]).fill(0x1b1d2e);
      frames.ellipse(x, 35, 10, 3).fill(0xfde68a);
    }
    // CoFound wall sign
    frames.roundRect(90, 16, 64, 20, 5).fill(0x5b4cf0);
    this.world.addChild(frames);
    const sign = new Text({ text: 'CoFound', style: { fontFamily: 'Inter Variable, Segoe UI, sans-serif', fontSize: 12, fontWeight: '700', fill: 0xffffff } });
    sign.anchor.set(0.5);
    sign.position.set(122, 26);
    sign.zIndex = -997;
    this.world.addChild(sign);
    this.clockHands.zIndex = -996;
    this.world.addChild(this.clockHands);

    // tea counter (front-left) and printer (front-right) stand on the floor
    const tea = new Graphics();
    tea.roundRect(14, 470, 112, 22, 4).fill(0xc49a6c);
    tea.rect(18, 492, 104, 54).fill(0x9c7650);
    tea.roundRect(30, 440, 30, 32, 4).fill(0x2b2f45); // kettle machine
    tea.circle(45, 452, 5).fill(0x75e0a7);
    for (let i = 0; i < 3; i++) tea.roundRect(72 + i * 14, 458, 10, 12, 2).fill(0xffffff).stroke({ width: 1, color: 0xc5c8da });
    tea.zIndex = 492;
    const printer = new Graphics();
    printer.rect(866, 468, 92, 66).fill(0x8a6a50);
    printer.roundRect(860, 436, 104, 36, 6).fill(0xe2e4ee).stroke({ width: 2, color: 0xb8bbcc });
    printer.rect(880, 430, 64, 8).fill(0xf6f7fb);
    printer.circle(950, 454, 3).fill(0x067647);
    printer.zIndex = 534;
    this.world.addChild(tea, printer);
    // plants
    for (const [x, y, s] of [[222, 214, 1], [978, 548, 1.25], [580, 214, 0.8]] as const) {
      const pot = new Container();
      const leaves = new Container();
      const pg = new Graphics();
      pg.roundRect(-11, -18, 22, 20, 4).fill(0xc9a27e);
      const lg = new Graphics();
      for (const [lx, ly, rx, ry, c] of [[-8, -30, 8, 17, 0x3f8f5f], [8, -32, 8, 19, 0x2f7a4f], [0, -40, 7, 18, 0x4caf72], [-13, -22, 6, 12, 0x2f7a4f], [12, -22, 6, 12, 0x3f8f5f]] as const)
        lg.ellipse(lx, ly, rx, ry).fill(c);
      leaves.addChild(lg);
      leaves.pivot.set(0, -16);
      leaves.position.set(0, -16);
      pot.addChild(leaves, pg);
      pot.position.set(x, y);
      pot.scale.set(s);
      pot.zIndex = y;
      this.world.addChild(pot);
      this.plants.push(leaves);
    }
  }

  drawDesk(id: AgentId) {
    const { x, y } = DESKS[id];
    const chair = new Graphics();
    chair.roundRect(x - 8, y - 104, 44, 52, 12).fill(0x2b2f45);
    chair.rect(x + 10, y - 54, 8, 14).fill(0x2b2f45);
    chair.zIndex = y - 40;
    const d = new Graphics();
    d.ellipse(x, y + 4, 104, 10).fill({ color: 0x000000, alpha: 0.1 });
    d.poly([x - 96, y - 40, x + 96, y - 40, x + 80, y - 58, x - 80, y - 58]).fill(0xd2a777);
    d.rect(x - 96, y - 40, 192, 6).fill(0xb98c5d);
    d.rect(x - 92, y - 34, 184, 32).fill(0x9c7650);
    d.rect(x - 92, y - 34, 184, 3).fill({ color: 0x000000, alpha: 0.12 });
    // monitor (screen content drawn in dyn)
    d.rect(x - 56, y - 64, 8, 10).fill(0x3a3f57);
    d.roundRect(x - 70, y - 58, 36, 5, 2).fill(0x3a3f57);
    d.roundRect(x - 92, y - 112, 80, 52, 5).fill(0x2b2f45);
    // keyboard, papers, mug
    d.roundRect(x - 4, y - 52, 44, 7, 2).fill(0xe2e4ee).stroke({ width: 1, color: 0xb8bbcc });
    d.rect(x + 52, y - 56, 22, 6).fill(0xffffff).rect(x + 54, y - 59, 22, 4).fill(0xf3f3fa);
    d.roundRect(x + 78, y - 66, 10, 12, 2).fill(0xffffff).stroke({ width: 1, color: 0xc5c8da });
    // nameplate
    d.roundRect(x - 60, y - 29, 120, 20, 5).fill(COLOR[id]);
    d.zIndex = y;
    const screen = new Graphics();
    screen.zIndex = y + 0.6;
    this.screens[id] = screen;
    this.world.addChild(chair, d, screen);
    const name = new Text({ text: LABEL[id], style: { fontFamily: 'Inter Variable, Segoe UI, sans-serif', fontSize: 12.5, fontWeight: '700', fill: 0xffffff } });
    name.anchor.set(0.5);
    name.position.set(x, y - 19);
    name.zIndex = y + 0.5;
    this.world.addChild(name);
  }

  /* ---------- behaviour ---------- */
  goalFor(id: AgentId, s: StageStatus, all: Record<AgentId, StageStatus>): { at: Pt; pose: Pose; bubble: Parameters<Person['setBubble']>[0]; prop: Parameters<Person['setProp']>[0] } {
    const started = Object.values(all).some((x) => x !== 'not_started');
    const coffee = SPOT.coffee[(['market', 'business', 'finance', 'pm'] as AgentId[]).indexOf(id)];
    if (id === 'pm') {
      if (s === 'working') return { at: seatOf(id), pose: 'sit-type', bubble: 'working', prop: 'none' };
      if (s === 'complete') return { at: seatOf(id), pose: 'sit-relax', bubble: 'complete', prop: 'mug' };
      if (s === 'error') return { at: sideOf(id), pose: 'think', bubble: 'error', prop: 'none' };
      if (s === 'awaiting_approval') return { at: { x: 500, y: 424 }, pose: 'think', bubble: 'disagree', prop: 'clipboard' };
      if (!started) return { at: coffee, pose: 'chat', bubble: 'chat', prop: 'mug' };
      return { at: sideOf(id), pose: 'check', bubble: 'not_started', prop: 'clipboard' };
    }
    if (s === 'working') return { at: seatOf(id), pose: 'sit-type', bubble: 'working', prop: 'none' };
    if (s === 'awaiting_approval') return { at: sideOf(id), pose: 'present', bubble: 'awaiting_approval', prop: 'paper' };
    if (s === 'complete') return { at: seatOf(id), pose: 'sit-relax', bubble: 'complete', prop: 'mug' };
    if (s === 'error') return { at: sideOf(id), pose: 'think', bubble: 'error', prop: 'none' };
    return { at: coffee, pose: 'chat', bubble: 'chat', prop: 'mug' };
  }

  applyStates(next: Record<AgentId, StageStatus>, initial = false) {
    const prev = this.states;
    this.states = next;
    for (const id of Object.keys(next) as AgentId[]) {
      const p = this.people[id];
      const goal = this.goalFor(id, next[id], next);
      p.setBubble(goal.bubble, COLOR[id]);
      p.setProp(goal.prop);
      if (initial) {
        p.place(goal.at);
        p.pose = goal.pose;
      } else if (prev[id] !== next[id]) {
        p.pose = goal.pose;
        p.goTo(goal.at);
        this.errand[id] = { until: 0, next: this.time + 6 + Math.random() * 5 };
      }
      // hand-offs: finished work flies to the PM; new work flies from the PM
      if (!initial && prev[id] !== next[id] && id !== 'pm') {
        if (prev[id] === 'working' && (next[id] === 'awaiting_approval' || next[id] === 'complete')) this.fly(DESKS[id], DESKS.pm);
        if (prev[id] === 'not_started' && next[id] === 'working') this.fly(DESKS.pm, DESKS[id]);
      }
    }
  }

  fly(from: Pt, to: Pt) {
    const g = new Graphics();
    g.rect(-8, -10, 16, 20).fill(0xffffff).stroke({ width: 1.2, color: 0xb8bbcc });
    g.moveTo(-5, -5).lineTo(5, -5).moveTo(-5, -1).lineTo(5, -1).moveTo(-5, 3).lineTo(2, 3).stroke({ width: 1, color: 0x8b8fa8 });
    g.zIndex = 9_000;
    this.world.addChild(g);
    this.papers.push({ g, from: { x: from.x, y: from.y - 70 }, to: { x: to.x, y: to.y - 70 }, t: 0 });
  }

  /** Working agents get up now and then: bookshelf, whiteboard, printer, or (PM) a desk check. */
  brain(motion: boolean) {
    if (!motion) return;
    for (const id of Object.keys(this.people) as AgentId[]) {
      const p = this.people[id];
      const s = this.states[id];
      const e = this.errand[id]!;
      const goal = this.goalFor(id, s, this.states);
      if (!p.atRest) continue;
      // PM on watch: visit whoever is working
      if (id === 'pm' && s === 'not_started' && Object.values(this.states).some((x) => x !== 'not_started')) {
        if (this.time > e.next) {
          const busy = (['market', 'business', 'finance'] as AgentId[]).filter((a) => this.states[a] === 'working');
          const visit = busy.length ? busy[Math.floor(Math.random() * busy.length)] : null;
          p.goTo(visit ? { x: sideOf(visit).x + (DESKS[visit].x < 500 ? -18 : 18), y: DESKS[visit].y + 16 } : sideOf('pm'));
          p.pose = 'check';
          e.next = this.time + 7 + Math.random() * 6;
        }
        continue;
      }
      if (s !== 'working' || id === 'pm') continue;
      if (e.until && this.time > e.until) {
        e.until = 0;
        p.pose = 'sit-type';
        p.goTo(seatOf(id));
        e.next = this.time + 9 + Math.random() * 7;
        continue;
      }
      if (!e.until && this.time > e.next && p.sitting) {
        const spot = id === 'market' ? SPOT.bookshelf : id === 'business' ? SPOT.whiteboard : SPOT.printer;
        p.pose = id === 'market' ? 'read' : id === 'business' ? 'draw' : 'print';
        p.setProp(id === 'market' ? 'book' : id === 'finance' ? 'paper' : 'none');
        p.goTo(spot);
        e.until = this.time + 4.2 + Math.hypot(spot.x - p.x, spot.y - p.y) / SPEED * 1.3;
        continue;
      }
      if (!e.until && !p.sitting && Math.hypot(p.x - goal.at.x, p.y - goal.at.y) > 2) p.goTo(goal.at);
      if (!e.until && p.atRest) p.setProp('none');
    }
  }

  /* ---------- per frame ---------- */
  tick(dt: number, motion: boolean) {
    this.time += dt;
    this.brain(motion);
    for (const p of Object.values(this.people)) p.update(dt, motion);
    if (motion) for (const [i, l] of this.plants.entries()) l.rotation = Math.sin(this.time * 0.8 + i) * 0.035;

    // flying hand-off papers
    for (const f of [...this.papers]) {
      f.t += dt / 1.3;
      const k = Math.min(1, f.t);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      f.g.position.set(f.from.x + (f.to.x - f.from.x) * e, f.from.y + (f.to.y - f.from.y) * e - Math.sin(k * Math.PI) * 90);
      f.g.rotation = Math.sin(k * Math.PI * 3) * 0.5;
      if (k >= 1 || !motion) {
        f.g.destroy();
        this.papers.splice(this.papers.indexOf(f), 1);
      }
    }
    this.drawSky(dt, motion);
    this.drawClock();
    this.drawDynamic(motion);
  }

  drawSky(dt: number, motion: boolean) {
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    const night = h < 6 || h >= 19.5;
    const dusk = !night && (h >= 17.5 || h < 7);
    const s = this.sky;
    s.clear();
    const bands = night ? [0x0b1026, 0x141b3d, 0x1f2a5a] : dusk ? [0x5b6fd6, 0xf2a65a, 0xf7c873] : [0x8ec5ff, 0xb3d8ff, 0xd8ecff];
    bands.forEach((c, i) => s.rect(300, 42 + i * 40, 400, 40).fill(c));
    if (night) for (let i = 0; i < 18; i++) s.circle(305 + ((i * 97) % 390), 48 + ((i * 53) % 55), (i % 3) * 0.4 + 0.8).fill({ color: 0xffffff, alpha: 0.8 });
    if (!night) s.circle(dusk ? 640 : 360, dusk ? 128 : 70, 14).fill({ color: dusk ? 0xffd166 : 0xfff3b0, alpha: 0.95 });
    // skyline with a minaret
    const sk = night ? 0x0a0e1f : dusk ? 0x6b4b7a : 0x9aa6c7;
    for (const [x, w, hh] of [[300, 40, 46], [342, 28, 70], [372, 50, 38], [426, 34, 58], [480, 60, 30], [560, 26, 78], [590, 44, 50], [640, 30, 64], [672, 30, 40]] as const) {
      s.rect(x, 162 - hh, w, hh).fill(sk);
      if (night) for (let wy = 162 - hh + 6; wy < 158; wy += 10) for (let wx = x + 4; wx < x + w - 4; wx += 9) if ((wx * 7 + wy * 3) % 5 < 2) s.rect(wx, wy, 4, 5).fill({ color: 0xffd166, alpha: 0.85 });
    }
    s.rect(522, 84, 8, 78).fill(sk).poly([520, 86, 526, 70, 532, 86]).fill(sk).circle(526, 100, 7).fill(sk);
    // clouds
    if (motion) this.cloudX = (this.cloudX + dt * 9) % 480;
    const c = this.clouds;
    c.clear();
    if (!night)
      for (const [ox, oy] of [[0, 70], [240, 96]] as const) {
        const x = 300 + ((ox + this.cloudX) % 480) - 40;
        c.ellipse(x, oy, 26, 9).fill({ color: 0xffffff, alpha: 0.85 }).ellipse(x + 16, oy - 6, 16, 9).fill({ color: 0xffffff, alpha: 0.85 });
      }
  }

  drawClock() {
    const d = new Date();
    const g = this.clockHands;
    g.clear();
    const cx = 764;
    const cy = 84;
    const hand = (a: number, len: number, w: number, color: number) => g.moveTo(cx, cy).lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len).stroke({ width: w, color, cap: 'round' });
    hand(((d.getHours() % 12) + d.getMinutes() / 60) * (Math.PI / 6), 11, 3, 0x1b1d2e);
    hand((d.getMinutes() + d.getSeconds() / 60) * (Math.PI / 30), 17, 2.2, 0x1b1d2e);
    hand(d.getSeconds() * (Math.PI / 30), 19, 1, 0xb42318);
    g.circle(cx, cy, 2.5).fill(0x1b1d2e);
  }

  drawDynamic(motion: boolean) {
    const T = motion ? this.time : 1.3;
    let g: Graphics;
    // hover highlight under a desk
    this.highlight.clear();
    if (this.hovered) {
      const d = DESKS[this.hovered];
      this.highlight.ellipse(d.x, d.y + 2, 128, 22).fill({ color: COLOR[this.hovered], alpha: 0.16 }).stroke({ width: 2, color: COLOR[this.hovered], alpha: 0.6 });
    }
    for (const id of Object.keys(DESKS) as AgentId[]) {
      const { x, y } = DESKS[id];
      const s = this.states[id];
      g = this.screens[id];
      g.clear();
      const sx = x - 88;
      const sy = y - 108;
      const sw = 72;
      const sh = 44;
      const bg = s === 'error' ? 0x7a271a : s === 'complete' ? 0x0a4d34 : s === 'awaiting_approval' ? 0x4d2a05 : s === 'working' ? 0x161a33 : 0x30344a;
      g.rect(sx, sy, sw, sh).fill(bg);
      if (s === 'working') {
        if (id === 'market') {
          g.roundRect(sx + 6, sy + 5, sw - 12, 7, 3).fill(0xffffff);
          for (let i = 0; i < 3; i++) {
            const yy = sy + 16 + ((i * 9 + T * 14) % 27);
            g.rect(sx + 6, yy, 30 + ((i * 13) % 24), 3).fill({ color: 0x9fb4ff, alpha: 0.9 });
          }
          const mx = sx + 20 + Math.sin(T * 2) * 18;
          g.circle(mx, sy + 26, 5).stroke({ width: 1.6, color: 0x75e0a7 }).moveTo(mx + 3.5, sy + 29.5).lineTo(mx + 7, sy + 33).stroke({ width: 1.6, color: 0x75e0a7 });
        } else if (id === 'business') {
          const lines = Math.floor((T * 2.5) % 7);
          for (let i = 0; i < 6; i++) if (i <= lines) g.rect(sx + 6, sy + 6 + i * 6, i === lines ? ((T * 40) % 50) + 6 : 56 - (i % 3) * 10, 3).fill({ color: 0xc7cbff, alpha: 0.95 });
        } else if (id === 'finance') {
          for (let i = 0; i < 7; i++) {
            const hgt = Math.min(34, (6 + i * 4) * (0.6 + 0.4 * Math.sin(T * 1.5 + i * 0.4) ** 2));
            g.rect(sx + 7 + i * 9, sy + sh - 5 - hgt, 6, hgt).fill(i < 2 ? 0xfda29b : 0x75e0a7);
          }
        } else {
          for (let i = 0; i < 4; i++) {
            g.rect(sx + 8, sy + 8 + i * 9, 6, 6).stroke({ width: 1.2, color: 0xe9d7fe });
            if ((T * 1.2) % 4 > i) g.moveTo(sx + 9, sy + 11 + i * 9).lineTo(sx + 11, sy + 13 + i * 9).lineTo(sx + 14, sy + 8 + i * 9).stroke({ width: 1.4, color: 0x75e0a7 });
            g.rect(sx + 20, sy + 10 + i * 9, 36, 2.5).fill({ color: 0xe9d7fe, alpha: 0.8 });
          }
        }
      } else if (s === 'complete') {
        g.moveTo(sx + 26, sy + 22).lineTo(sx + 33, sy + 30).lineTo(sx + 48, sy + 14).stroke({ width: 4, color: 0x75e0a7, cap: 'round', join: 'round' });
      } else if (s === 'awaiting_approval') {
        g.rect(sx + 26, sy + 8, 20, 26).fill(0xffffff);
        for (let i = 0; i < 3; i++) g.rect(sx + 29, sy + 13 + i * 6, 14, 2).fill(0xb54708);
        if (Math.sin(T * 4) > 0) g.circle(sx + sw - 9, sy + 8, 4).fill(0xfdb022);
      } else if (s === 'error') {
        g.moveTo(sx + 28, sy + 12).lineTo(sx + 44, sy + 30).moveTo(sx + 44, sy + 12).lineTo(sx + 28, sy + 30).stroke({ width: 3.5, color: 0xfda29b, cap: 'round' });
      } else {
        g.circle(sx + sw - 8, sy + sh - 7, 2).fill({ color: 0x75e0a7, alpha: Math.sin(T * 2) > 0 ? 0.9 : 0.3 });
      }
      // steam from the mug when relaxing or working
      if (motion && (s === 'complete' || s === 'working'))
        for (let i = 0; i < 2; i++) {
          const k = (T * 0.6 + i * 0.5) % 1;
          g.circle(x + 83 + Math.sin(T * 3 + i) * 2, y - 70 - k * 18, 2.4 + k * 2).fill({ color: 0xffffff, alpha: 0.55 * (1 - k) });
        }
    }
    // whiteboard ink grows while the Business Plan Agent is working
    if (this.states.business === 'working' && motion) this.inkProgress = Math.min(1, this.inkProgress + 0.0009);
    if (this.states.business === 'complete' || this.states.business === 'awaiting_approval') this.inkProgress = 1;
    const ink = this.inkProgress;
    g = this.ink;
    g.clear();
    if (ink > 0) {
      const pts = [[110, 140], [128, 124], [146, 130], [164, 104], [186, 90]];
      g.moveTo(pts[0][0], pts[0][1]);
      const n = Math.max(1, Math.floor(ink * (pts.length - 1)));
      for (let i = 1; i <= n; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.stroke({ width: 3, color: 0x4338ca, cap: 'round', join: 'round' });
      g.rect(110, 72, 60 * ink, 3).fill(0x0f766e).rect(110, 80, 44 * ink, 3).fill(0x0f766e);
    }
    // printer pushes paper while finance works
    if (this.states.finance === 'working' && motion) this.printOut = (this.printOut + 0.4) % 26;
    g = this.paper;
    g.clear();
    if (this.printOut > 0 && this.states.finance === 'working') g.rect(884, 438 - this.printOut, 56, this.printOut).fill(0xffffff).stroke({ width: 1, color: 0xc5c8da });
  }
}

/* ======================================================================== React wrapper */
export function OfficeCanvas({ states, reducedMotion, hovered }: { states: Record<AgentId, StageStatus>; reducedMotion: boolean; hovered: AgentId | null }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<OfficeScene | null>(null);
  const statesRef = useRef(states);
  statesRef.current = states;
  const motionRef = useRef(true);
  motionRef.current = !reducedMotion && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    scene.current?.applyStates(states);
  }, [states]);
  useEffect(() => {
    if (scene.current) scene.current.hovered = hovered;
  }, [hovered]);

  useEffect(() => {
    let destroyed = false;
    let app: Application | null = new Application();
    let ro: ResizeObserver | null = null;
    const el = host.current!;
    const fit = () => {
      if (!app?.renderer || !scene.current) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      app.renderer.resize(w, h);
      const k = Math.min(w / OFFICE_W, h / OFFICE_H);
      scene.current.world.scale.set(k);
      scene.current.world.position.set((w - OFFICE_W * k) / 2, (h - OFFICE_H * k) / 2);
    };
    (async () => {
      await app!.init({ backgroundAlpha: 0, antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true, width: el.clientWidth, height: el.clientHeight });
      if (destroyed) {
        app?.destroy(true);
        return;
      }
      app!.canvas.setAttribute('aria-hidden', 'true');
      el.appendChild(app!.canvas);
      const s = new OfficeScene({ ...statesRef.current });
      s.hovered = hovered;
      scene.current = s;
      app!.stage.addChild(s.world);
      fit();
      ro = new ResizeObserver(fit);
      ro.observe(el);
      app!.ticker.add((tk) => s.tick(Math.min(0.05, tk.deltaMS / 1000), motionRef.current));
    })();
    return () => {
      destroyed = true;
      ro?.disconnect();
      scene.current = null;
      if (app?.renderer) app.destroy(true, { children: true });
      app = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={host} className="office-canvas" />;
}
