const path=require('node:path');
const viewer=process.env.DMU_VIEWER;
const deps=path.join(viewer,'node_modules');
const esbuild=require(path.join(deps,'esbuild'));
esbuild.build({entryPoints:['src/full-app.js'],outfile:'dist/app.js',bundle:true,minify:true,legalComments:'none',nodePaths:[deps],plugins:[{name:'dmu-reviewed-geometry',setup(build){
 build.onResolve({filter:/^dmu:/},args=>({path:path.join(viewer,args.path.slice(4))}));
}}]}).catch(e=>{console.error(e);process.exitCode=1;});
