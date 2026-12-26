/* Where the moving parts are, as fractions of the picture (0,0 top left). Children before the part that carries them.
   ground: feet line. legs: how tall the folding leg zone is. chest: centre and size of the breathing area.
   parts: pts root to tip, r half-width, joints, amp strength, ph lag. flow: [x, y, radius, strength] for flame, mist, water. */
window.MYTHOS_RIGS = {
  frostfang_2: { ground: .92, legs: .27, face: 1, chest: [.62, .52, .2, .2], parts: [
    { n: 'jaw', pts: [[.77, .44], [.83, .485]], r: .035, joints: 1, up: -1 },
    { n: 'head', pts: [[.62, .47], [.73, .38], [.87, .40]], r: .16, joints: 2 },
    { n: 'tail', pts: [[.215, .67], [.16, .69], [.13, .62], [.15, .555]], r: .06, joints: 3, up: 1 }],
    flow: [[.2, .49, .06], [.9, .37, .06], [.87, .69, .05]] },
  frostfang_1: { ground: .95, legs: .25, face: 1, chest: [.58, .55, .16, .16], parts: [
    { n: 'head', pts: [[.6, .5], [.68, .38], [.8, .38]], r: .15, joints: 2 },
    { n: 'tail', pts: [[.32, .58], [.2, .62], [.12, .76]], r: .1, joints: 3 }] },
  frostfang_0: { ground: .95, legs: .15, face: 1, chest: [.5, .66, .16, .14], parts: [
    { n: 'head', pts: [[.55, .64], [.62, .52], [.74, .5]], r: .2, joints: 2 },
    { n: 'tail', pts: [[.35, .7], [.25, .68], [.24, .55], [.38, .5]], r: .1, joints: 3, up: 1 }] },
  cinderpup_2: { ground: .91, legs: .24, face: 1, chest: [.53, .5, .22, .16], parts: [
    { n: 'head', pts: [[.40, .45], [.36, .33], [.28, .37]], r: .11, joints: 2, amp: .8, ph: .6 },
    { n: 'head', pts: [[.66, .45], [.69, .33], [.77, .37]], r: .11, joints: 2, amp: .8, ph: 1.8 },
    { n: 'head', pts: [[.53, .44], [.53, .18]], r: .1, joints: 2, amp: .45, up: -1 },
    { n: 'tail', pts: [[.31, .65], [.19, .69], [.15, .6], [.19, .47]], r: .06, joints: 3, up: 1 },
    { n: 'tail', pts: [[.75, .65], [.87, .69], [.91, .6], [.87, .47]], r: .06, joints: 3, ph: .5 }],
    flow: [[.2, .52, .1], [.86, .52, .1], [.36, .25, .1], [.53, .2, .1], [.7, .25, .1], [.2, .8, .1, .6], [.85, .8, .1, .6]] },
  snowowl_2: { ground: .95, legs: .15, face: 1, float: 1, chest: [.53, .45, .13, .2], parts: [
    { n: 'wing', pts: [[.42, .4], [.27, .36], [.17, .28], [.17, .6]], r: .22, joints: 3 },
    { n: 'wing', pts: [[.64, .4], [.79, .36], [.88, .28], [.88, .6]], r: .22, joints: 3 },
    { n: 'head', pts: [[.53, .36], [.53, .14]], r: .13, joints: 1, amp: .7, up: -1 },
    { n: 'tail', pts: [[.46, .72], [.37, .9]], r: .08, joints: 2, amp: .5 }] },
  eel_1: { ground: .95, legs: .1, face: 1, float: 1, chest: [.3, .35, .15, .18], parts: [
    { n: 'jaw', pts: [[.63, .42], [.75, .55]], r: .05, joints: 1, up: -1, amp: .4 },
    { n: 'head', pts: [[.46, .27], [.62, .33], [.84, .4]], r: .17, joints: 2 },
    { n: 'spine', pts: [[.46, .27], [.3, .3], [.25, .45], [.42, .62], [.55, .74], [.46, .84], [.31, .88], [.32, .95]], r: .14, soft: 3.2, joints: 5, up: 1 }],
    flow: [[.68, .1, .16], [.2, .3, .12, .7], [.64, .78, .12], [.45, .1, .1]] },
  sparkmouse_1: { ground: .9, legs: .16, face: 1, chest: [.52, .62, .16, .12], parts: [
    { n: 'head', pts: [[.6, .64], [.68, .6], [.84, .66]], r: .17, joints: 2 },
    { n: 'tail', pts: [[.27, .58], [.1, .45], [.36, .32], [.1, .13]], r: .1, joints: 3, amp: .8, up: 1 }],
    flow: [[.2, .35, .2, .5]] }
};
