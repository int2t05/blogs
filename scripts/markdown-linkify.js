'use strict';

module.exports = function markdownLinkifyProfile(md) {
  // Link explicit URLs, but leave dotted filenames such as CLAUDE.md as plain text.
  md.linkify.set({ fuzzyLink: false });
};
