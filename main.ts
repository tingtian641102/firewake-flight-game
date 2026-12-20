import {cpSync, mkdirSync, writeFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildDossier} from './vendor/makefun-game.ts';

const root=fileURLToPath(new URL('./',import.meta.url));
const output=process.env.MAKEFUN_OUTPUT_DIR||'/output';
mkdirSync(output,{recursive:true});
for(const part of ['game','screenshots']){
  cpSync(join(root,part),join(output,part),{recursive:true});
}
const pictures=readdirSync(join(output,'screenshots'));
if(pictures.length<3||pictures.length>4)throw Error('Expected 3 or 4 gameplay images');
const dossier=buildDossier(output,{
  game_max_bytes:48*1024*1024,game_max_files:993,game_path_max_bytes:1000,
  screenshots:{max:4,max_bytes:256*1024},text_max_bytes:163840
});
if(dossier.length>1572864)throw Error('Dossier too large');
writeFileSync(join(output,'dossier.json'),dossier);
