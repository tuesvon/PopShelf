import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
if(!existsSync('android')){
 const cli=JSON.parse(readFileSync('node_modules/@capacitor/cli/package.json','utf8'));
 const bin=typeof cli.bin==='string'?cli.bin:cli.bin.cap;
 execFileSync(process.execPath,['node_modules/@capacitor/cli/'+bin,'add','android'],{stdio:'inherit'});
}
const path='android/variables.gradle';
let config=readFileSync(path,'utf8');
if(!/minSdkVersion\s*=\s*\d+/.test(config))throw Error('Проверь minSdkVersion в '+path+' (не ниже 26)');
config=config.replace(/minSdkVersion\s*=\s*(\d+)/,(_,api)=>'minSdkVersion = '+Math.max(26,+api));
writeFileSync(path,config);
