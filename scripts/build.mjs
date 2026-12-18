import {build} from 'esbuild';
import {rename,stat} from 'node:fs/promises';
await build({entryPoints:['src/main.ts'],bundle:true,platform:'browser',format:'cjs',target:'es2022',external:['obsidian'],outfile:'main.js',minify:true,logLevel:'info'});
await rename('main.css','styles.css');
for(const name of ['main.js','styles.css','manifest.json'])if(!(await stat(name)).size)throw Error('Missing artifact: '+name);
