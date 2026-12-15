import {NodeIO} from '@gltf-transform/core';import {KHRMeshQuantization,EXTMeshoptCompression} from '@gltf-transform/extensions';import fs from 'fs';
const {MeshoptDecoder,MeshoptEncoder}=await import('meshoptimizer');await MeshoptDecoder.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions([KHRMeshQuantization,EXTMeshoptCompression]).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [glb,meta]=process.argv.slice(2);const doc=await io.read(glb);doc.getRoot().listScenes()[0].setExtras(JSON.parse(fs.readFileSync(meta)));await io.write(glb,doc);console.log('ok',glb,fs.statSync(glb).size)
