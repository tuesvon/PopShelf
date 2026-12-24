import {mkdirSync, copyFileSync, existsSync, readFileSync, readdirSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const env={...process.env};
const errors=[];
const checkOnly=process.argv.includes('--check');
const pathIn=(base,...parts)=>base?join(base,...parts):'';
const has=(dir,...parts)=>Boolean(dir && existsSync(join(dir,...parts)));
const run=(exe,args)=>spawnSync(exe,args,{env,stdio:'inherit',windowsHide:true}).status===0;

console.log('Popshelf 0.9.7 | Android debug build');
console.log('Node.js',process.version);
if(Number(process.versions.node.split('.')[0])<24)errors.push('Use Node.js 24+ for SQLite tests.');
if(!run('where.exe',['npm.cmd']))errors.push('Install Node.js LTS with npm, then reopen PowerShell.');

const found=[env.ANDROID_HOME,env.ANDROID_SDK_ROOT,pathIn(env.LOCALAPPDATA,'Android','Sdk'),
 pathIn(env.USERPROFILE,'AppData','Local','Android','Sdk')].filter(p=>has(p,'platforms'));
const sdk=found.find(p=>has(p,'platforms','android-36.1','android.jar')) || found[0];
if(!sdk)errors.push('Android SDK missing. Open Android Studio > SDK Manager. For a custom path set ANDROID_HOME.');
else {
 console.log('SDK:',sdk);
 env.ANDROID_HOME=env.ANDROID_SDK_ROOT=sdk;
 const platform=has(sdk,'platforms','android-36.1','android.jar');
 const tools=has(sdk,'build-tools','36.0.0','aapt2.exe');
 const adb=has(sdk,'platform-tools','adb.exe');
 console.log('SDK Platforms:',readdirSync(join(sdk,'platforms')).join(', '));
 console.log('Build-Tools 36.0.0:',tools?'OK':'missing');
 console.log('Platform-Tools:',adb?'OK':'missing (needed for USB installation)');
 if(!platform)errors.push('SDK Manager > SDK Platforms > Android 16.0 (API 36.1) > Apply.');
 if(!tools)errors.push('SDK Manager > SDK Tools > Show Package Details > Android SDK Build-Tools > 36.0.0 > Apply.');
}
const jdks=pathIn(env.USERPROFILE,'.jdks');
const localJdks=jdks&&existsSync(jdks)?readdirSync(jdks).map(name=>join(jdks,name)):[];
const roots=[env.POPSHELF_JDK,env.JAVA_HOME,...localJdks,
 pathIn(env.ProgramFiles,'Android','Android Studio','jbr'),
 pathIn(env.LOCALAPPDATA,'Programs','Android Studio','jbr'),'D:/Android Studio/jbr'];
function supportedJdk(p){
 if(!has(p,'bin','javac.exe')||!has(p,'release'))return false;
 const version=readFileSync(join(p,'release'),'utf8').match(/^JAVA_VERSION="(\d+)/m);
 return Number(version?.[1])>=21 && Number(version?.[1])<=24;
}
const jdk=roots.find(supportedJdk);
if(!jdk)errors.push('Gradle 8.14.3 needs a compatible JDK. Set POPSHELF_JDK to a JDK 21 directory.');
else {
 console.log('Build JDK:',jdk);
 env.JAVA_HOME=jdk;
 const key=Object.keys(env).find(k=>k.toLowerCase()==='path')||'Path';
 env[key]=join(jdk,'bin')+';'+(env[key]||'');
}
const localRepo=existsSync('.local/gradle/javapoet.init.gradle');
console.log('JavaPoet:',localRepo?'local repository':'Gradle repositories');
if(errors.length){
 for(const message of errors)console.error(' - '+message);
 process.exit(1);
}
if(checkOnly){console.log('Prerequisites found. Signature and network not checked.');process.exit(0);}
const shell=command=>run('cmd.exe',['/d','/c',command]);
const pinned=JSON.parse(readFileSync('package-lock.json','utf8')).packages;
const complete=Object.keys({...pinned[''].dependencies,...pinned[''].devDependencies}).every(id=>{
 try {return JSON.parse(readFileSync('node_modules/'+id+'/package.json','utf8')).version===pinned['node_modules/'+id].version}
 catch {return false}
})&&existsSync('node_modules/.bin/cap.cmd')&&existsSync('node_modules/@esbuild/win32-'+process.arch+'/esbuild.exe');
if(!complete&&!shell('npm.cmd ci --no-fund --no-audit'))process.exit(1);
for(const cmd of ['npm.cmd test','node.exe tests/preview_collection.mjs','npm.cmd run sync:android','node.exe tests/verify050.mjs',
 'cd android && gradlew.bat --no-daemon '+(localRepo?'--init-script ..\\.local\\gradle\\javapoet.init.gradle ':'')+':app:assembleDebug']){
 if(!shell(cmd))process.exit(1);
}
const apk=resolve('android/app/build/outputs/apk/debug/app-debug.apk');
if(!existsSync(apk))throw Error('Missing output: '+apk);
const pathKey=Object.keys(env).find(k=>k.toLowerCase()==='path');
env[pathKey]=join(sdk,'build-tools','36.0.0')+';'+env[pathKey];
const signing=spawnSync('cmd.exe',['/d','/c','apksigner.bat verify --verbose --print-certs android\\app\\build\\outputs\\apk\\debug\\app-debug.apk'],{env,encoding:'utf8'});
console.log(signing.stdout||'',signing.stderr||'');
if(signing.status!==0)throw Error('APK verification failed');
const check=spawnSync(join(sdk,'build-tools','36.0.0','aapt2.exe'),['dump','badging',apk],{env,encoding:'utf8'});
const pkg=check.stdout?.split('\n').find(l=>l.startsWith('package:'));
if(check.status!==0||!pkg?.includes("name='app.popshelf.publicedition'")||!pkg.includes("versionCode='28'")||!pkg.includes("versionName='0.9.7'"))throw Error('APK package or version mismatch: '+pkg);
if(!check.stdout.split(/\r?\n/).includes("application-label:'Popshelf'"))throw Error('Incorrect app name');
console.log(pkg);
if(!run(process.execPath,['tests/verify050.mjs',apk]))process.exit(1);
mkdirSync('.local/builds',{recursive:true});
const dest=resolve('.local/builds/Popshelf.apk');
copyFileSync(apk,dest);
console.log('Verified APK:',dest);
