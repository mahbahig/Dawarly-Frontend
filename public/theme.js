/* Runs before the first paint (loaded synchronously in <head>): applies the saved
   theme (light, dark, or the system's) and the sidebar width, so pages never flash.
   Preferences live in plain, non-sensitive cookies (see src/lib/theme.ts). */
(function () {
  try {
    var root = document.documentElement;
    var theme = /(?:^|; )dawarly_theme=(light|dark|system)/.exec(document.cookie);
    var choice = theme ? theme[1] : "system";
    var dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.setAttribute("data-theme", dark ? "dark" : "light");
    if (/(?:^|; )dawarly_sidebar=collapsed/.test(document.cookie)) root.setAttribute("data-sidebar", "collapsed");
  } catch {
    // No cookies or matchMedia: the light theme and expanded sidebar stay.
  }
})();
