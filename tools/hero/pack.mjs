// compress a GLB: quantised + meshopt (usage: node pack.mjs in.glb [more.glb] out.glb)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, reorder, quantize, meshopt, mergeDocuments } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [ins, out] = [process.argv.slice(2, -1), process.argv.at(-1)]; const d = await io.read(ins[0]);
for (const f of ins.slice(1)) { mergeDocuments(d, await io.read(f)); }
if (ins.length > 1) { const [b, ...r] = d.getRoot().listBuffers(); d.getRoot().listAccessors().forEach(a => a.setBuffer(b)); r.forEach(x => x.dispose()); const [s, ...q] = d.getRoot().listScenes(); q.forEach(x => { x.listChildren().forEach(c => s.addChild(c)); x.dispose(); }); } await d.transform(dedup({ keepUniqueNames: true }), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizationVolume: 'scene' })); await io.write(out, d);
