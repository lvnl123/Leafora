package com.teanotes.app;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.net.Uri;
import android.os.SystemClock;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;

/** Optional local-only Qwen3 text engine. No cloud inference, prompts never enter the downloader. */
final class LocalAi {
    static final String SHA="9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031";
    static final String URL="https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q8_0.gguf";
    static final class Model {
        final String id,name,file,hash,url;final long bytes,memory,space;
        Model(String i,String n,String f,String h,String u,long b,long m,long s){id=i;name=n;file=f;hash=h;url=u;bytes=b;memory=m;space=s;}
    }
    static final Model SMALL=new Model("small","Qwen3 0.6B · Q8","qwen3-0.6b-q8.gguf",SHA,URL,639000000L,1100000000L,800000000L);
    static final Model MEDIUM=new Model("medium","Qwen3 1.7B · Q4_K_M","qwen3-1.7b-q4.gguf","d2387ca2dbfee2ffabce7120d3770dadca0b293052bc2f0e138fdc940d9bc7b5","https://huggingface.co/ggml-org/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf",1280000000L,1900000000L,1500000000L);
    private static final ScheduledExecutorService WORK=Executors.newSingleThreadScheduledExecutor();
    private ScheduledFuture<?> idleRelease;
    private volatile Model choice=SMALL;
    private static native boolean loadedNative();
    private static native int modelLoadsNative();
    private static native void releaseNative();
    private static final AtomicBoolean OCCUPIED=new AtomicBoolean();
    private static final boolean ENGINE;
    static {boolean ok;try{System.loadLibrary("leafora_ai");ok=true;}catch(UnsatisfiedLinkError e){ok=false;}ENGINE=ok;}
    private static native void generateNative(String file,byte[] prompt,LocalAi callback);
    private static native void cancelNative();
    interface Listener {void update(String json);}
    private final Context context;
    private final NetworkAccess network;
    private final Listener listener;
    private File model;
    private final File part;
    private volatile boolean closed=false,cancelled=false,busy=false;
    private volatile HttpURLConnection connection;
    private volatile String phase="idle",error="",request="";
    private volatile long downloaded=0,total=639000000,lastEvent=0;
    private volatile String inferenceStage="";
    private volatile long inferenceStarted=0,firstTokenMs=0;
    private final ByteArrayOutputStream answer=new ByteArrayOutputStream();
    LocalAi(Context c,NetworkAccess n,Listener l){context=c.getApplicationContext();network=n;listener=l;File dir=new File(c.getNoBackupFilesDir(),"local-ai");dir.mkdirs();model=new File(dir,"qwen3-0.6b-q8.gguf");part=new File(dir,"model.part");String saved=context.getSharedPreferences("local-ai",0).getString("model",model.exists()?"small":recommended());choice="medium".equals(saved)?MEDIUM:SMALL;model=new File(dir,choice.file);total=choice.bytes;} 
    private String recommended(){ActivityManager.MemoryInfo m=new ActivityManager.MemoryInfo();((ActivityManager)context.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(m);return m.totalMem>=5500000000L?"medium":"small";}
    synchronized boolean select(String id){if(busy||OCCUPIED.get()||(!"small".equals(id)&&!"medium".equals(id)))return false;release();choice="medium".equals(id)?MEDIUM:SMALL;model=new File(model.getParentFile(),choice.file);total=choice.bytes;downloaded=0;error="";context.getSharedPreferences("local-ai",0).edit().putString("model",id).apply();event(true);return true;}
    void release(){cancel();if(idleRelease!=null)idleRelease.cancel(false);if(ENGINE)WORK.execute(()->{releaseNative();event(true);});}
    String status(){JSONObject j=new JSONObject();try{ActivityManager am=(ActivityManager)context.getSystemService(Context.ACTIVITY_SERVICE);ActivityManager.MemoryInfo m=new ActivityManager.MemoryInfo();am.getMemoryInfo(m);j.put("modelId",choice.id).put("modelName",choice.name).put("modelBytes",choice.bytes).put("source",choice.url.substring(0,choice.url.indexOf("/resolve/"))).put("recommended",recommended()).put("warm",ENGINE&&loadedNative()).put("modelLoads",ENGINE?modelLoadsNative():0).put("inferenceStage",inferenceStage).put("firstTokenMs",firstTokenMs).put("memoryTotal",m.totalMem).put("engine",ENGINE).put("installed",model.isFile()).put("busy",busy).put("phase",phase).put("error",error).put("bytes",downloaded).put("total",total).put("request",request).put("free",model.getParentFile().getUsableSpace()).put("memory",m.availMem);}catch(Exception ignored){}return j.toString();}
    private void event(boolean force){long now=System.currentTimeMillis();if(!closed&&(force||now-lastEvent>150)){lastEvent=now;JSONObject j;try{j=new JSONObject(status());synchronized(answer){j.put("text",StandardCharsets.UTF_8.newDecoder().onMalformedInput(java.nio.charset.CodingErrorAction.IGNORE).decode(java.nio.ByteBuffer.wrap(answer.toByteArray())).toString());}listener.update(j.toString());}catch(Exception ignored){}}}
    private synchronized boolean begin(String value,String id){if(closed||busy||!OCCUPIED.compareAndSet(false,true))return false;if(idleRelease!=null)idleRelease.cancel(false);cancelled=false;busy=true;phase=value;error="";request=id;downloaded=0;firstTokenMs=0;inferenceStage="generating".equals(value)?"checking":"";inferenceStarted=SystemClock.elapsedRealtime();synchronized(answer){answer.reset();}event(true);return true;}
    private void end(String message){error=cancelled?"已停止":message;phase="idle";busy=false;OCCUPIED.set(false);if(ENGINE)idleRelease=WORK.schedule(()->{if(!busy){releaseNative();event(true);}},5,TimeUnit.MINUTES);event(true);}
    private void check()throws IOException{if(closed||cancelled)throw new IOException("已停止");}
    void download(){if(!ENGINE||!network.permitted()){error="当前设备或网络模式不支持下载";event(true);return;}if(!begin("downloading",""))return;WORK.execute(()->{try{
        if(model.getParentFile().getUsableSpace()<choice.space)throw new IOException("请为所选模型预留足够空间（轻量 800 MB / 常用 1.5 GB）");
        java.net.URL url=new java.net.URL(choice.url);
        for(int redirects=0;;redirects++){
            check();if(redirects>8||!"https".equals(url.getProtocol()))throw new IOException("下载地址异常");
            HttpURLConnection c=(HttpURLConnection)url.openConnection();connection=c;c.setInstanceFollowRedirects(false);c.setConnectTimeout(20000);c.setReadTimeout(20000);network.track(c);
            int code=c.getResponseCode();if(code>=300&&code<400){String location=c.getHeaderField("Location");if(location==null)throw new IOException("下载重定向无效");url=new java.net.URL(url,location);network.untrack(c);continue;}
            if(code!=200)throw new IOException("下载失败，请稍后重试或导入本地文件");
            total=c.getContentLengthLong();if(total<=0)total=choice.bytes;
            try(InputStream in=c.getInputStream()){copy(in,true);}finally{network.untrack(c);connection=null;}break;
        }
        install();end("");
    }catch(Exception e){part.delete();end(e.getMessage()==null?"下载失败":e.getMessage());}finally{if(connection!=null){network.untrack(connection);connection=null;}}});}
    void importFile(Uri uri){if(!ENGINE||!begin("importing",""))return;WORK.execute(()->{try{if(model.getParentFile().getUsableSpace()<choice.space)throw new IOException("请为所选模型预留足够空间（轻量 800 MB / 常用 1.5 GB）");try(InputStream in=context.getContentResolver().openInputStream(uri)){if(in==null)throw new IOException("无法读取文件");copy(in,false);}install();end("");}catch(Exception e){part.delete();end(e.getMessage()==null?"导入失败":e.getMessage());}});}
    private void copy(InputStream in,boolean online)throws Exception{MessageDigest digest=MessageDigest.getInstance("SHA-256");try(FileOutputStream out=new FileOutputStream(part)){byte[] chunk=new byte[65536];int n;while((n=in.read(chunk))!=-1){check();if(online&&!network.permitted())throw new IOException("网络策略已改变，下载停止");downloaded+=n;if(downloaded>choice.bytes+30000000L)throw new IOException("文件大小不符合模型规格");digest.update(chunk,0,n);out.write(chunk,0,n);event(false);}out.getFD().sync();}StringBuilder hex=new StringBuilder();for(byte b:digest.digest())hex.append(String.format("%02x",b&255));if(!choice.hash.equals(hex.toString()))throw new IOException("文件校验失败，请选择与当前模型档位对应的原版 GGUF");}
    private void install()throws IOException{check();releaseNative();if(!part.renameTo(model))throw new IOException("模型保存失败");}
    boolean generate(String raw,String id){if(!ENGINE||!model.isFile()||raw==null||raw.length()>16000||id==null||id.length()>80)return false;
        final String prompt;try{JSONArray rows=new JSONArray(raw);if(rows.length()<2||rows.length()>14)return false;StringBuilder b=new StringBuilder();for(int i=0;i<rows.length();i++){JSONObject row=rows.getJSONObject(i);String role=row.getString("role"),s=row.getString("content");if(!role.equals("system")&&!role.equals("user")&&!role.equals("assistant"))return false;s=s.replace("<|", "＜｜").replace("|>","｜＞");b.append("<|im_start|>").append(role).append('\n').append(s).append("<|im_end|>\n");}b.append("<|im_start|>assistant\n<think>\n\n</think>\n\n");prompt=b.toString();}catch(Exception e){return false;}
        if(!begin("generating",id))return false;
        WORK.execute(()->{try{check();ActivityManager.MemoryInfo m=new ActivityManager.MemoryInfo();((ActivityManager)context.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(m);if(m.lowMemory||(!loadedNative()&&m.availMem<choice.memory)||m.availMem<500000000L){releaseNative();throw new IOException("可用内存不足，请关闭其他大型应用后重试");}generateNative(model.getAbsolutePath(),prompt.getBytes(StandardCharsets.UTF_8),this);end(error);}catch(Exception|LinkageError e){end(e.getMessage()==null?"本地推理失败":e.getMessage());}});return true;}
    // JNI callback: complete byte buffer avoids corrupting Chinese split across tokens.
    public boolean onBytes(byte[] bytes){if(closed||cancelled)return false;if(bytes.length>0&&firstTokenMs==0)firstTokenMs=Math.max(1,SystemClock.elapsedRealtime()-inferenceStarted);synchronized(answer){answer.write(bytes,0,bytes.length);}event(false);return true;}
    public void onStage(String stage){inferenceStage=stage;event(true);}
    public void onFinish(String message){error=message;}
    void cancel(){cancelled=true;if(ENGINE)cancelNative();HttpURLConnection c=connection;if(c!=null)new Thread(()->network.untrack(c),"ai-cancel").start();}
    synchronized void delete(){if(busy||OCCUPIED.get())return;release();model.delete();part.delete();error="";event(true);}
    void close(){closed=true;release();}
}
