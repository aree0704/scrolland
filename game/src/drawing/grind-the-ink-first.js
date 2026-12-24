// Gets every paint and every shape ready while the title page still stands, so that no picture halts in the middle of a ride.

/** Puts all shaders together (side by side, where the browser can), then draws every thing on the land once, into one point. */
export async function grindTheInkFirst({ renderer, scene, camera, picture }) {
  const hidden = [];
  scene.traverse((thing) => {
    if (thing.visible) return;
    hidden.push(thing);
    thing.visible = true;
  });
  const { main } = picture;
  try {
    renderer.setRenderTarget(main);
    const canWait = renderer.getContext().getExtension('KHR_parallel_shader_compile');
    const isReady = canWait ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera);
    renderer.setRenderTarget(null);
    await isReady;
    main.scissorTest = true;
    main.scissor.set(0, 0, 1, 1);
    renderer.setRenderTarget(main);
    renderer.render(scene, camera);
  } finally {
    main.scissorTest = false;
    main.scissor.set(0, 0, main.width, main.height);
    renderer.setRenderTarget(null);
    for (const thing of hidden) thing.visible = false;
  }
}
