// Used by the grader and by the site, so this file cannot import anything from Node.

/** Ignore trailing spaces and trailing blank lines, which are never what a challenge is about. */
export const normalize = text => text.replace(/\r\n/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').trimEnd()

/** Each challenge owns one color, used for its blocks everywhere. */
export const PALETTE = ['#ffc52e', '#ff6b4a', '#34c98e', '#4aa8ff', '#ff86c3', '#a98bff', '#c4e03a', '#ff9d3c']
export const colorOf = index => PALETTE[index % PALETTE.length]
