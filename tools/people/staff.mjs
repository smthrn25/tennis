// thins out and packs the people beside the court: node staff.mjs in.glb out.glb <triangles each>      (needs @gltf-transform/core, functions, extensions and meshoptimizer)
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { weld, simplifyPrimitive, prune, meshopt } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [i, o, n] = process.argv.slice(2), d = await io.read(i); await d.transform(weld());
for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const t = p.getIndices().getCount() / 3; simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: Math.min(1, n / t), error: 0.02 }); console.log(m.getName(), t, '->', p.getIndices().getCount() / 3); }
await d.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizationVolume: 'mesh' })); await io.write(o, d);
