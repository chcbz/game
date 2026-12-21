(() => {
  function init() {
    for (const button of document.querySelectorAll(
      ".hugh-game > button[data-hugh-src]",
    )) {
      const { hughSrc, hughWidth, hughTitle } = button.dataset;
      if (
        !/^https:\/\/game\.chcbz\.net\/(?:cps|ten|reaction)-widget\.html#(?:en|zh)(?:\/(?:1|10|30|60))?$/.test(
          hughSrc,
        )
      )
        continue;
      button.hidden = false;
      button.addEventListener(
        "click",
        () => {
          const frame = document.createElement("iframe");
          frame.title = hughTitle;
          frame.width = "100%";
          frame.height = "300";
          frame.style.cssText =
            "display:block;border:0;max-width:" +
            (hughWidth === "320" ? "320" : "520") +
            "px";
          frame.referrerPolicy = "no-referrer";
          frame.setAttribute(
            "sandbox",
            "allow-scripts allow-popups allow-popups-to-escape-sandbox",
          );
          frame.src = hughSrc;
          const note = button.nextElementSibling;
          if (note?.tagName === "SMALL") note.remove();
          button.replaceWith(frame);
          frame.focus();
        },
        { once: true },
      );
    }
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
