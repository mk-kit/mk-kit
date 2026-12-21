/**
 * Rough width of a label in px at the axis font-size (11px). Measuring for
 * real needs a laid-out DOM and a synchronous read per label per frame; a
 * per-character estimate is deterministic, testable, and only has to be good
 * enough to decide "do these collide".
 */
const LABEL_CHAR_PX = 6.2;
export const mkEstimateLabelPx = (label: string): number => label.length * LABEL_CHAR_PX;

