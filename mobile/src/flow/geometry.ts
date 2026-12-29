/** The stage is a fixed 1080 × 1080 artboard; every number in the scene is in its px. */
export const STAGE = 1080;

/** The five tabs' centres (x) and the bar's centre line (y). The bar itself is drawn in the shader (shape()). */
export const XS = [240, 390, 540, 690, 840];
export const BY = 600;

/**
 * How much of the stage's width must stay visible: the bar is 808 px wide (x 136 – 944), plus 36 px each side.
 */
export const KEEP_W = 880;

/**
 * The stage's scale for a window (grows and shrinks): the window's height over 1080 on landscape and square windows
 * (the shorter side, as in the original), and on portrait ones the width over 880 where that's smaller, so the bar
 * fills a phone's width instead of a third of it.
 */
export const fitScale = (w: number, h: number) => Math.min(w / KEEP_W, h / STAGE);
