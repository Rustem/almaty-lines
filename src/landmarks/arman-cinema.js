/* Arman Cinema (1968), Dostyk 104 at Abay Square: a low white windowless block, carved panels on its side walls,
   a blue band of ornament and lettering over a recessed dark blue ground floor. See docs/sights/arman-cinema.md and
   reference/arman-cinema/. The frame: the middle of the OSM outline, local +z out of the north front, +x to the west.
   Estimated: the north front beyond the 14 m in the 2025 photo (from x -4 to 15 here), the place of the main entrance, both
   panels' exact drawing and place, the west stair, door and canopy, the height of the west annex's parapet (set so the
   whole panel shows from the pavement), the south side, night lighting, and that the roof sign frame is gone today. */
import * as THREE from 'three';
import { YEAR } from '../era.js';

const WHITE = '#e6e5e1',
  SHADE = '#cfd1d2',
  PARAPET = '#a9a59c',
  BLUE = '#2449c4',
  DEEP = '#2c55c0',
  WOOD = '#3d261f',
  STONE = '#8b8880',
  RELIEF = '#dedcd7',
  IRON = '#26282a',
  PANE = '#374a62',
  ROOF = '#6a4e4c',
  ROOF2 = '#8c8c8a';

// OpenStreetMap parts in the local frame (metres)
const MAIN = [
  [20.45, 31.8],
  [-15.7, 31.8],
  [-15.65, -24.1],
  [20.5, -24.05],
];
// the west annex again in two stretches: the north one is low, so the whole panel shows above its parapet
const WESTN = [
  [20.47, -1],
  [32.69, -1],
  [32.65, 7.6],
  [26.85, 7.65],
  [26.75, 31.83],
  [20.45, 31.8],
];
const WESTS = [
  [20.5, -24.05],
  [32.75, -23.85],
  [32.69, -1],
  [20.47, -1],
];
const SOUTH = [
  [14.7, -24.1],
  [14.85, -29.55],
  [-32.3, -29.45],
  [-32.05, -5.33],
  [-15.65, -5.25],
  [-15.65, -24.1],
];
const EAST = [
  [-15.65, -5.3],
  [-32.03, -5.33],
  [-32.03, 13.26],
  [-15.66, 13.25],
];
const NE = [
  [-15.7, 31.82],
  [-23.6, 31.76],
  [-23.6, 18.7],
  [-15.7, 18.85],
];
const BAY0 = 10, // the glazed bay runs from here to the west end of the front
  BAY1 = 26.75,
  RECESS = 30.35, // the blue ground-floor wall
  YAW = Math.PI + 0.097,
  CAR = { x: 13.5, z: 41.2, turn: 0.6 }; // place from OpenStreetMap, its nose turned to the square as in the photo

/* ---------- the painted sheets: the two carved panels and lit panes ----------
   Both panels are drawn by us in a space 1040 wide and 352 high (15.5 x 5.25 m on the west wall), from what the
   2017 photo shows, not traced from it. The east panel's composition is a guess from its described subjects. */
const PW = 1040,
  PH = 352,
  GROOVE = '#96938b';

