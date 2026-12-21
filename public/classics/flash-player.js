(() => {
  const status = (value) => {
    document.documentElement.dataset.flashStatus = value;
    parent.postMessage({ type: "grames-flash-status", status: value }, location.origin);
  };

  async function start() {
    const player = window.RufflePlayer.newest().createPlayer();
    const stage = document.getElementById("flash-stage");
    const allowLinks = stage.dataset.allowLinks === "true";
    stage.appendChild(player);
    await player.ruffle().load({
      url: "game.swf",
      autoplay: "on",
      unmuteOverlay: "hidden",
      allowScriptAccess: false,
      allowNetworking: allowLinks ? "all" : "internal",
      openUrlMode: allowLinks ? "allow" : "deny",
      showSwfDownload: false,
    });
    status("ready");
    player.focus();
  }

  start().catch(() => status("error"));
})();
