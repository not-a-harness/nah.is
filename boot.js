// The site contains just this loader, its document and the movie.
const url = new URL("fork-join.wasm", location.href);
try {
  const response = await fetch(url);
  if (!response.ok) throw new Error("HTTP " + response.status + " " + response.statusText);
  const { module, instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  const [section] = WebAssembly.Module.customSections(module, "nah.views");
  if (!section) throw new Error("Missing nah.views section");
  const stream = new Blob([section]).stream().pipeThrough(new DecompressionStream("gzip"));
  const art = await new Response(stream).json();
  const code = URL.createObjectURL(new Blob([art.code], { type: "text/javascript" }));
  try {
    const { mountPlayer } = await import(code);
    mountPlayer(art, instance.exports, url);
  } finally {
    URL.revokeObjectURL(code);
  }
} catch (reason) {
  document.body.textContent = "Cannot play Fork / Join from " + url + " — " + (reason.message || reason);
}
