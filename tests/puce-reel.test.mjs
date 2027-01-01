// Run from the repository root with node --test tests/puce-reel.test.mjs.
// Use the real route with local stand-ins for networks, authorization, AI and persistence.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { runInNewContext } from "node:vm";

const url = "https://www.instagram.com/reel/CaSe1234/";
const meta = {url, type:"video", platform:"instagram",media:{duration:15}};
const scenes = [{seconds:1.2,visible:true,observation:"A paper boat"},
                {seconds:9.1,visible:true,observation:"A yellow car"}];
function load(file,imports,fetch,key){
  const js=ts.transpileModule(readFileSync(file,"utf8"),{
    compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
  const exports={};
  runInNewContext(js,{exports,URL,AbortSignal,fetch,require:id=>imports[id]||{},
    process:{env:{SUPADATA_API_KEY:key}},setTimeout:fn=>fn(),console:{warn(){},info(){}}});
  return exports;
}
async function run({source=url,withToken=true,windowSeconds,accepted=true,apiKey="mock",metadata=meta,
  metadataStatus=200,visual=false,frames=scenes,quota=false,extractStatus=202,jobId="valid_1",segments=[],workerError=false,analysisError=false}={}){
  const requests=[];
  const fetch=async(endpoint,options)=>{
    assert.equal(options.headers["x-api-key"],apiKey);
    assert.equal(options.redirect,"error");
    const u=new URL(endpoint);
    assert.equal(u.origin,"https://api.supadata.ai");
    requests.push(u.pathname);
    if(u.pathname==="/v1/metadata")return Response.json(metadata,{status:metadataStatus});
    if(u.pathname==="/v1/extract"){
      assert.equal(JSON.parse(options.body).url,url);
      return Response.json({jobId},{status:extractStatus});
    }
    if(u.pathname==="/v1/extract/valid_1")return Response.json({status:"completed",data:{moments:frames}});
    if(u.pathname==="/v1/transcript")return Response.json({content:segments});
    throw Error("Unexpected request");
  };
  const helper=load("lib/puceReel.ts",{},fetch,apiKey);
  const imports={
    "@/lib/puceReel":helper,
    "@/lib/libraryThumbnail":{safeThumbnailDataUrl:()=>""},
    "@/lib/puceBridge":{authorizePuce:()=>accepted,readPuceBody:req=>req.json(),
      puceVideoBody:b=>b,enforcePuceDailyQuota:()=>quota?Response.json({},{status:429}):null},
    "@/lib/supabase/server":{createClient:()=>({auth:{getUser:()=>({data:{user:{id:"test"}}})}})},
    "@/lib/betaQuotaGuard":{enforceBetaQuota:()=>null},
    "@/lib/adniaQualityReview":{reviewCreativeAnalysis:({analysis})=>({analysis})},
    "@/lib/adniaVideoAnalysis":{visualEvidenceForAnalysis:()=>"", analyzeTranscript:()=>{if(analysisError)throw Error("hidden");return {summary:"ok"};}},
    "@/lib/ugcVisualGuard":{sanitizeVisualReport:obj=>obj},
    "@/lib/ugcInstagramCapture":{cleanInstagramCapture:obj=>obj},
    "@/lib/creativeSourceEvidence":{extractDescriptionEvidence:()=>[]},
    "@/lib/workerFetch":{workerFetch:async()=>{
      if(workerError)throw Error("unavailable");
      return Response.json({visualAnalysisAvailable:visual,visualTimeline:visual?[{evidence:"observed",timecode:"00:03",observation:"boat"}]:[]});
    }},
    "openai":class OpenAI{},"next/server":{NextResponse:Response}
  };
  const {POST}=load("app/api/analyze-video/route.ts",imports,fetch,apiKey);
  const res=await POST(new Request("https://example.test/api/analyze-video",{method:"POST",
    headers:{...(withToken?{"x-puce-token":"test"}:{}),...(windowSeconds?{"x-puce-reference-seconds":windowSeconds}:{})},body:JSON.stringify({platform:"instagram",sourcePlatform:"instagram",creativeType:"video",url:source,sourceUrl:source,language:"French"})}));
  return {status:res.status,result:await res.json(),requests};
}

test("worker takes priority, and customer sessions never trigger this recovery",async()=>{
  for (const [options,code] of [[{visual:true},200],[{withToken:false},422],[{accepted:false},401],[{quota:true},429],[{apiKey:""},422]]){
    const r=await run(options);
    assert.equal(r.status,code,JSON.stringify(r.result));
    assert.deepEqual(r.requests,[]);
  }
});
test("visual recovery returns sorted, timed observations only, no caption or transcript",async()=>{
  const r=await run({workerError:true,frames:[scenes[1],scenes[0],scenes[0],{...scenes[0],seconds:15},
    {...scenes[1],seconds:4,visible:false},{...scenes[0],seconds:-1}]});
  assert.equal(r.status,200,JSON.stringify(r.result));
  assert.equal(r.result.reelSource,"visual");
  assert.deepEqual(r.result.visualTimeline.map(s=>s.timecode),["00:01","00:09"]);
  assert.equal(r.result.transcript,"");
  assert.equal(r.result.analysisMode,"video_visual");
  assert.deepEqual(r.requests,["/v1/metadata","/v1/extract","/v1/extract/valid_1"]);
});
test("a missing visual reading can only be replaced by timed audio",async()=>{
  const r=await run({frames:[],segments:[{offset:1500,duration:800,text:"bonjour"},{offset:19000,duration:300,text:"later"}]});
  assert.equal(r.status,200,JSON.stringify(r.result));
  assert.equal(r.result.reelSource,"audio");
  assert.equal(r.result.transcript,"bonjour");
  assert.equal(r.result.visualAnalysisAvailable,false);
  assert.equal(r.result.transcriptSegments[0].start,1.5);
  assert.equal((await run({frames:[]})).status,422);
});
test("no other post, non-video, excessive duration, profile, access refusal or quota",async()=>{
  for(const options of [{metadata:{...meta,url:url.toLowerCase()}},{metadata:{...meta,type:"image"}},
    {metadata:{...meta,media:{duration:61}}},{metadata:{...meta,media:{}}},{metadataStatus:403},{metadataStatus:404},{metadataStatus:429}]){
    const r=await run(options);
    assert.equal(r.status,422);
    assert.deepEqual(r.requests,["/v1/metadata"]);
  }
  for(const code of [401,402,403,404,429]){
    const r=await run({extractStatus:code});
    assert.equal(r.status,422);
    assert.deepEqual(r.requests,["/v1/metadata","/v1/extract"]);
  }
  const r=await run({jobId:"../other"});
  assert.equal(r.status,422);
  assert.equal(r.requests.some(p=>p.includes("other")),false);
});

test("an authenticated short reference bounds timing without substituting captions or copying the duration",async()=>{
  const r=await run({windowSeconds:"12.3",frames:[...scenes,{seconds:14,visible:true,observation:"unrelated"}]});
  assert.equal(r.status,200);
  assert.deepEqual(r.requests,["/v1/extract","/v1/extract/valid_1"]);
  assert.equal(r.result.visualTimeline.length,2);
  assert.equal(r.result.durationSeconds,undefined);
  for(const windowSeconds of ["0","90","bad"]){
    const bad=await run({windowSeconds});
    assert.equal(bad.status,422);
    assert.deepEqual(bad.requests,[]);
  }
  assert.deepEqual((await run({windowSeconds:"12.3",withToken:false})).requests,[]);
});
test("handle missing permalinks only with a matching ID, never a contradictory one",async()=>{
  const byId={...meta,url:undefined,id:"CaSe1234"};
  assert.equal((await run({metadata:byId})).status,200);
  assert.equal((await run({metadata:{...byId,url:url.toLowerCase()}})).status,422);
  assert.equal((await run({metadata:{...byId,id:"ABCXYZ"}})).status,422);
});

test("strategy outage preserves timed observations only for the authenticated private bridge",async()=>{
  const r=await run({windowSeconds:"12.3",analysisError:true});
  assert.equal(r.status,200);
  assert.equal(r.result.readingOnly,true);
  assert.equal(r.result.visualTimeline.length,2);
  assert.equal(r.result.reelSource,"visual");
  assert.equal(r.result.summary,undefined);
  assert.equal(JSON.stringify(r.result).includes("hidden"),false);
  assert.equal((await run({analysisError:true,withToken:false,visual:true})).status,500);
  assert.equal((await run({analysisError:true,accepted:false})).status,401);
});