function carver(g) {
  // a raised shape, three times over: its shadow, its lit edge, its face
  const raise = (paint) => {
    for (const [dx, dy, c] of [
      [3, 3.6, '#807d75'],
      [-1.3, -1.3, '#fdfcf9'],
      [0, 0, null],
    ]) {
      g.save();
      g.translate(dx, dy);
      paint(c);
      g.restore();
    }
  };
  const K = {
    solid(d, face = '#f2f1ed') {
      const path = new Path2D(d);
      raise((c) => {
        g.fillStyle = c || face;
        g.fill(path);
      });
    },
    rib(d, w = 4, face = '#efeee9') {
      const path = new Path2D(d);
      raise((c) => {
        g.strokeStyle = c || face;
        g.lineWidth = w;
        g.stroke(path);
      });
    },
    cut(d, w = 1.8, color = GROOVE) {
      g.strokeStyle = color;
      g.lineWidth = w;
      g.stroke(new Path2D(d));
    },
    dark(d, color = '#8d8a82') {
      g.fillStyle = color;
      g.fill(new Path2D(d));
    },
    disc(x, y, r, face) {
      K.solid(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, face);
    },
    words(t, x, y, px, w, face = '#f8f7f3') {
      g.font = `900 ${px}px sans-serif`;
      g.textAlign = 'center';
      for (const [dx, dy, c] of [
        [1.8, 2, '#5f5c55'],
        [0.4, 0.5, '#6d6a63'],
        [0, 0, face],
      ]) {
        g.fillStyle = c;
        g.fillText(t, x + dx, y + dy, w);
      }
    },
    at(x, y, sx, sy, draw) {
      g.save();
      g.translate(x, y);
      g.scale(sx, sy);
      draw();
      g.restore();
    },
  };
  return K;
}
/* bands of parallel waves: n lines, each gap apart */
function waves(K, d, n, gap, w = 4) {
  for (let i = 0; i < n; i++) K.at(0, i * gap, 1, 1, () => K.rib(d, w, '#eeece7'));
}
function curl(K, x, y, r, turn = 1) {
  let d = '';
  for (let i = 0; i <= 26; i++) {
    const a = i * 0.42 * turn,
      q = r * (1 - i / 30);
    d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`;
  }
  K.rib(d, 3.5);
}
/* a head in profile looking towards +x (mirror with sx -1), its middle at 0 0, about 40 high */
function profile(K, cap) {
  K.solid(
    'M-13 -10C-10 -20 8 -21 12 -10L13 -3L18 7L12 8L13 13C10 21 2 22 -4 17L-6 24L-14 22L-12 8C-17 4 -17 -4 -13 -10Z',
    '#f5f4f0',
  );
  K.cut('M4 -3L11 -2M7 10L12 10M-5 -2C-9 0 -8 7 -4 6', 2);
  if (cap === 'helmet') {
    K.solid('M-17 -6C-18 -22 -6 -26 -1 -30L1 -40L4 -29C13 -25 16 -18 16 -8L6 -10L-6 -8L-8 4L-18 8Z', '#eeece7');
    K.cut('M-15 -9L15 -11', 2);
    K.dark('M2 -24l2 5h5l-4 3l2 5l-5 -3l-5 3l2 -5l-4 -3h5Z');
  }
  if (cap === 'cap') {
    K.solid('M-17 -9C-20 -24 10 -28 15 -14L23 -9L13 -7L-14 -6Z', '#efede8');
    K.cut('M-15 -11L14 -12', 1.8);
  }
  if (cap === 'hood') {
    K.solid('M13 -13C8 -29 -18 -26 -17 -4C-18 14 -24 22 -26 34L-8 28L-6 6L-7 -9Z', '#efeee9');
    K.cut('M-12 -14C-16 2 -14 18 -20 28', 1.6);
  }
  if (cap === 'space') {
    K.cut('M-23 1a23 23 0 1 0 46 0a23 23 0 1 0 -46 0', 4.5, '#77746d');
    K.cut('M-23 1a23 23 0 1 0 46 0a23 23 0 1 0 -46 0', 1.5, '#f4f2ed');
  }
}
/* a standing figure in a belted coat, looking towards +x; 0 0 is its head, the knees about 150 below */
function figure(K, x, y, s, flip, cap, o = {}) {
  K.at(x, y, s * flip, s, () => {
    // legs and boots
    K.solid('M-20 100L-4 100L-7 150L-6 192L-23 192L-20 150Z', '#edebe6');
    K.solid('M2 100L20 100L22 148L30 188L13 192L8 150Z', '#f1efeb');
    K.cut('M-22 150L-7 150M9 150L23 148', 2);
    // the coat, flaring below the belt
    K.solid('M-9 20C-26 24 -28 36 -26 52L-21 74L-30 132L-6 126L4 138L30 126L19 74L24 46C26 30 16 22 6 20Z');
    K.cut('M-22 73L20 73', 4.5);
    K.cut('M-12 80L-19 125M-1 78L-1 130M10 80L18 123M-4 22L5 46L2 70', 1.7);
    profile(K, cap);
    // the near arm
    if (o.arm === 'out') K.solid('M-8 28L12 40L40 36L56 28L60 38L42 50L10 56L-12 44Z', '#f5f4f0');
    else if (o.arm === 'up') K.solid('M-10 34L8 38L30 4L34 -26L45 -26L43 8L18 56L-6 52Z', '#f5f4f0');
    else K.solid('M-14 28C-2 26 0 36 0 48L16 62L32 52L38 62L18 78L-6 64L-17 46Z', '#f5f4f0');
    K.cut('M-13 30C-5 40 -4 52 -5 62', 1.6);
  });
}
function spear(K, x, y0, y1) {
  K.rib(`M${x} ${y0}L${x} ${y1}`, 5);
  K.solid(`M${x} ${y0 - 20}L${x + 6} ${y0 - 6}L${x} ${y0 + 4}L${x - 6} ${y0 - 6}Z`);
}
/* the west panel: soldiers, a woman raising flames, a mounted warrior and spearwomen, combines, hammer and
   sickle, a soldier's face, words, two men in caps */
function westPanel(K) {
  // the ground: swirling waves
  waves(K, 'M0 8C40 -10 70 40 110 24S160 30 170 54', 6, 17);
  waves(K, 'M555 118C540 60 585 10 652 8', 1, 0);
  for (let r = 22; r <= 92; r += 14)
    K.rib(`M${650 - r} ${108}C${650 - r} ${108 - r * 1.15} ${650 - r * 0.45} ${104 - r * 1.1} ${650} ${108 - r}`, 4);
  waves(K, 'M906 14C936 -8 966 40 1000 22S1028 20 1040 34', 3, 14);
  waves(K, 'M978 72C1000 58 1022 96 1040 80', 6, 14);
  curl(K, 40, 46, 24);
  curl(K, 140, 128, 19, -1);
  curl(K, 946, 66, 22);
  curl(K, 1006, 36, 18, -1);

  // ---- left: a horse's head among the swirls, and two soldiers ----
  K.solid(
    'M62 150C62 112 76 92 94 70L96 46L106 62L114 48L118 66C136 74 146 92 154 106L142 116C130 106 120 104 112 100C102 114 104 132 112 150Z',
  );
  K.cut('M108 72L113 75M143 104L148 108M92 76C78 98 76 124 76 146M100 80C88 100 88 124 90 146', 2.2);
  spear(K, 14, 96, 352);
  figure(K, 50, 172, 0.95, 1, 'helmet');
  figure(K, 112, 182, 0.9, -1, 'helmet', {});
  K.rib('M128 190L90 300', 8, '#eae8e3');

  // ---- the lettering on top of the woman ----
  K.solid('M166 2H366V46H166Z', '#eae8e3');
  K.at(266, 41, 1, 1.45, () => K.words('АРМАН', 0, 0, 33, 190));
  K.cut('M170 7L362 7', 2.5);

  // ---- the woman: streaming drapery, flames held overhead ----
  for (let i = 0; i < 4; i++) {
    K.rib(`M${156 + i * 13} ${92 + i * 12}C${196 + i * 8} ${160} ${150 + i * 12} ${250} ${168 + i * 16} 352`, 7);
    K.rib(`M${362 - i * 11} ${96 + i * 14}C${316 - i * 4} ${170} ${368 - i * 12} ${250} ${348 - i * 13} 352`, 7);
  }
  K.solid(
    'M180 96C168 70 190 52 214 62C206 44 240 42 252 62C262 44 288 48 284 66C308 44 338 54 332 72C354 52 372 76 356 92C336 82 320 104 298 92C272 110 242 82 222 96C204 108 190 92 180 96Z',
    '#f2f0ec',
  );
  K.cut('M190 80C214 66 228 90 252 74S296 90 316 70S346 72 352 82M200 94C222 84 236 98 262 88S304 94 322 86', 2.4);
  curl(K, 344, 72, 17);
  curl(K, 190, 74, 14, -1);
  // raised arms and hands
  K.solid('M236 176L218 140L212 98L207 88L214 74L228 76L230 90L225 98L233 134L256 166Z', '#f6f5f1');
  K.solid('M278 166L298 134L306 98L301 90L304 74L318 74L324 88L318 98L313 140L292 178Z', '#f6f5f1');
  K.cut('M213 82L227 80M305 82L320 82', 1.6);
  // head, hair and headband
  K.solid('M248 134C242 164 236 172 232 184L252 178L258 160Z', '#edebe6');
  K.solid('M250 132C254 120 278 120 282 134L282 148C280 164 272 170 266 170C258 168 250 160 250 148Z', '#f7f6f2');
  K.solid('M246 128L286 128L284 140L248 140Z', '#edebe6');
  K.cut('M255 147L262 146M270 146L277 147M266 148L265 156L268 157M261 162L271 162', 2);
  // neck, shoulders, fitted bodice, hips and the long robe
  K.solid(
    'M260 166H272L274 178C290 178 300 180 302 186L288 202L282 222C280 238 292 252 298 268L314 352H214L228 270C234 252 248 238 250 222L242 202L228 184C236 176 250 178 258 178Z',
  );
  K.cut('M244 196C250 212 264 212 266 198C268 212 282 212 288 196M266 218V238M250 246C262 256 276 254 286 244', 2.4);
  K.rib('M246 250C262 268 284 262 296 258', 6);
  K.cut(
    'M248 272C236 298 232 322 228 350M262 270C256 300 260 326 250 352M274 268C280 300 270 322 280 352M286 268C292 296 298 320 304 350',
    2.2,
  );
  K.rib('M300 262C270 296 242 320 214 340', 6);

  // ---- combines on the fields ----
  K.rib('M590 8V60', 4);
  K.solid('M590 8C604 2 610 20 628 12L622 30C608 36 602 22 590 28Z');
  for (let i = 0; i < 4; i++) {
    const x = 376 + i * 52,
      y = 28 + i * 1.5;
    K.solid(`M${x + 8} ${y}h32v26h-32Z`, '#f5f4f0');
    K.dark(`M${x + 13} ${y + 5}h22v14h-22Z`);
    K.solid(`M${x} ${y + 26}h46v16h-46Z`);
    K.solid(`M${x + 30} ${y + 42}h20v24h-20Z`, '#eeece7');
    K.cut(`M${x + 30} ${y + 48}h20M${x + 30} ${y + 54}h20M${x + 30} ${y + 60}h20M${x + 3} ${y + 33}h24`, 2);
    K.disc(x + 13, y + 53, 11);
    K.dark(`M${x + 9} ${y + 49}h8v8h-8Z`);
  }
  waves(K, 'M372 92C420 76 462 104 516 90S580 96 600 104', 3, 11, 5);
  K.rib('M370 126H756', 7);

  // ---- hammer, sickle and star ----
  K.solid('M662 4H752V118H662Z', '#e6e4df');
  K.cut('M668 12l10 10l10 -10l10 10l10 -10M668 26l10 10l10 -10l10 10', 2);
  K.solid(
    'M706 10C756 20 760 92 718 108C698 116 678 108 668 98L656 114L648 106L662 88L672 84C696 102 726 98 734 72C742 46 730 24 706 10Z',
    '#f8f7f3',
  );
  K.solid('M668 40L690 28L704 46L694 52L732 100L720 110L684 62L674 68Z', '#f3f1ed');
  K.solid('M736 8l4 11h11l-9 7l4 11l-10 -7l-10 7l4 -11l-9 -7h11Z', '#f8f7f3');

  // ---- the mounted warrior: horses, his pointing arm, the pole ----
  K.cut('M378 144C430 128 440 170 500 140M380 160C420 148 430 176 466 168', 3);
  spear(K, 384, 160, 352);
  // a horse seen from the front, at the left: long face, ears, forelock, chest and legs
  K.solid(
    'M397 250C382 272 390 300 398 312L393 352H408L414 316L420 352H436L431 306C444 286 440 262 430 250Z',
    '#edebe6',
  );
  K.solid(
    'M397 176L399 156L409 170C414 168 418 168 422 170L432 156L434 178C438 196 430 210 428 224L424 250C420 260 408 260 405 250L401 222C396 204 392 194 397 176Z',
    '#f7f6f2',
  );
  K.dark('M400 190l9 3l-7 4ZM431 190l-9 3l7 4ZM408 242l4 7l-6 -1ZM421 242l-4 7l6 -1Z', '#6f6c65');
  K.cut(
    'M415 170C410 184 420 190 414 204M399 214C404 232 406 238 407 244M429 214C426 232 424 238 423 244M401 170l6 8M431 170l-6 8',
    2,
  );
  K.cut('M396 262C404 284 400 296 404 308M432 262C424 282 428 296 424 308', 2);
  // the horse behind, its head by the warrior's knee
  K.solid(
    'M662 352L650 272C630 262 604 244 588 236C578 244 562 252 556 242L580 206L586 186L596 200L606 188L608 204C640 208 672 234 684 270L690 352Z',
    '#edebe6',
  );
  K.cut(
    'M589 214l6 2M562 240l6 3M612 206C640 224 650 246 654 268M606 214C630 230 640 250 642 266M620 208C650 222 668 248 672 272',
    2.4,
  );
  // the warrior's horse, facing left: hind legs and tail
  K.solid(
    'M626 262C652 258 678 280 682 306C686 326 696 340 704 352H674C664 336 652 316 646 298C636 290 620 282 626 262Z',
    '#f1efeb',
  );
  K.cut('M640 270C668 290 668 320 690 348M634 278C654 296 660 320 678 346M652 268C676 288 678 316 696 344', 2);
  K.solid('M590 268L622 274L630 312L614 352H600L610 312L592 294Z', '#edebe6');
  // body, arched neck and head
  K.solid(
    'M468 252C466 230 480 210 490 198C474 196 462 204 450 212C438 220 424 214 430 202L458 170L458 152L470 164L478 150L484 168C508 172 522 190 530 214C538 232 552 238 576 236C606 232 634 244 636 268C636 292 612 304 590 300C560 308 524 306 500 300C478 294 470 276 468 252Z',
    '#f7f6f2',
  );
  K.cut(
    'M459 186l8 1M434 206l7 4M484 172C508 184 516 204 520 226M482 184C498 192 504 208 506 224M494 170C520 182 530 204 532 220M444 194L486 220L520 232',
    2.3,
  );
  K.cut('M500 262C496 280 502 292 512 298M596 252C612 262 612 286 598 298', 2);
  // forelegs, one lifted
  K.solid('M476 270L462 300L432 306L424 334L434 340L444 318L478 316L500 290Z', '#f6f5f1');
  K.solid('M504 292L520 296L512 326L516 352H502L498 324Z', '#f1efea');
  // saddle cloth, the rider's leg and boot
  K.solid('M530 232L596 232L604 276L566 286L528 272Z', '#edebe6');
  K.cut('M534 264L566 276L600 268', 2.4);
  // the rider: long coat, belt, pointed helmet, the arm stretched to the right
  K.solid('M536 164C524 186 530 214 526 236L582 240L576 210L578 176C572 160 546 156 536 164Z', '#f7f6f2');
  K.solid('M552 226L580 228L572 272L580 290L558 292L552 270Z');
  K.cut('M530 210L580 212', 5);
  K.cut('M542 216L536 234M556 216L558 236M556 168L548 206', 1.8);
  K.at(557, 144, 1.05, 1.05, () => {
    profile(K, 'helmet');
    K.solid('M2 14L14 14L8 30L2 24Z', '#edebe6');
  });
  K.solid(
    'M562 170L604 172L642 156L648 146L666 144L668 150L656 154L666 158L652 164L644 164L608 188L566 192Z',
    '#f8f7f3',
  );
  K.cut('M644 150L648 164M570 182L606 180L640 164', 1.8);
  K.solid('M540 172C522 184 512 198 498 208L506 218C522 208 536 200 550 192Z', '#f1efea');
  K.disc(498, 213, 7);
  K.cut('M496 212L440 204M497 216L452 214', 2);

  // ---- spearwomen at the right of the riders ----
  for (let i = 0; i < 9; i++) K.rib(`M${650 + i * 13} 134V${168 + (i % 3) * 6}`, 3.5);
  figure(K, 682, 186, 0.62, -1, 'hood');
  figure(K, 714, 178, 0.62, -1, 'hood');
  figure(K, 748, 184, 0.62, -1, 'hood');
  figure(K, 722, 238, 0.68, -1, 'hood');
  spear(K, 744, 214, 352);
  spear(K, 668, 166, 300);

  // ---- the years, and the face under a helmet with a star, half of it in shadow ----
  K.solid('M760 2H900V42H760Z', '#eae8e3');
  K.at(830, 36, 1, 1.45, () => K.words('1917-1967', 0, 0, 24, 132));
  K.solid('M760 48H906V164H760Z', '#edebe6');
  K.solid('M782 88C780 130 804 158 828 162C852 158 876 130 874 88Z', '#f7f6f2');
  K.dark('M830 90H872C874 130 852 156 830 161L836 134L828 128L838 120Z', '#aaa79f');
  K.solid('M774 94C770 66 800 60 814 58L828 46L842 58C868 62 888 72 884 96C850 82 808 82 774 94Z', '#f1efea');
  K.cut('M778 90C812 78 850 78 882 92', 3);
  K.dark('M828 60l4 10h10l-8 6l3 10l-9 -6l-9 6l3 -10l-8 -6h10Z', '#706d66');
  K.cut('M792 100L818 98M838 98L866 101', 4.5, '#77746d');
  K.cut('M797 108L813 108M843 108L860 109', 3, '#5f5c55');
  K.cut(
    'M828 100L824 128L832 131M808 140C820 136 836 137 848 141M812 147C824 152 836 151 844 148M790 118L804 142M868 118L852 144',
    2.4,
  );
  K.rib('M896 62L858 158', 8, '#efeee9');

  // ---- the words in Kazakh ----
  K.solid('M762 170H916V352H762Z', '#d6d4ce');
  ['ХАЛҚЫМЫЗ-', 'ДЫҢ ӨТКЕН', 'ЖОЛЫ ҰЛЫ', 'ЖОЛ. ОНЫҢ ЕР-', 'ЛІГІ ДЕ ОРАСАН'].forEach((t, i) =>
    K.words(t, 839, 196 + i * 29, 25, 146, '#f1efe9'),
  );
  K.cut('M774 336h130M774 345h96', 4);

  // ---- tall bars, and two men in caps ----
  for (let i = 0; i < 4; i++) K.rib(`M${918 + i * 15} ${48 + (i % 2) * 5}V164`, 9);
  figure(K, 950, 176, 0.94, 1, 'cap');
  figure(K, 1000, 166, 0.98, 1, 'cap', { arm: 'up' });
}
/* the other wall: soldiers, cosmonauts, women harvesting (only the subjects are known) */
function eastPanel(K) {
  waves(K, 'M0 16C60 -8 100 48 170 24S260 24 300 40', 7, 16);
  waves(K, 'M680 18C740 -6 790 46 860 24S980 20 1040 36', 8, 16);
  for (let i = 0; i < 5; i++) {
    spear(K, 30 + i * 52, 88 + (i % 2) * 14, 352);
    figure(K, 56 + i * 52, 134 + (i % 2) * 18, 1.05, 1, 'helmet');
  }
  for (let r = 26; r <= 90; r += 16) K.cut(`M${420 - r} 96a${r} ${r * 0.62} -20 1 0 ${2 * r} 0`, 3);
  K.disc(420, 82, 22);
  K.solid('M470 120L560 26L572 30L566 44L486 130Z');
  figure(K, 350, 126, 1.25, 1, 'space', { arm: 'up' });
  figure(K, 452, 164, 1.12, 1, 'space', { arm: 'out' });
  K.solid('M530 150H650V352H530Z', '#e6e4de');
  for (let r = 0; r < 7; r++)
    for (let c = 0; c < 8; c++)
      if ((r * 5 + c * 3) % 7) K.cut(`M${542 + c * 13} ${168 + r * 26}l${((r + c) % 3) * 3} 13h5`, 3.5, '#f0eee8');
  for (let i = 0; i < 4; i++) {
    const x = 704 + i * 88,
      y = 132 + (i % 2) * 22;
    figure(K, x, y, 1.05, i % 2 ? -1 : 1, 'hood', { arm: 'out' });
    const s = i % 2 ? -1 : 1;
    for (let k = -3; k <= 3; k++)
      K.rib(`M${x + 44 * s} ${y + 96}Q${x + 46 * s} ${y + 40} ${x + 44 * s + k * 11} ${y - 14 + Math.abs(k) * 8}`, 3.5);
    K.cut(`M${x + 34 * s} ${y + 52}l20 0`, 6);
  }
}
/* paint one stretch of a panel into the rectangle (x, y, w, h) of the colour sheet g and the night sheet e */
function panel(g, e, draw, from, to, x, y, w, h) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.translate(x, y);
  g.scale(w / (to - from), h / PH);
  g.translate(-from, 0);
  g.fillStyle = '#e2e0db';
  g.fillRect(0, 0, PW, PH);
  g.lineCap = g.lineJoin = 'round';
  draw(carver(g));
  g.restore();
  // soft uplight at night
  const q = e.createLinearGradient(0, y + h, 0, y);
  q.addColorStop(0, '#6a5a40');
  q.addColorStop(1, '#181410');
  e.fillStyle = q;
  e.fillRect(x, y, w, h);
}
/* the west panel has a sheet to itself, in two halves one above the other */
function westSheet(g, e) {
  panel(g, e, westPanel, 0, PW / 2, 0, 0, 512, 256);
  panel(g, e, westPanel, PW / 2, PW, 0, 256, 512, 256);
}
/* a heap of red apples with green leaves behind glass, painted into the free strip of the sheet */
function apples(g, e, x, y, w, h) {
  let s = 4711;
  const rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296,
    heap = [];
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = '#2c0808';
  g.fillRect(x, y, w, h);
  for (let r = 0; r * 25 < h + 40; r++)
    for (let c = 0; c * 31 < w + 50; c++)
      heap.push([x + c * 31 + (r % 2) * 15 + (rand() - 0.5) * 17, y + r * 25 + (rand() - 0.5) * 15, rand()]);
  heap.sort((a, b) => a[2] - b[2]);
  heap.forEach(([X, Y]) => {
    const r = 17 + rand() * 4,
      [lit, mid, dim] = [
        ['#ff9a78', '#de2a20', '#5e0a0c'],
        ['#ffa874', '#dc4224', '#64100c'],
        ['#f7705c', '#bf181c', '#4c080c'],
      ][(rand() * 3) | 0],
      q = g.createRadialGradient(X - r * 0.35, Y - r * 0.4, 1, X, Y, r);
    q.addColorStop(0, lit);
    q.addColorStop(0.35, mid);
    q.addColorStop(0.7, mid);
    q.addColorStop(1, dim);
    g.fillStyle = q;
    g.beginPath();
    g.arc(X, Y, r, 0, 7);
    g.fill();
  });
  for (let i = 0; i < 95; i++) {
    g.save();
    g.translate(x + rand() * w, y + rand() * h);
    g.rotate(rand() * 6.28);
    g.fillStyle = ['#2c9a5c', '#3bad6c', '#1f7d49'][(rand() * 3) | 0];
    g.beginPath();
    g.moveTo(-13, 0);
    g.quadraticCurveTo(0, -11, 13, 0);
    g.quadraticCurveTo(0, 11, -13, 0);
    g.fill();
    g.restore();
  }
  g.restore();
  e.fillStyle = '#000';
  e.fillRect(x, y, w, h);
}
function sheet(g, e) {
  panel(g, e, eastPanel, 0, PW, 0, 0, 512, 200);
  apples(g, e, 0, 202, 512, 196);
  // glazing: four different panes side by side, each 128 by 112
  for (let i = 0; i < 4; i++) {
    const x = i * 128,
      q = g.createLinearGradient(0, 400, 0, 512);
    q.addColorStop(0, '#4a6478');
    q.addColorStop(0.55, '#60727c');
    q.addColorStop(1, '#2c2e30');
    g.fillStyle = q;
    g.fillRect(x, 400, 128, 112);
    g.fillStyle = 'rgba(200,220,235,.16)';
    g.beginPath();
    g.moveTo(x + 20 + i * 9, 400);
    g.lineTo(x + 52 + i * 9, 400);
    g.lineTo(x + 8 + i * 9, 512);
    g.lineTo(x - 24 + i * 9, 512);
    g.fill();
    e.fillStyle = ['#d9a85c', '#b98a48', '#e8c078', '#8a6a3c'][i];
    e.fillRect(x, 400, 128, 112);
    e.fillStyle = 'rgba(0,0,0,.55)';
    e.fillRect(x, 470 + i * 6, 128, 40);
    for (let k = 0; k < 3; k++) e.fillRect(x + ((k * 47 + i * 23) % 110), 448, 9, 64);
  }
}
/* a piece of the sheet, in canvas pixels, on the quad a (bottom left) b (bottom right) c d */
function art(B, a, b, c, d, hint, x0, y0, x1, y1, mat = 'armanArt') {
  const u0 = x0 / 512,
    u1 = x1 / 512,
    v0 = 1 - y1 / 512,
    v1 = 1 - y0 / 512;
  B.quad(mat, a, b, c, d, hint, '#fff', [u0, v0, u1, v0, u1, v1, u0, v1]);
}

/* ---------- walls and roofs from the footprint ---------- */
function prism(B, pts, y0, y1, color, roof, skip = () => false) {
  let area = 0;
  pts.forEach(([x, z], i) => {
    const [a, b] = pts[(i + 1) % pts.length];
    area += x * b - a * z;
  });
  const s = area > 0 ? 1 : -1;
  pts.forEach(([x, z], i) => {
    const [a, b] = pts[(i + 1) % pts.length];
    if (skip(x, z, a, b)) return;
    const l = Math.hypot(a - x, b - z);
    B.quad('plain', [x, y0, z], [a, y0, b], [a, y1, b], [x, y1, z], [(s * (b - z)) / l, 0, (s * (x - a)) / l], color);
  });
  const flat = pts.map(([x, z]) => new THREE.Vector2(x, z));
  for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
    const [a, b, c] = t.map((i) => [pts[i][0], y1, pts[i][1]]);
    B.quad('plain', a, b, c, c, [0, 1, 0], roof);
  }
}
/* a lip round the roof edge of a part: it follows the outline, slanted edges too, and is mitred at the corners.
   `open` names an edge without a lip; the runs beside it end square on that edge */
function coping(B, pts, y, h, out, color, open = () => false) {
  const n = pts.length,
    area = pts.reduce((t, [x, z], i) => t + x * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * z, 0),
    s = area > 0 ? 1 : -1,
    // per edge: its outward direction, and how far the lip reaches
    edges = pts.map(([x, z], i) => {
      const [a, b] = pts[(i + 1) % n],
        l = Math.hypot(a - x, b - z);
      return { nx: (s * (b - z)) / l, nz: (s * (x - a)) / l, d: open(x, z, a, b) ? 0 : out };
    }),
    // corner i moved out (side 1) or in (side -1): where the two shifted edges meet
    corner = (i, side) => {
      const e = edges[(i + n - 1) % n],
        f = edges[i],
        k = e.nx * f.nz - e.nz * f.nx;
      return [pts[i][0] + (side * (e.d * f.nz - f.d * e.nz)) / k, pts[i][1] + (side * (f.d * e.nx - e.d * f.nx)) / k];
    },
    O = pts.map((_, i) => corner(i, 1)),
    I = pts.map((_, i) => corner(i, -1)),
    wall = ([x, z], [a, b], hint) => B.quad('plain', [x, y, z], [a, y, b], [a, y + h, b], [x, y + h, z], hint, color);
  edges.forEach(({ nx, nz, d }, i) => {
    const j = (i + 1) % n;
    if (!d) {
      // close the ends of the runs on either side
      wall(O[i], I[i], [nx, 0, nz]);
      wall(O[j], I[j], [nx, 0, nz]);
      return;
    }
    wall(O[i], O[j], [nx, 0, nz]);
    wall(I[i], I[j], [-nx, 0, -nz]);
    for (const [q, up] of [
      [y, -1],
      [y + h, 1],
    ])
      B.quad('plain', ...[O[i], O[j], I[j], I[i]].map(([x, z]) => [x, q, z]), [0, up, 0], color);
  });
}

/* ---------- the blue band: letters are left white between blue pieces, as on the wall in the 2025 photo ---------- */
// the blue pieces of a small letter, in a box one wide and one high
const SMALL = {
  К: ['.3 .62 .3 1 .74 1', '.3 .38 .74 0 .3 0', '.46 .5 1 .98 1 .02'],
  И: ['.24 .34 .24 1 .72 1', '.28 0 .76 0 .76 .66'],
  Н: ['.27 .6 .73 .6 .73 1 .27 1', '.27 0 .73 0 .73 .42 .27 .42'],
  О: [
    '.28 .5 .36 .22 .64 .22 .72 .5',
    '.28 .5 .72 .5 .64 .78 .36 .78',
    '.02 1 .02 .72 .26 1',
    '.98 1 .74 1 .98 .72',
    '.02 0 .26 0 .02 .28',
    '.98 0 .98 .28 .74 0',
  ],
  Т: ['.02 0 .38 0 .38 .8 .02 .8', '.62 0 .98 0 .98 .8 .62 .8'],
  Е: ['.28 .2 1 .2 1 .42 .28 .42', '.28 .59 1 .59 1 .8 .28 .8'],
  А: ['.02 .1 .38 1 .02 1', '.98 .1 .98 1 .62 1', '.34 0 .66 0 .59 .18 .41 .18', '.44 .34 .56 .34 .5 .62'],
  Р: ['.28 .62 .66 .62 .66 .82 .28 .82', '.28 0 1 0 1 .42 .28 .42'],
};
const BANDH = 0.46;
/* the band on the wall z, its foot at y; all places along the wall were measured from the photo, in metres */
function frieze(B, y, z) {
  const poly = (list, color = BLUE, dz = 0) => {
      const p = list.map(([x, q]) => [x, y + q * BANDH, z + dz]);
      for (let i = 1; i < p.length - 1; i += 2)
        B.quad('plain', p[0], p[i], p[i + 1], p[Math.min(i + 2, p.length - 1)], [0, 0, 1], color);
    },
    block = (a0, b0, b1, a1) =>
      poly([
        [a0, 0],
        [b0, 0],
        [b1, 1],
        [a1, 1],
      ]);
  const word = (t, x, w) => {
    [...t].forEach((ch, i) => {
      for (const s of SMALL[ch]) {
        const n = s.split(' ').map(Number),
          pts = [];
        for (let k = 0; k < n.length; k += 2) pts.push([x + (i + 0.06 + n[k] * 0.86) * w, n[k + 1]]);
        poly(pts);
      }
      // the hairlines between the letters
      poly([
        [x + (i + 0.985) * w, 0],
        [x + (i + 1.025) * w, 0],
        [x + (i + 1.025) * w, 1],
        [x + (i + 0.985) * w, 1],
      ]);
    });
  };
  // a strip of folk ornament up a white gap: paired hooks either side of a stem
  const ornament = (a, b) => {
    const at = (s, q) => [a + (b - a) * q + s, q];
    for (let k = 0; k < 5; k++) {
      const q = 0.1 + k * 0.17,
        r = k % 2 ? 0.045 : 0.07;
      poly([at(-r, q + 0.06), at(0, q - 0.03), at(r, q + 0.06), at(0, q + 0.15)]);
      poly([at(-r * 0.45, q + 0.06), at(0, q + 0.02), at(r * 0.45, q + 0.06), at(0, q + 0.1)], WHITE, 0.004);
    }
  };
  block(-1.1, -0.54, -0.54, -1.1);
  word('КИНОТЕАТР', -0.42, 0.47);
  // А
  block(3.85, 4.7, 4.95, 3.85);
  block(4.85, 4.94, 5.05, 4.96);
  ornament(5.2, 5.08);
  block(5.38, 6.27, 6.27, 5.17);
  // Р
  ornament(6.42, 6.42);
  block(6.57, 6.62, 6.62, 6.57);
  block(6.62, 7.94, 8.18, 6.98);
  poly(
    [
      [6.64, 0.34],
      [6.82, 0.4],
      [6.96, 0.55],
      [7.02, 0.74],
      [7, 1],
      [6.64, 1],
    ],
    WHITE,
    0.004,
  );
  // М
  block(8.14, 8.23, 8.34, 8.25);
  ornament(8.5, 8.36);
  block(8.58, 8.67, 8.52, 8.43);
  ornament(8.82, 8.66);
  // А
  block(8.98, 9.95, 10.15, 8.73);
  block(10.07, 10.16, 10.26, 10.17);
  ornament(10.42, 10.29);
  block(10.57, 11.5, 11.5, 10.32);
  // Н
  ornament(11.63, 11.63);
  poly([
    [11.82, 0.22],
    [11.88, 0.22],
    [11.88, 1],
    [11.82, 1],
  ]);
  poly([
    [11.82, 0],
    [11.88, 0],
    [11.88, 0.12],
    [11.82, 0.12],
  ]);
  ornament(12.07, 12.07);
  block(12.2, 13.05, 13.05, 12.2);
  word('КИНО', 13.13, 0.44);
  // beyond the edge of the photo: estimated
  block(15, 20.2, 20.2, 15);
}

/* ---------- small things ---------- */
/* a row of dark brown window panes on a face looking north (+z) */
function glazing(B, x0, x1, y0, y1, z, step = 1.1, doors = []) {
  const n = Math.max(1, Math.round((x1 - x0) / step)),
    w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w,
      p = (i * 7 + 3) % 4;
    art(B, [a, y0, z], [a + w, y0, z], [a + w, y1, z], [a, y1, z], [0, 0, 1], p * 128 + 2, 402, p * 128 + 126, 510);
  }
  for (let i = 0; i <= n; i++) B.box('plain', x0 + i * w, y0, z + 0.02, 0.11, y1 - y0, 0.1, WOOD);
  for (const y of [y0, y1 - 0.55, y1 - 0.08]) B.box('plain', (x0 + x1) / 2, y, z + 0.02, x1 - x0, 0.08, 0.09, WOOD);
  for (const x of doors) {
    for (const s of [-0.55, 0.55]) B.box('plain', x + s, y0, z + 0.06, 0.16, 2.35, 0.1, WOOD);
    B.box('plain', x, y0 + 2.3, z + 0.06, 1.26, 0.14, 0.1, WOOD);
    B.box('plain', x, y0, z + 0.06, 1.1, 0.22, 0.1, WOOD);
    B.box('plain', x + 0.34, y0 + 0.95, z + 0.13, 0.05, 0.4, 0.05, '#c9c9c4');
  }
}
/* a ring or a four-point star in faint outline on the blue wall */
function sign(B, x, y, z, r, star) {
  const n = star ? 8 : 12,
    at = (k, q) => {
      const t = (k * Math.PI * 2) / n,
        rr = star && k % 2 ? q * 0.34 : q;
      return [x + Math.sin(t) * rr, y + Math.cos(t) * rr, z];
    };
  for (let k = 0; k < n; k++)
    B.quad('plain', at(k, r), at(k + 1, r), at(k + 1, r - 0.06), at(k, r - 0.06), [0, 0, 1], '#5876cf');
}
/* a loose bush: a leaning main shoot and two lower ones, each a ragged cone */
function thuja(B, x, z, y, h, r, k) {
  for (const [dx, dz, q, w] of [
    [0, 0, 1, 1],
    [r * 0.7 * Math.sin(k * 2.1 + 1), 0.16, 0.62, 0.72],
    [-r * 0.75 * Math.cos(k * 1.7), 0.1, 0.74, 0.62],
  ])
    B.lathe(
      'plain',
      x + dx,
      z + dz,
      [
        [r * w * 0.6, y],
        [r * w, y + h * q * 0.22],
        [r * w * 0.9, y + h * q * 0.45],
        [r * w * 0.7, y + h * q * 0.65],
        [r * w * 0.45, y + h * q * 0.83],
        [0.01, y + h * q],
      ],
      6,
      '#2f4a2c',
      (i, j) => (j % 2 ? ['#41613a', '#3a5a38', '#4a6a40'] : ['#27402a', '#2c4a30', '#223a26'])[((i % 6) + j + k) % 3],
    );
}
function unit(B, x, y, z, turn) {
  const [w, d] = turn ? [0.5, 1.1] : [1.1, 0.5];
  B.box('plain', x, y, z, w, 0.8, d, '#dddcd6');
  if (turn) for (let k = 0; k < 4; k++) B.box('plain', x, y + 0.14 + k * 0.15, z, w + 0.03, 0.05, d * 0.8, '#55585a');
  else for (let k = 0; k < 4; k++) B.box('plain', x, y + 0.14 + k * 0.15, z, w * 0.8, 0.05, d + 0.03, '#55585a');
}
/* a smooth surface through rows of points (all rows the same length); hint says roughly where its middle faces */
function skin(B, rows, color, hint, wrap = false) {
  const [X, Z, k, s] = B.tf,
    b = B.buf('plain', X, Z),
    o = b.p.length / 3,
    n = rows.length,
    m = rows[0].length,
    c = new THREE.Color(color),
    sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]],
    normal = (i, j) => {
      const u = wrap
          ? sub(rows[i][(j + 1) % (m - 1)], rows[i][(j + m - 2) % (m - 1)])
          : sub(rows[i][Math.min(m - 1, j + 1)], rows[i][Math.max(0, j - 1)]),
        v = sub(rows[Math.min(n - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]),
        q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...q);
      return l < 1e-7 ? null : q.map((t) => t / l);
    },
    t = normal(n >> 1, m >> 1) || hint,
    f = t[0] * hint[0] + t[1] * hint[1] + t[2] * hint[2] < 0 ? -1 : 1;
  rows.forEach((row, i) =>
    row.forEach((p, j) => {
      const q = normal(i, j)?.map((t) => t * f) || hint;
      b.p.push(X + p[0] * k + p[2] * s, p[1], Z - p[0] * s + p[2] * k);
      b.n.push(q[0] * k + q[2] * s, q[1], q[2] * k - q[0] * s);
      b.u.push(0, 0);
      b.c.push(c.r, c.g, c.b);
    }),
  );
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = o + i * m + j,
        d = a + m;
      if (f > 0) b.i.push(a, a + 1, d + 1, a, d + 1, d);
      else b.i.push(a, d + 1, a + 1, a, d, d + 1);
    }
}
/* the old yellow saloon full of apples that stands on the pavement: a rounded 1950s shape, no make, no badge.
   B is already turned to the car: +x is its nose; g the ground */
function appleCar(B, g) {
  const Y = '#eda60f',
    LINE = '#8a5c08',
    CHROME = '#cdd1d4',
    DARK = '#1d1c1c',
    WHEELS = [-1.1, 1.28];
  const put = (a, h, s) => [a, g + h, s];
  // along the car: half width, top of the wings, top of the bonnet or boot, sill
  const KEYS = [
    [-2, 0.6, 0.84, 0.84, 0.5],
    [-1.94, 0.69, 0.92, 0.93, 0.45],
    [-1.75, 0.74, 0.97, 1, 0.4],
    [-1.4, 0.775, 1, 1.03, 0.37],
    [0.9, 0.785, 1.01, 1.05, 0.36],
    [1.3, 0.78, 1, 1.04, 0.37],
    [1.7, 0.765, 0.98, 0.98, 0.4],
    [1.94, 0.745, 0.955, 0.9, 0.43],
    [2.02, 0.72, 0.93, 0.84, 0.45],
    [2.05, 0.68, 0.89, 0.79, 0.47],
  ];
  const at = (a) => {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1][0] < a) i++;
    const t = (a - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]);
    return KEYS[i].map((v, k) => v + (KEYS[i + 1][k] - v) * t);
  };
  const along = KEYS.map((k) => k[0]);
  for (const w of WHEELS) for (let k = 0; k <= 10; k++) along.push(w + Math.cos((k * Math.PI) / 10) * 0.43);
  along.push(-0.3, 0.3);
  along.sort((a, b) => a - b);
  const rows = [],
    floor = [];
  for (const a of along) {
    const [, w, hw, hc, sill] = at(a);
    let h0 = sill;
    for (const q of WHEELS) if (Math.abs(a - q) < 0.4301) h0 = Math.max(h0, 0.34 + Math.sqrt(0.185 - (a - q) ** 2));
    const half = [
      [w * 0.95, h0],
      [w * 0.99, h0 + 0.05],
      [w, h0 + (hw - 0.16 - h0) * 0.5],
      [w * 0.992, hw - 0.14],
      [w * 0.96, hw - 0.055],
      [w * 0.89, hw - 0.01],
      [w * 0.78, hw],
      [w * 0.62, hw * 0.5 + hc * 0.5 - 0.004],
      [w * 0.32, hc],
      [0, hc + 0.008],
    ];
    rows.push([
      ...half.map(([s, h]) => put(a, h, s)),
      ...half
        .slice(0, -1)
        .reverse()
        .map(([s, h]) => put(a, h, -s)),
    ]);
    floor.push([a, w * 0.95, h0]);
  }
  skin(B, rows, Y, [0, 1, 0]);
  for (let i = 0; i + 1 < floor.length; i++) {
    const [a, w, h] = floor[i],
      [c, v, q] = floor[i + 1];
    B.quad('plain', put(a, h, -w), put(c, q, -v), put(c, q, v), put(a, h, w), [0, -1, 0], DARK);
  }
  for (const [row, dir] of [
    [rows[0], -1],
    [rows[rows.length - 1], 1],
  ])
    for (let k = 0; k < 9; k++)
      B.quad('plain', row[k], row[k + 1], row[17 - k], row[18 - k], [dir, 0, 0], k < 3 && dir > 0 ? '#e09c0d' : Y);

  // the roof on its pillars: level rings, tighter towards the top
  const ring = ([h, front, back, w]) => {
    const r = Math.min(0.11, w * 0.6),
      half = [[front, 0]];
    for (let k = 0; k <= 4; k++) {
      const t = (k * Math.PI) / 8;
      half.push([front - r + Math.cos(t) * r, w - r + Math.sin(t) * r]);
    }
    half.push([(front + back) / 2, w]);
    for (let k = 0; k <= 4; k++) {
      const t = (k * Math.PI) / 8;
      half.push([back + r - Math.sin(t) * r, w - r + Math.cos(t) * r]);
    }
    half.push([back, 0]);
    const all = [
      ...half,
      ...half
        .slice(0, -1)
        .reverse()
        .map(([a, s]) => [a, -s]),
    ];
    return all.map(([a, s]) => put(a, h, s));
  };
  skin(
    B,
    [
      [0.98, 1.02, -1.48, 0.725],
      [1.06, 0.93, -1.41, 0.7],
      [1.48, 0.44, -1.06, 0.575],
      [1.53, 0.36, -0.98, 0.54],
      [1.575, 0.2, -0.82, 0.44],
      [1.6, -0.05, -0.55, 0.24],
      [1.605, -0.28, -0.32, 0.02],
    ].map(ring),
    Y,
    [-1, 0.2, 0],
    true,
  );
  // flat panes painted with the heap of apples; spot(u, h, out) is a place on the glass
  const pane = (corners, spot, hint, x0) => {
    const outline = [],
      cu = corners.reduce((t, p) => t + p[0], 0) / 4,
      ch = corners.reduce((t, p) => t + p[1], 0) / 4,
      low = Math.min(...corners.map((p) => p[0]));
    corners.forEach((p, i) => {
      const a = corners[(i + 3) % 4],
        b = corners[(i + 1) % 4],
        to = (q) => {
          const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [p[0] + ((q[0] - p[0]) * 0.09) / l, p[1] + ((q[1] - p[1]) * 0.09) / l];
        },
        s = to(a),
        e = to(b);
      for (const t of [0, 0.33, 0.67, 1])
        outline.push([0, 1].map((k) => (1 - t) * (1 - t) * s[k] + 2 * t * (1 - t) * p[k] + t * t * e[k]));
    });
    const uv = ([u, h]) => [(x0 + (u - low) * 300) / 512, 1 - (392 - (h - 1.08) * 340) / 512];
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length],
        wide = ([u, h]) => {
          const l = Math.hypot(u - cu, h - ch);
          return spot(u + ((u - cu) * 0.022) / l, h + ((h - ch) * 0.022) / l, 0.008);
        };
      B.quad('plain', spot(cu, ch, 0.008), wide(p), wide(q), wide(q), hint, LINE);
      const c = [cu, ch];
      B.quad('armanArt', spot(cu, ch, 0.018), spot(...p, 0.018), spot(...q, 0.018), spot(...q, 0.018), hint, '#fff', [
        ...uv(c),
        ...uv(p),
        ...uv(q),
        ...uv(q),
      ]);
    });
  };
  for (const side of [-1, 1]) {
    const spot = (a, h, out) => put(a, h, side * (0.7 - ((h - 1.06) / 0.42) * 0.125 + out));
    const x = side > 0 ? 6 : 180;
    pane(
      [
        [-1.2, 1.09],
        [-0.43, 1.09],
        [-0.43, 1.46],
        [-0.96, 1.46],
      ],
      spot,
      [0, 0.2, side],
      x,
    );
    pane(
      [
        [-0.33, 1.09],
        [0.72, 1.09],
        [0.31, 1.46],
        [-0.33, 1.46],
      ],
      spot,
      [0, 0.2, side],
      x + 90,
    );
  }
  for (const [a0, a1, dir, x] of [
    [0.93, 0.44, 1, 20],
    [-1.41, -1.06, -1, 40],
  ])
    pane(
      [
        [-0.6, 1.09],
        [0.6, 1.09],
        [0.485, 1.46],
        [-0.485, 1.46],
      ],
      (s, h, out) => put(a0 + ((a1 - a0) * (h - 1.06)) / 0.42 + dir * out, h + out * 0.5, s),
      [dir, 0.8, 0],
      x,
    );

  // round things: profile [radius, along the axle] turned about an axle through (a, h, s)
  const turned = (profile, seg, a, h, s, axis, dir, color, hint = axis === 'x' ? [dir, 0, 0] : [0, 0, dir]) =>
    skin(
      B,
      profile.map(([r, d]) =>
        Array.from({ length: seg + 1 }, (_, k) => {
          const t = (k * Math.PI * 2) / seg,
            p = Math.cos(t) * r,
            q = Math.sin(t) * r;
          return axis === 'x' ? put(a + d * dir, h + q, s + p) : put(a + p, h + q, s + d * dir);
        }),
      ),
      color,
      hint,
      true,
    );
  for (const a of WHEELS) {
    B.box('plain', a, g + 0.27, 0, 0.1, 0.1, 1.2, DARK);
    B.box('plain', a, g + 0.36, 0, 0.84, 0.42, 1.06, DARK); // the wheel housings, so no daylight shows through
    for (const side of [-1, 1]) {
      turned(
        [
          [0.2, -0.2],
          [0.3, -0.19],
          [0.325, -0.16],
          [0.33, -0.08],
          [0.325, 0],
          [0.29, 0.035],
          [0.21, 0.03],
        ].reverse(),
        20,
        a,
        0.33,
        side * 0.71,
        'z',
        side,
        '#232426',
        [-1, 0, 0],
      );
      turned(
        [
          [0.215, 0.032],
          [0.195, 0.03],
          [0.17, -0.02],
          [0.11, 0],
          [0.06, 0.02],
          [0, 0.03],
        ],
        20,
        a,
        0.33,
        side * 0.71,
        'z',
        side,
        '#b4babf',
      );
      turned(
        [
          [0.045, 0.02],
          [0.035, 0.05],
          [0, 0.052],
        ],
        10,
        a,
        0.33,
        side * 0.71,
        'z',
        side,
        '#54585b',
      );
    }
  }
  // it rests on a white block
  B.box('plain', 0.05, g - 0.05, 0, 0.5, 0.42, 1.1, '#cfccc4');
  for (const side of [-1, 1]) {
    // headlights let into the wings, chrome rims
    turned(
      [
        [0.127, -0.1],
        [0.129, 0.015],
        [0.12, 0.045],
        [0.1, 0.035],
      ],
      18,
      2.03,
      0.775,
      side * 0.545,
      'x',
      1,
      CHROME,
    );
    turned(
      [
        [0.101, 0.034],
        [0.06, 0.05],
        [0, 0.056],
      ],
      18,
      2.03,
      0.775,
      side * 0.545,
      'x',
      1,
      '#eef1ea',
    );
    turned(
      [
        [0.045, 0],
        [0.04, 0.04],
        [0, 0.055],
      ],
      10,
      2.05,
      0.575,
      side * 0.53,
      'x',
      1,
      '#e4e4da',
    );
    B.box('plain', -1.98, g + 0.68, side * 0.5, 0.08, 0.15, 0.09, '#a82420');
    // the chrome strip along the side, stepping down at the back door
    const strip = [
      [-1.88, 0.8],
      [-1.4, 0.83],
      [-0.85, 0.83],
      [-0.5, 0.78],
      [0.72, 0.765],
    ];
    for (let i = 0; i + 1 < strip.length; i++) {
      const [a, h] = strip[i],
        [c, q] = strip[i + 1],
        s = (t) => side * (at(t)[1] + 0.008);
      B.quad(
        'plain',
        put(a, h, s(a)),
        put(c, q, s(c)),
        put(c, q + 0.028, s(c)),
        put(a, h + 0.028, s(a)),
        [0, 0, side],
        CHROME,
      );
    }
    for (const a of [-0.38, 0.8]) B.box('plain', a, g + 0.42, side * 0.784, 0.014, 0.44, 0.012, LINE);
    B.box('plain', 0.21, g + 0.42, side * 0.78, 1.18, 0.012, 0.016, LINE);
    for (const a of [-0.52, 0.02]) B.box('plain', a, g + 0.9, side * 0.79, 0.15, 0.025, 0.035, CHROME);
  }
  // the wide grille under a chrome bar, and the bumpers
  B.box('plain', 2.05, g + 0.5, 0, 0.02, 0.14, 0.9, '#5d3f06');
  for (let k = 0; k < 4; k++) B.box('plain', 2.062, g + 0.505 + k * 0.038, 0, 0.02, 0.014, 0.9, '#f0b526');
  for (let k = 0; k <= 12; k++) B.box('plain', 2.062, g + 0.5, (k - 6) * 0.075, 0.018, 0.14, 0.012, '#f0b526');
  for (const side of [-1, 1])
    B.quad(
      'plain',
      put(2.075, 0.665, 0),
      put(2.075, 0.62, side * 0.62),
      put(2.075, 0.65, side * 0.62),
      put(2.075, 0.7, 0),
      [1, 0.2, 0],
      CHROME,
    );
  for (const [a, dir] of [
    [2.1, 1],
    [-2.03, -1],
  ])
    skin(
      B,
      [
        [0.36, -0.03],
        [0.38, 0.02],
        [0.42, 0.035],
        [0.46, 0.02],
        [0.475, -0.03],
      ].map(([h, d]) =>
        [
          [-0.34, -0.8],
          [-0.12, -0.8],
          [-0.03, -0.72],
          [0, -0.5],
          [0.01, 0],
          [0, 0.5],
          [-0.03, 0.72],
          [-0.12, 0.8],
          [-0.34, 0.8],
        ].map(([q, s]) => put(a + dir * (q + d), h, s * (1 + (Math.abs(s) > 0.7 ? d * 0.5 : 0)))),
      ),
      CHROME,
      [dir, 0, 0],
    );
}

/* what draw() adds is leaned to a slope: `along` and `across` are the rise per metre on the local x and z axes */
function tilted(B, along, across, draw) {
  const [X, Z, k, s] = B.tf,
    from = new Map([...B.m].map(([name, b]) => [name, b.p.length]));
  draw();
  for (const [name, { p }] of B.m)
    for (let i = from.get(name) || 0; i < p.length; i += 3) {
      const dx = p[i] - X,
        dz = p[i + 2] - Z;
      p[i + 1] += (dx * k - dz * s) * along + (dx * s + dz * k) * across;
    }
}
/* soft dark patches on the paving where the tyres and the block stand, and a faint one under the whole car */
function contact(B, y) {
  const patch = (a, b, w, d, soft, dark) => {
    const ring = (o) => [
        [a - w - o, y, b - d - o],
        [a + w + o, y, b - d - o],
        [a + w + o, y, b + d + o],
        [a - w - o, y, b + d + o],
      ],
      p = ring(0),
      q = ring(soft),
      v = 1 - dark;
    B.quad('ao', ...p, [0, 1, 0], '#fff', [0, v, 1, v, 1, v, 0, v]);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      B.quad('ao', p[i], p[j], q[j], q[i], [0, 1, 0], '#fff', [0, v, 1, v, 1, 0.98, 0, 0.98]);
    }
  };
  patch(0.05, 0, 1.55, 0.55, 0.4, 0.75);
  patch(0.05, 0, 0.25, 0.55, 0.14, 0.95);
  for (const a of [-1.1, 1.28]) for (const b of [-0.77, 0.77]) patch(a, b, 0.13, 0.11, 0.17, 1);
}

function levels(ground) {
  const D = ground(0, 32.5); // the pavement in front of the north face; the ground climbs about 2.5 m to the south
  return {
    D,
    TOP: D + 8.5,
    LOW: D + 2.95, // the roof of the low stretch of the west annex; its parapet tops out 0.1 higher
    WESTTOP: D + 4.3,
    SOUTHTOP: Math.max(ground(-10, -29.5), ground(14, -29.5)) + 3.2,
  };
}

function build(B, { year, ground, out }) {
  const { D, TOP, LOW, WESTTOP, SOUTHTOP } = levels(ground),
    Y0 = D - 4,
    EAVE = D + 2.8,
    snack = year >= 2015,
    crown = year < 2000,
    pyramid = year >= 2000,
    frame = year >= 2009 && year < 2019;

  // the two-storey block: its north face starts above the ground floor
  prism(B, MAIN, Y0, TOP, WHITE, ROOF, (x, z, a, b) => z > 31 && b > 31);
  B.quad('plain', [-15.7, EAVE, 31.8], [20.47, EAVE, 31.8], [20.47, TOP, 31.8], [-15.7, TOP, 31.8], [0, 0, 1], WHITE);
  coping(B, MAIN, TOP - 0.06, 0.22, 0.14, SHADE);
  // one-storey parts
  // the two stretches of the west annex meet at z = -1: no walls inside the joint, only the step up to the higher roof,
  // and the low parapet stops flush against it
  const joint = (x, z, a, b) => z === -1 && b === -1;
  prism(B, WESTN, Y0, LOW, WHITE, ROOF2, joint);
  coping(B, WESTN, LOW - 0.5, 0.6, 0.1, PARAPET, joint);
  prism(B, WESTS, Y0, WESTTOP, WHITE, ROOF2, joint);
  coping(B, WESTS, WESTTOP - 0.5, 0.6, 0.1, PARAPET);
  B.quad(
    'plain',
    [20.47, LOW - 0.1, -1],
    [32.69, LOW - 0.1, -1],
    [32.69, WESTTOP, -1],
    [20.47, WESTTOP, -1],
    [0, 0, 1],
    WHITE,
  );
  // a strip just behind the outer faces, so no light shows through the hairline between them
  B.quad('plain', [32.67, Y0, -0.7], [32.67, Y0, -1.3], [32.67, LOW, -1.3], [32.67, LOW, -0.7], [1, 0, 0], WHITE);
  // the north end stands higher, behind the folded cornice
  B.box('plain', (BAY0 + 26.75) / 2, LOW - 0.1, 31.66, 26.75 - BAY0, 1.3, 0.3, WHITE);
  prism(B, SOUTH, Y0, SOUTHTOP, WHITE, ROOF2);
  coping(B, SOUTH, SOUTHTOP - 0.4, 0.5, 0.08, PARAPET);
  prism(B, EAST, Y0, D + 4.4, WHITE, ROOF2);
  coping(B, EAST, D + 3.95, 0.55, 0.08, PARAPET);
  prism(B, NE, Y0, D + 4.4, WHITE, ROOF2);
  coping(B, NE, D + 4.0, 0.5, 0.1, SHADE);

  // small square studs on the white walls
  for (let x = 0.46; x <= 19.6; x += 2.12)
    for (const h of [3.8, 5.95, 7.6]) B.box('plain', x, D + h, 31.82, 0.13, 0.13, 0.12, SHADE);
  for (let z = -22; z <= 30; z += 2.6)
    for (const h of [4.5, 6.2, 7.6]) {
      if (!(z > 1.5 && z < 18.5)) B.box('plain', 20.5, D + h, z, 0.14, 0.13, 0.13, SHADE);
      if (!(z > -5 && z < 11)) B.box('plain', -15.68, D + h, z, 0.14, 0.13, 0.13, SHADE);
    }

  frieze(B, D + 4.6, 31.87);
  // east of the band the wall is folded: the first fold is in the photo, how far they go on is a guess
  for (let i = 0; i < 9; i++) {
    const x = -1.15 - i,
      e = x - 0.85,
      f = x - 1,
      y0 = EAVE,
      y1 = TOP - 0.08;
    B.quad('plain', [x, y0, 31.82], [e, y0, 32.17], [e, y1, 32.17], [x, y1, 31.82], [0.4, 0, 1], WHITE);
    B.quad('plain', [e, y0, 32.17], [f, y0, 31.82], [f, y1, 31.82], [e, y1, 32.17], [-1, 0, 0.4], SHADE);
    for (const [y, up] of [
      [y0, -1],
      [y1, 1],
    ])
      B.quad('plain', [x, y, 31.8], [e, y, 32.17], [f, y, 31.8], [f, y, 31.8], [0, up, 0], SHADE);
  }
  for (const [r, d, c] of [
    [0.75, 32.24, RELIEF],
    [0.42, 32.3, STONE],
  ])
    B.quad(
      'plain',
      [-6, D + 6.75 - r, d],
      [-6 + r * 0.7, D + 6.75, d],
      [-6, D + 6.75 + r, d],
      [-6 - r * 0.7, D + 6.75, d],
      [0, 0, 1],
      c,
    );

  // ---- the ground floor, set back and deep blue ----
  B.quad(
    'plain',
    [-15.7, EAVE, 31.8],
    [BAY0, EAVE, 31.8],
    [BAY0, EAVE, RECESS],
    [-15.7, EAVE, RECESS],
    [0, -1, 0],
    SHADE,
  );
  B.quad(
    'plain',
    [-15.7, D - 0.5, RECESS],
    [BAY0, D - 0.5, RECESS],
    [BAY0, EAVE, RECESS],
    [-15.7, EAVE, RECESS],
    [0, 0, 1],
    DEEP,
  );
  for (let x = -14; x <= 8; x += 4.4) B.box('lamp', x, EAVE - 0.06, 31.1, 0.34, 0.05, 0.34, '#fff');
  [4.3, 4.85, 5.9, 6.9, 7.8, 8.7, 9.55].forEach((x, i) => sign(B, x, D + 2.2, RECESS + 0.02, 0.23, i > 1 && i % 2 > 0));
  [4.3, 4.85, 7.8, 9.55].forEach((x, i) => sign(B, x, D + 1.65, RECESS + 0.02, 0.23, i > 2));
  // beside the planter a window and a door, as in the photo; then the main doors and a shopfront, estimated
  glazing(B, -5.9, -2.3, D, D + 2.55, RECESS + 0.05, 0.9, [-3.25]);
  glazing(B, -11.2, -6.7, D, D + 2.65, RECESS + 0.05, 1.12, [-10, -7.9]);
  glazing(B, -15.4, -11.9, D, D + 2.3, RECESS + 0.05, 1.1, [-12.9]);
  B.box('plain', -13.65, D + 2.35, RECESS + 0.1, 3.6, 0.42, 0.14, '#7a2e28');
  B.box('plain', -0.9, D + 1.75, RECESS + 0.06, 0.65, 0.48, 0.05, '#cfc8ba'); // the plaque
  B.box('plain', 8.8, D + 1.13, RECESS + 0.3, 1, 0.68, 0.34, '#e4e3dd'); // air conditioner on the planter's edge
  for (let k = 0; k < 5; k++) B.box('plain', 8.65, D + 1.24 + k * 0.1, RECESS + 0.48, 0.55, 0.035, 0.02, '#66696b');
  B.box('plain', 9.55, D + 1.4, RECESS + 0.04, 0.07, 0.9, 0.04, '#cfd2d4');
  // the long planter of rough river stone under both words, its ragged thujas, and the bench
  B.box('plain', 3.95, D - 0.6, 31.1, 11.9, 1.55, 1.2, '#6f6c66');
  for (let i = 0; i < 152; i++) {
    const c = i % 38,
      r = (i / 38) | 0;
    B.box(
      'plain',
      -1.78 + c * 0.31 + (r % 2) * 0.12 + Math.sin(i * 5.3) * 0.05,
      D + 0.02 + r * 0.22,
      31.71,
      0.22 + 0.07 * Math.sin(i * 2.9),
      0.18,
      0.08,
      ['#97948c', STONE, '#a9a59b', '#7d7a73'][(i * 7 + r) % 4],
    );
  }
  B.box('plain', 3.95, D + 0.93, 31.12, 12, 0.12, 1.3, '#a5a299');
  [
    [0.6, 1.1, 0.4],
    [1.1, 0.75, 0.42],
    [1.65, 1.5, 0.38],
    [2.25, 1.05, 0.5],
    [2.8, 1.2, 0.45],
    [3.35, 1.7, 0.5],
    [3.95, 1.3, 0.48],
    [4.5, 0.8, 0.4],
    [5.4, 0.8, 0.32],
    [6.4, 0.85, 0.32],
    [7.1, 0.55, 0.26],
  ].forEach(([x, h, r], i) => thuja(B, x, 31.1 + Math.sin(i * 4.1) * 0.15, D + 1, h, r, i));
  for (const x of [-0.25, 2.05]) B.box('plain', x, D - 0.1, 32.35, 0.3, 0.55, 0.45, '#d7d5ce');
  B.box('plain', 0.9, D + 0.43, 32.35, 2.6, 0.12, 0.5, '#6a4a32');

  // ---- the west end of the front ----
  B.quad(
    'plain',
    [BAY0, D - 0.5, RECESS],
    [BAY0, D - 0.5, 31.9],
    [BAY0, EAVE, 31.9],
    [BAY0, EAVE, RECESS],
    [-1, 0, 0],
    SHADE,
  );
  if (snack) {
    // the glazed bay: white sill, tall narrow panes in brown frames, a door, a white cornice folded in zigzag
    B.quad(
      'plain',
      [BAY0, D - 0.5, 31.88],
      [BAY1, D - 0.5, 31.88],
      [BAY1, D + 2.95, 31.88],
      [BAY0, D + 2.95, 31.88],
      [0, 0, 1],
      WHITE,
    );
    B.box('plain', (11.6 + BAY1) / 2, D - 0.5, 32, BAY1 - 11.6, 1.25, 0.2, WHITE);
    glazing(B, 11.6, BAY1 - 0.25, D + 0.75, D + 2.95, 31.93, 0.75);
    glazing(B, BAY0 + 0.4, 11.5, D, D + 2.95, 31.93, 1.1, [10.95]);
    // it starts over the end of the blue wall with one long straight face, then the folds
    const edge = [[8.8, 33]],
      y0 = D + 3.15,
      y1 = D + 4.2;
    for (let x = 11.6; x < 26.5; x += 1.2) edge.push([x, 33], [x + 0.6, 32.55]);
    edge.forEach(([p, zp], i) => {
      if (i + 1 < edge.length) {
        const [q, zq] = edge[i + 1];
        B.quad('plain', [p, y0, zp], [q, y0, zq], [q, y1, zq], [p, y1, zp], [0, 0, 1], zp > zq ? SHADE : WHITE);
        B.quad('plain', [p, y1, zp], [q, y1, zq], [q, y1, 31.8], [p, y1, 31.8], [0, 1, 0], WHITE);
        B.quad('plain', [p, y0, zp], [q, y0, zq], [q, y0, 31.8], [p, y0, 31.8], [0, -1, 0], SHADE);
      }
      if (i % 4 === 1) B.box('lamp', p, D + 3.1, 32.35, 0.25, 0.05, 0.25, '#fff');
    });
    for (const [x, z, dir] of [
      [...edge[0], -1],
      [...edge[edge.length - 1], 1],
    ])
      B.quad('plain', [x, y0, 31.8], [x, y0, z], [x, y1, z], [x, y1, 31.8], [dir, 0, 0], SHADE);
  } else {
    B.quad(
      'plain',
      [BAY0, D - 0.5, 31.82],
      [BAY1, D - 0.5, 31.82],
      [BAY1, EAVE, 31.82],
      [BAY0, EAVE, 31.82],
      [0, 0, 1],
      WHITE,
    );
    glazing(B, 12, 18, D, D + 2.5, 31.86, 1.2, [13.2, 16.8]);
  }
  // the low eastern box: a cafe front without a name
  glazing(B, -22.9, -16.4, D, D + 2.7, 31.86, 1.3, [-17.6]);
  B.box('plain', -19.65, D + 2.85, 32.2, 7, 0.22, 0.85, '#8a3a30');

  // the glazed vestibule that stood at the main entrance from 2000 to 2017
  if (year >= 2000 && year < 2018) {
    glazing(B, -11.4, -6.5, D, D + 2.75, 34.4, 1.22, [-10, -7.9]);
    for (const x of [-11.4, -6.5]) B.box('plain', x, D, 32.4, 0.14, 2.75, 4, WOOD);
    B.box('plain', -8.95, D + 2.75, 32.5, 5.3, 0.3, 4.1, WHITE);
  }

  // ---- the carved panels on the long walls ----
  const W0 = D + 3.1,
    W1 = D + 8.35,
    E0 = D + 4.5;
  // west, seen from Dostyk: north is on the viewer's left
  for (const [z0, z1, row] of [
    [17.5, 9.75, 0],
    [9.75, 2, 256],
  ])
    art(
      B,
      [20.6, W0, z0],
      [20.6, W0, z1],
      [20.6, W1, z1],
      [20.6, W1, z0],
      [1, 0, 0],
      0,
      row + 0.5,
      512,
      row + 255.5,
      'armanWest',
    );
  // east, above its annex
  art(B, [-15.82, E0, -3], [-15.82, E0, 9], [-15.82, W1, 9], [-15.82, W1, -3], [-1, 0, 0], 0, 0, 512, 200);
  for (const [x, y0, z0, z1] of [
    [20.56, W0, 2, 17.5],
    [-15.78, E0, -3, 9],
  ]) {
    for (const z of [z0 - 0.08, z1 + 0.08]) B.box('plain', x, y0, z, 0.28, W1 - y0, 0.18, RELIEF);
    B.box('plain', x, W1, (z0 + z1) / 2, 0.3, 0.12, z1 - z0 + 0.34, RELIEF);
  }

  // ---- west side: air conditioners, the stair up to a door in the annex, its rail and canopy ----
  if (year >= 2000) for (const z of [4.3, 5.8]) unit(B, 21.3, LOW, z, true);
  // at the north end of the panel, where the ground is low enough for real steps and the door stays under the parapet
  const foot = ground(28, 23.5),
    land = D + 1,
    n = 4,
    RAIL = '#b9bdc0';
  for (let i = 0; i < n; i++) {
    const z = 23.5 - ((i + 0.5) * 4) / n,
      y = foot + ((land - foot) * (i + 1)) / n;
    B.box('conc', 28, Y0, z, 2.3, y - Y0, 4 / n, i % 2 ? '#c6c3bb' : '#aeaba3');
  }
  B.box('conc', 28, Y0, 18, 2.3, land - Y0, 3, '#c6c3bb');
  const rail = (za, ya, zb, yb) =>
    B.quad(
      'plain',
      [29.15, ya + 0.95, za],
      [29.15, yb + 0.95, zb],
      [29.15, yb + 1.02, zb],
      [29.15, ya + 1.02, za],
      [1, 0, 0],
      RAIL,
    );
  rail(23.5, foot, 19.5, land);
  rail(19.5, land, 16.55, land);
  for (let k = 0; k <= 3; k++) {
    const t = k / 3;
    B.box('plain', 29.15, foot + (land - foot) * t, 23.5 - 4 * t, 0.06, 0.98, 0.06, RAIL);
  }
  for (const x of [27.6, 29.15]) B.box('plain', x, land, 16.55, 0.06, 0.98, 0.06, RAIL);
  B.box('plain', 28.05, land + 0.95, 16.55, 2.26, 0.07, 0.06, RAIL);
  // the door: a grey frame, two brown leaves with glass, handles
  B.box('plain', 26.9, land, 18, 0.05, 1.72, 1.34, WOOD);
  for (const z of [17.27, 18.73]) B.box('plain', 26.92, land, z, 0.14, 1.8, 0.14, '#85898c');
  B.box('plain', 26.92, land + 1.72, 18, 0.14, 0.12, 1.6, '#85898c');
  for (const z of [17.67, 18.33]) {
    art(
      B,
      [26.94, land + 0.75, z + 0.22],
      [26.94, land + 0.75, z - 0.22],
      [26.94, land + 1.55, z - 0.22],
      [26.94, land + 1.55, z + 0.22],
      [1, 0, 0],
      2,
      402,
      126,
      510,
    );
  }
  for (const z of [17.88, 18.12]) B.box('plain', 26.97, land + 0.72, z, 0.05, 0.3, 0.05, '#d9dcdd');
  // the grey slatted canopy: posts, two beams, rafters and slats, all below the parapet
  const C1 = D + 2.96,
    C2 = D + 2.82,
    slope = (x) => C1 + ((C2 - C1) * (x - 26.85)) / 1.75;
  for (const z of [16.7, 19.3]) {
    B.box('plain', 28.5, land, z, 0.1, C2 - land - 0.06, 0.1, '#6f7376');
    B.quad(
      'plain',
      [26.85, C1 - 0.14, z],
      [28.6, C2 - 0.14, z],
      [28.6, C2 - 0.02, z],
      [26.85, C1 - 0.02, z],
      [0, 0, z > 18 ? 1 : -1],
      '#6f7376',
    );
  }
  B.box('plain', 28.5, C2 - 0.16, 18, 0.12, 0.13, 2.72, '#6f7376');
  for (let x = 26.9; x < 28.4; x += 0.3)
    for (const [dy, up, c] of [
      [0, 1, '#9da1a3'],
      [-0.03, -1, '#777b7e'],
    ])
      B.quad(
        'plain',
        [x, slope(x) + dy, 16.65],
        [x + 0.22, slope(x + 0.22) + dy, 16.65],
        [x + 0.22, slope(x + 0.22) + dy, 19.35],
        [x, slope(x) + dy, 19.35],
        [0, up, 0],
        c,
      );
  // framed windows and doors along the annex
  const pane = (x, y, z, w, h) => {
    art(
      B,
      [x, y, z + w / 2],
      [x, y, z - w / 2],
      [x, y + h, z - w / 2],
      [x, y + h, z + w / 2],
      [1, 0, 0],
      2,
      402,
      126,
      510,
    );
    for (const q of [-w / 2, 0, w / 2]) B.box('plain', x + 0.02, y, z + q, 0.08, h, 0.09, WOOD);
    for (const q of [0, h]) B.box('plain', x + 0.02, y + q - 0.05, z, 0.08, 0.1, w + 0.09, WOOD);
  };
  pane(26.86, D + 0.7, 27.5, 2.2, 1.6);
  pane(26.86, D + 1.35, 10.5, 2.2, 0.95);
  // estimated: two low windows on one level, clear of the parapet (from D + 3.8) and of the joint; further south the
  // ground has climbed too far for any
  for (const z of [-6, -11]) pane(32.77, D + 2.6, z, 2.4, 0.9);
  // the back: only doors, the south side is not known
  for (const x of [-22, -4, 8]) B.box('plain', x, ground(x, -30), -29.52, 1.8, 2.3, 0.1, '#4a4d50');

  // ---- roof ----
  const PY = TOP + 0.02,
    c = [
      [9.2, 23.1],
      [9.35, 8.1],
      [-5.6, 8],
      [-5.75, 23],
    ];
  if (pyramid) {
    const apex = [1.8, D + 12, 15.55];
    c.forEach(([x, z], i) => {
      const [a, b] = c[(i + 1) % 4],
        nx = (x + a) / 2 - apex[0],
        nz = (z + b) / 2 - apex[2];
      B.quad('plain', [x, PY, z], [a, PY, b], apex, apex, [nx, 6, nz], PANE);
      // ribs from the eaves to the apex
      for (const t of [0, 0.33, 0.67]) {
        const p = x + (a - x) * t,
          q = z + (b - z) * t;
        B.quad(
          'plain',
          [p - 0.07, PY + 0.04, q],
          [p + 0.07, PY + 0.04, q],
          [apex[0] + 0.02, apex[1] + 0.04, apex[2]],
          [apex[0] - 0.02, apex[1] + 0.04, apex[2]],
          [nx, 6, nz],
          '#76859a',
        );
      }
    });
    coping(B, c, TOP, 0.3, 0.15, '#b7bbbd');
  } else {
    // the open courtyard: paving, water and green seen from above
    B.flat('plain', -5.6, 8.1, 9.3, 23, PY, '#8d8a82');
    B.flat('plain', -3, 11, 4, 17, PY + 0.02, '#3a6a86');
    B.flat('plain', 5, 18, 8.6, 22, PY + 0.02, '#48653a');
    coping(B, c, TOP, 0.5, 0.2, WHITE);
  }
  for (const [x, z, w, d] of [
    [13, -6, 4, 3],
    [-8, -14, 3, 5],
    [6, -18, 5, 2.5],
    [-10, 27, 2.5, 2],
  ])
    B.box('plain', x, TOP, z, w, 1, d, '#9a9c9c');

  // the wrought-iron openwork crown, taken down in 2000 (drawn from descriptions, not measured)
  if (crown) {
    const run = (ax, az, bx, bz) => {
      const l = Math.hypot(bx - ax, bz - az),
        k = Math.round(l / 1.5),
        ux = (bx - ax) / l,
        uz = (bz - az) / l,
        out = [-uz, 0, ux];
      const bar = (s0, y0, s1, y1, w = 0.13) => {
        const at = (s, y) => [ax + ux * s, TOP + y, az + uz * s];
        // seen from the street and, across the roof, from behind
        for (const n of [out, [-out[0], 0, -out[2]]])
          B.quad('plain', at(s0 - w / 2, y0), at(s0 + w / 2, y0), at(s1 + w / 2, y1), at(s1 - w / 2, y1), n, IRON);
      };
      for (let i = 0; i < k; i++) {
        const s = ((i + 0.5) * l) / k,
          d = l / k / 2;
        bar(s, 0.15, s, 1.75);
        bar(s - d, 0.2, s, 1.2);
        bar(s + d, 0.2, s, 1.2);
        bar(s - d, 0.2, s - d, 1.15);
        bar(s - d, 1.15, s, 0.6, 0.1);
        bar(s + d, 1.15, s, 0.6, 0.1);
      }
      for (const y of [0.3, 1.05])
        B.box(
          'plain',
          (ax + bx) / 2,
          TOP + y,
          (az + bz) / 2,
          Math.abs(bx - ax) + 0.08,
          0.08,
          Math.abs(bz - az) + 0.08,
          IRON,
        );
    };
    MAIN.forEach(([x, z], i) => run(x, z, ...MAIN[(i + 1) % 4]));
  }
  // 2009 to 2018: a white sign frame with blue edges round the roof, the name written along it
  if (frame) {
    coping(B, MAIN, TOP + 0.2, 1.15, 0.12, '#d5d9dc');
    coping(B, MAIN, TOP + 0.16, 0.12, 0.18, '#3f6db0');
    coping(B, MAIN, TOP + 1.33, 0.12, 0.18, '#3f6db0');
    const name = (ax, az, bx, bz, nx, nz) => {
      const l = Math.hypot(bx - ax, bz - az),
        ux = (bx - ax) / l,
        uz = (bz - az) / l;
      for (let s = 3; s < l - 3; s += 7) {
        const bar = (a, p, b, q) => {
          const at = (k, y) => [ax + ux * (s + k) + nx * 0.14, TOP + y, az + uz * (s + k) + nz * 0.14];
          B.quad('plain', at(a, p), at(a + 0.08, p), at(b + 0.08, q), at(b, q), [nx, 0, nz], '#8c3440');
        };
        bar(0, 0.35, 0.45, 1.15);
        bar(0.45, 1.15, 0.55, 0.5);
        for (let k = 0; k < 4; k++) {
          bar(0.65 + k * 0.32, 0.55, 0.75 + k * 0.32, 0.9);
          bar(0.75 + k * 0.32, 0.9, 0.85 + k * 0.32, 0.55);
        }
        bar(0.1, 0.4, 2.1, 0.7);
      }
    };
    name(-15.7, 31.92, 20.45, 31.92, 0, 1);
    name(20.6, 31.8, 20.6, -24, 1, 0);
    name(-15.8, -24, -15.8, 31.8, -1, 0);
  }

  if (year >= 2024) {
    const turn = YAW - CAR.turn,
      [X, Z] = out(CAR.x, CAR.z),
      c = Math.cos(CAR.turn),
      s = Math.sin(CAR.turn),
      // the ground a metres along the car and b across it
      under = (a, b) => ground(CAR.x + a * c - b * s, CAR.z + a * s + b * c),
      along = (under(1.28, 0) - under(-1.1, 0)) / 2.38,
      across = (under(0, 0.71) - under(0, -0.71)) / 1.42,
      g = ground(CAR.x, CAR.z) + 0.14;
    B.at(X, Z, turn);
    tilted(B, along, across, () => {
      appleCar(B, g - 0.01);
      contact(B, g + 0.012);
    });
  }
}

/* from far off: the white block, its low skirt, the blue band and the two grey panels */
function far(B, { year, ground }) {
  const { D, TOP, LOW, WESTTOP, SOUTHTOP } = levels(ground),
    Y0 = D - 4;
  prism(B, MAIN, Y0, TOP, WHITE, ROOF);
  prism(B, WESTN, Y0, LOW, WHITE, ROOF2);
  prism(B, WESTS, Y0, WESTTOP, WHITE, ROOF2);
  prism(B, SOUTH, Y0, SOUTHTOP, WHITE, ROOF2);
  prism(B, EAST, Y0, D + 4.4, WHITE, ROOF2);
  prism(B, NE, Y0, D + 4.4, WHITE, ROOF2);
  B.box('plain', 9.55, D + 4.6, 31.85, 21.3, 0.46, 0.08, BLUE);
  B.box('plain', 2, D, 31.85, 34, 2.8, 0.08, DEEP);
  B.box('plain', 20.55, D + 3.1, 9.75, 0.12, 5.25, 15.5, '#e4e2dd');
  B.box('plain', -15.75, D + 4.5, 3, 0.12, 3.85, 12, '#e4e2dd');
  if (year >= 2000) {
    const apex = [1.8, D + 12, 15.55];
    for (const [x, z, a, b] of [
      [9.2, 23.1, 9.35, 8.1],
      [9.35, 8.1, -5.6, 8],
      [-5.6, 8, -5.75, 23],
      [-5.75, 23, 9.2, 23.1],
    ])
      B.quad('plain', [x, TOP, z], [a, TOP, b], apex, apex, [(x + a) / 2 - 1.8, 6, (z + b) / 2 - 15.55], PANE);
  }
}

// walls just inside the faces, as [x0, z0, x1, z1]
const WALLS = [
  [-15.7, RECESS - 0.25, BAY0, RECESS - 0.25],
  [BAY0 + 0.2, RECESS, BAY0 + 0.2, 31.6],
  [BAY0, 31.65, 26.5, 31.65],
  [26.5, 7.6, 26.5, 31.6],
  [26.5, 7.4, 32.4, 7.4],
  [32.4, -23.6, 32.4, 7.4],
  [14.7, -23.9, 32.4, -23.6],
  [14.55, -29.2, 14.55, -24],
  [-32, -29.2, 14.5, -29.25],
  [-31.8, -29.2, -31.8, 13],
  [-31.8, 13, -15.9, 13],
  [-15.9, 13, -15.9, 30],
  [-23.35, 18.9, -15.9, 19.1],
  [-23.35, 19, -23.35, 31.55],
  [-23.35, 31.55, -15.9, 31.55],
  [-15.9, RECESS, -15.9, 31.6],
  [-1.6, 31.3, 9.6, 31.3], // the planter
  [29.5, 16.5, 29.5, 23.3], // the stair's rail
  [27, 16.2, 29.5, 16.2], // the landing's open end
  // the car, a line down each side; it is not there in earlier years
  ...(YEAR >= 2024 ? [-1, 1] : []).map((k) => [
    CAR.x - 1.35 - k * 0.2,
    CAR.z - 0.92 + k * 0.29,
    CAR.x + 1.35 - k * 0.2,
    CAR.z + 0.92 + k * 0.29,
  ]),
];

export default {
  id: 'arman-cinema',
  x: 1180.4,
  z: 1520.7,
  yaw: YAW,
  from: 1968,
  skins: {
    w51155743: null,
    w1458466061: null,
    w1458466062: null,
    w1458466063: null,
    w1458466064: null,
    w1458466065: null,
    w1458466066: null,
  },
  facades: { armanArt: sheet, armanWest: westSheet },
  // the stair on the west side and its landing; heights from the ground at the model's middle (see build)
  floors: [
    { x0: 26.85, x1: 29.2, z0: 16.5, z1: 19.5, h0: -0.52, h1: -0.52 },
    { x0: 26.85, x1: 29.2, z0: 19.5, z1: 23.5, h0: -0.52, h1: -1.29 },
  ],
  walls: WALLS,
  build,
  far,
};
