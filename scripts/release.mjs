import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
const pkgName='@kumo-hq/recipe-visualizer';
const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',stdio:['ignore','pipe','inherit']}).trim();
const load=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const safe=v=>typeof v==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v);
const compare=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2];};
const pkg=load('package.json'),manifest=load('manifest.json');
const requested=process.env.ENGINE_VERSION||'';
const current=pkg.dependencies[pkgName];
// An adapter change can require a just-published engine; never release against an older cached registry result.
const minimum=pkg.recipeVisualizerMinimumEngine??current;
if(!safe(minimum))throw Error('Invalid minimum engine version');
if(!safe(current)||!safe(pkg.version)||pkg.version!==manifest.version)throw Error('Invalid release manifest');
if(requested&&!safe(requested))throw Error('Invalid engine version');
let target=requested;
if(!target) target=JSON.parse(run('npm',['view',pkgName,'version','--json','--registry=https://registry.npmjs.org']));
if(!safe(target))throw Error('Registry did not return a stable version');
if(compare(target,current)<0)target=current; // never downgrade on delayed dispatch
if(compare(target,minimum)<0)target=minimum; // wait for the required engine to propagate
const changed=target!==current;
if(changed){
  // Registry publication can be eventually consistent.
  let found=false;for(let attempt=0;attempt<8;attempt++){
    try{found=JSON.parse(run('npm',['view',pkgName+'@'+target,'version','--json','--registry=https://registry.npmjs.org']))===target;if(found)break;}catch{}
    await new Promise(r=>setTimeout(r,15000));
  }
  if(!found)throw Error('Requested engine version not yet available');
  run('npm',['install','--package-lock-only','--save-exact',pkgName+'@'+target,'--registry=https://registry.npmjs.org']);
}
const tagExists=run('git',['tag','--list',pkg.version])===pkg.version;
const sourceChanged=tagExists&&run('git',['diff','--name-only',pkg.version,'HEAD','--','src','scripts/build.mjs','tests','package.json','package-lock.json','manifest.json','tsconfig.json']).length>0;
let version=pkg.version;
if(tagExists&&(changed||sourceChanged)){
  const [major,minor,patch]=version.split('.').map(Number);
  version=[major,minor,patch+1].join('.');
  if(run('git',['tag','--list',version]))throw Error('Release version already exists: '+version);
  run('npm',['version',version,'--no-git-tag-version','--ignore-scripts']);
  manifest.version=version;write('manifest.json',manifest);
  const versions=load('versions.json');versions[version]=manifest.minAppVersion;write('versions.json',versions);
}
appendFileSync(process.env.GITHUB_OUTPUT,'version='+version+'\nengine='+target+'\n');
