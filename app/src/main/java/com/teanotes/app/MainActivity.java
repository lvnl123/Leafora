package com.teanotes.app;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.provider.AlarmClock;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import android.graphics.Canvas;
import android.graphics.Paint;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import org.json.JSONObject;
import org.json.JSONArray;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

public class MainActivity extends androidx.activity.ComponentActivity {
    private NativeShell shell;
    private ChromeRoot root;
    private Boolean keepScreenOn;
    private String chromeTheme;
    private int chromeBackground;
    private int chromeSurface;
    private boolean chromeBottom;

    /** Safe-area content is padded once, but the window canvas continues behind all system bars. */
    private static final class ChromeRoot extends FrameLayout {
        private final Paint paint=new Paint();
        private int bottomInset=0, surfaceColor;
        private boolean bottomChrome;
        ChromeRoot(Context context){super(context);setWillNotDraw(false);}
        void setChrome(int background,int surface,boolean bottom){
            setBackgroundColor(background);surfaceColor=surface;bottomChrome=bottom;invalidate();
        }
        void setSafeInsets(Insets safe, int navigationBottom){
            if(getPaddingLeft()!=safe.left||getPaddingTop()!=safe.top||getPaddingRight()!=safe.right||getPaddingBottom()!=safe.bottom)
                setPadding(safe.left,safe.top,safe.right,safe.bottom);
            if(bottomInset!=navigationBottom){bottomInset=navigationBottom;invalidate();}
        }
        @Override protected void onDraw(Canvas canvas){
            super.onDraw(canvas);
            if(bottomChrome&&bottomInset>0){paint.setColor(surfaceColor);canvas.drawRect(0,getHeight()-bottomInset,getWidth(),getHeight(),paint);}
        }
    }
    public String readChromeTheme(){return getPreferences(MODE_PRIVATE).getString("chromeTheme","jade");}
    public void applyChrome(String theme,int background,int surface,boolean bottom){
        if(theme.equals(chromeTheme)&&background==chromeBackground&&surface==chromeSurface&&bottom==chromeBottom)return;
        boolean themeChanged=!theme.equals(chromeTheme);
        chromeTheme=theme;chromeBackground=background;chromeSurface=surface;chromeBottom=bottom;
        if(root!=null)root.setChrome(background,surface,bottom);
        if(themeChanged){
            getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(background));
            if(web!=null)web.setBackgroundColor(background);
            boolean light=!"dark".equals(theme);
            WindowInsetsControllerCompat controller=WindowCompat.getInsetsController(getWindow(),getWindow().getDecorView());
            controller.setAppearanceLightStatusBars(light);
            controller.setAppearanceLightNavigationBars(light);
            if(!theme.equals(readChromeTheme()))getPreferences(MODE_PRIVATE).edit().putString("chromeTheme",theme).apply();
        }
    }
    private WebView web;
    private NetworkAccess networkAccess;
    private LocalAi localAi;
    private volatile boolean networkForeground=false;
    private void publishNetwork(){runOnUiThread(()->{if(!isDestroyed()&&web!=null&&networkAccess!=null)web.evaluateJavascript("window.leaforaNetworkChanged && window.leaforaNetworkChanged("+JSONObject.quote(networkAccess.state())+")",null);});}
    private void teaDatabaseResult(String raw,String error,boolean cached){
        String js="window.leaforaTeaDatabase && window.leaforaTeaDatabase("+JSONObject.quote(raw)+","+JSONObject.quote(error)+","+cached+")";
        runOnUiThread(()->{if(!isDestroyed()&&web!=null){web.evaluateJavascript(js,null);publishNetwork();}});
    }
    private AlarmManager alarms;
    private PersonalStore store;
    private String queuedAction="";
    private String wikiPhotoToken="";
    private boolean wikiPhotoHD=false;
    private static final int PICK_WIKI_PHOTO=3201, EXPORT_BACKUP=3202, IMPORT_BACKUP=3203, IMPORT_TEA_PACK=3204, EXPORT_TEA_PACK=3205, IMPORT_AI_MODEL=3206;
    private static final int PICK_VISION_IMAGE=3207;
    private String visionToken="";
    private File visionCapture;
    private static final int TEA_IMPORT_BYTES=18000000;

    private void readImportFile(Uri source,boolean teaPack) {
        int limit=teaPack?TEA_IMPORT_BYTES:PersonalStore.MAX_BYTES;
        try (InputStream input=getContentResolver().openInputStream(source)) {
            if(input==null)throw new IOException("No input");
            ByteArrayOutputStream buffer=new ByteArrayOutputStream();
            byte[] part=new byte[16384];
            for(int count;(count=input.read(part))!=-1;) {
                if(buffer.size()+count>limit){
                    runOnUiThread(()->sendImportChunk("",0,teaPack,teaPack?"资料包超过 18 MB":"备份超过 32 MB"));
                    return;
                }
                buffer.write(part,0,count);
            }
            String raw=new String(buffer.toByteArray(),StandardCharsets.UTF_8);
            runOnUiThread(()->sendImportChunk(raw,0,teaPack,""));
        } catch(Exception|OutOfMemoryError e) {
            runOnUiThread(()->sendImportChunk("",0,teaPack,"无法读取文件"));
        }
    }

    private void sendImportChunk(String raw,int offset,boolean teaPack,String error) {
        if(isDestroyed()||web==null){importingBackup=false;return;}
        boolean done=offset==raw.length();
        int end=done?offset:PersonalStore.chunkEnd(raw,offset);
        String js="window.leaforaImportChunk && window.leaforaImportChunk("+
                JSONObject.quote(raw.substring(offset,end))+","+(offset==0)+","+done+","+teaPack+","+JSONObject.quote(error)+")";
        if(done){
            importingBackup=false;
            web.evaluateJavascript(js,null);
        }else{
            web.evaluateJavascript(js,value->sendImportChunk(raw,end,teaPack,error));
        }
    }

    private String pendingBackup=null;

    private void visionResult(String token, String raw, String error) {
        String js = "window.leaforaVision && window.leaforaVision("+JSONObject.quote(token)+","+
                JSONObject.quote(raw)+","+JSONObject.quote(error)+")";
        runOnUiThread(()->{
            if (visionToken.equals(token)) visionToken="";
            if (!isDestroyed() && web!=null) web.evaluateJavascript(js,null);
        });
    }

    private void chooseVisionImage(String token, boolean camera) {
        if (!token.matches("[a-zA-Z0-9_-]{1,80}") || !visionToken.isEmpty()) return;
        visionToken=token;
        try {
            Intent intent;
            if (camera) {
                File directory = new File(getCacheDir(),"vision-capture");
                if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Cannot create capture directory");
                File[] previous=directory.listFiles();
                if (previous!=null) for (File file : previous) file.delete();
                visionCapture = File.createTempFile("leafora-", ".jpg", directory);
                Uri uri=androidx.core.content.FileProvider.getUriForFile(this,getPackageName()+".vision",visionCapture);
                intent=new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE)
                        .putExtra(android.provider.MediaStore.EXTRA_OUTPUT,uri)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                intent.setClipData(ClipData.newRawUri("Leafora photo",uri));
            } else {
                intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
            }
            startActivityForResult(intent,PICK_VISION_IMAGE);
        } catch (Exception e) {
            if (visionCapture!=null) visionCapture.delete();
            visionCapture=null;
            visionResult(token,"",camera?"系统相机不可用，请从相册选择":"系统图片选择器不可用");
        }
    }

    private void receiveVisionImage(int result, Intent data) {
        String token=visionToken;
        File capture=visionCapture;
        visionCapture=null;
        if (token.isEmpty() || result!=RESULT_OK) {
            if (capture!=null) capture.delete();
            if (!token.isEmpty()) visionResult(token,"","");
            return;
        }
        Uri uri=capture!=null ? Uri.fromFile(capture) : data!=null ? data.getData() : null;
        if (uri==null) {
            visionResult(token,"","没有收到图片");
            return;
        }
        new Thread(()->{
            try {
                visionResult(token,TeaVision.scan(getApplicationContext(),uri).toString(),"");
            } catch (Exception | OutOfMemoryError e) {
                visionResult(token,"","无法识别这张图片，请换一张清晰的照片");
            } finally {
                if (capture!=null) capture.delete();
            }
        },"leafora-vision").start();
    }
    private boolean importingBackup=false;
    private void photoResult(String token,String value,String error){
        String js="window.leaforaWikiPhoto && window.leaforaWikiPhoto("+JSONObject.quote(token)+","+JSONObject.quote(value)+","+JSONObject.quote(error)+")";
        runOnUiThread(()->{if(!isDestroyed()&&web!=null)web.evaluateJavascript(js,null);});
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==PICK_VISION_IMAGE){receiveVisionImage(result,data);return;}
        if(req==IMPORT_AI_MODEL){if(result==RESULT_OK&&data!=null&&data.getData()!=null)localAi.importFile(data.getData());return;}
        if(req==EXPORT_BACKUP||req==EXPORT_TEA_PACK){
            String raw=pendingBackup;pendingBackup=null;
            if(result!=RESULT_OK||data==null||data.getData()==null||raw==null)return;
            Uri target=data.getData();
            new Thread(()->{
                String message="备份文件已保存";
                try(OutputStream out=getContentResolver().openOutputStream(target,"wt")){
                    if(out==null)throw new IOException("No output");
                    try(Writer writer = new OutputStreamWriter(out, StandardCharsets.UTF_8)){writer.write(raw);}
                }catch(Exception e){message="备份文件写入失败";}
                final String js="window.leaforaBackupSaved && window.leaforaBackupSaved("+JSONObject.quote(message)+")";
                runOnUiThread(()->{if(!isDestroyed()&&web!=null)web.evaluateJavascript(js,null);});
            },"leafora-export").start();
            return;
        }
        if(req==IMPORT_BACKUP||req==IMPORT_TEA_PACK){
            if(result!=RESULT_OK||data==null||data.getData()==null){importingBackup=false;return;}
            Uri source=data.getData();
            boolean teaPack=req==IMPORT_TEA_PACK;
            new Thread(()->readImportFile(source,teaPack),"leafora-import").start();
            return;
        }
        if(req!=PICK_WIKI_PHOTO)return;
        String token=wikiPhotoToken;wikiPhotoToken="";
        final int targetEdge=wikiPhotoHD?1440:720, maxPhotoBytes=wikiPhotoHD?300000:100000;wikiPhotoHD=false;
        if(result!=RESULT_OK||data==null||data.getData()==null){photoResult(token,"","");return;}
        Uri uri=data.getData();
        new Thread(()->{
            android.graphics.Bitmap bitmap=null;
            try{
                android.graphics.BitmapFactory.Options opts=new android.graphics.BitmapFactory.Options();
                opts.inJustDecodeBounds=true;
                try(InputStream in=getContentResolver().openInputStream(uri)){android.graphics.BitmapFactory.decodeStream(in,null,opts);}
                if(opts.outWidth<=0||opts.outHeight<=0)throw new IOException("Invalid image");
                int sample=1;while(Math.max(opts.outWidth,opts.outHeight)/sample>targetEdge*2)sample*=2;
                opts.inJustDecodeBounds=false;opts.inSampleSize=sample;
                try(InputStream in=getContentResolver().openInputStream(uri)){bitmap=android.graphics.BitmapFactory.decodeStream(in,null,opts);}
                if(bitmap==null)throw new IOException("Decode failed");
                int longest=Math.max(bitmap.getWidth(),bitmap.getHeight());
                if(longest>targetEdge){float scale=(float)targetEdge/longest;android.graphics.Bitmap resized=android.graphics.Bitmap.createScaledBitmap(bitmap,Math.max(1,Math.round(bitmap.getWidth()*scale)),Math.max(1,Math.round(bitmap.getHeight()*scale)),true);if(resized!=bitmap){bitmap.recycle();bitmap=resized;}}
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();
                for(int quality=82;quality>=22;quality-=10){bytes.reset();bitmap.compress(android.graphics.Bitmap.CompressFormat.JPEG,quality,bytes);if(bytes.size()<=maxPhotoBytes)break;}
                if(bytes.size()>maxPhotoBytes)throw new IOException("Photo too large");
                photoResult(token,"data:image/jpeg;base64,"+android.util.Base64.encodeToString(bytes.toByteArray(),android.util.Base64.NO_WRAP),"");
            }catch(Exception|OutOfMemoryError e){photoResult(token,"","无法读取照片，请选择较小的 JPG 或 PNG 图片");}
            finally{if(bitmap!=null)bitmap.recycle();}
        },"leafora-photo").start();
    }

    private synchronized void captureAction(Intent i){
        if(i==null||!LiveBrew.token(this).equals(i.getStringExtra("leafora_token")))return;
        try{queuedAction=new JSONObject().put("alarm",i.getIntExtra("leafora_alarm",0)).put("end",i.getLongExtra("leafora_end",0)).put("action",i.getStringExtra("leafora_action")).toString();}catch(Exception ignored){}
        i.removeExtra("leafora_token");
    }
    private synchronized String takeAction(){String a=queuedAction;queuedAction="";return a;}
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);captureAction(i);if(web!=null)web.evaluateJavascript("window.appResume && appResume()",null);}
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        alarms = (AlarmManager)getSystemService(ALARM_SERVICE);
        store=new PersonalStore(this);
        TeaAlarm.channel(this);
        LiveBrew.channel(this);
        captureAction(getIntent());
        web = new WebView(this);
        if(BuildConfig.DEBUG)WebView.setWebContentsDebuggingEnabled(true);
        root = new ChromeRoot(this);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(android.graphics.Color.TRANSPARENT);
        getWindow().setNavigationBarColor(android.graphics.Color.TRANSPARENT);
        if(Build.VERSION.SDK_INT>=29){
            getWindow().setStatusBarContrastEnforced(false);
            getWindow().setNavigationBarContrastEnforced(false);
        }
        ViewCompat.setOnApplyWindowInsetsListener(root,(v,insets)->{
            Insets safe=insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            Insets navigation=insets.getInsets(WindowInsetsCompat.Type.navigationBars());
            root.setSafeInsets(safe,navigation.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        shell = new NativeShell(this,web);
        shell.prepareChrome();
        root.addView(shell.createView(), new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        ViewCompat.requestApplyInsets(root);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false); settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setTextZoom(100);settings.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                return true; // Keep all untrusted web content outside the native bridge.
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(),"TeaAndroid");
        getOnBackPressedDispatcher().addCallback(this,new androidx.activity.OnBackPressedCallback(true){@Override public void handleOnBackPressed(){handleAppBack();}});
        networkAccess=new NetworkAccess(this,this::publishNetwork);networkAccess.start();
        localAi=new LocalAi(this,networkAccess,raw->runOnUiThread(()->{if(!isDestroyed()&&web!=null)web.evaluateJavascript("window.leaforaAi && window.leaforaAi("+JSONObject.quote(raw)+")",null);}));
        web.loadUrl("file:///android_asset/index.html");
    }
    public class Bridge {
        @JavascriptInterface public void pickVision(String token,boolean camera){
            if(token!=null)runOnUiThread(()->chooseVisionImage(token,camera));
        }
        @JavascriptInterface public String aiStatus(){return localAi.status();}
        @JavascriptInterface public boolean aiSelect(String id){return localAi.select(id);}
        @JavascriptInterface public void aiRelease(){localAi.release();}
        @JavascriptInterface public void aiDownload(){localAi.download();}
        @JavascriptInterface public void aiImport(){runOnUiThread(()->{if(!localAiStatusBusy())try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,IMPORT_AI_MODEL);}catch(Exception e){android.widget.Toast.makeText(MainActivity.this,"无法打开文件选择器",0).show();}});}
        @JavascriptInterface public boolean aiGenerate(String messages,String id){return localAi.generate(messages,id);}
        @JavascriptInterface public void aiStop(){localAi.cancel();}
        @JavascriptInterface public void aiDelete(){localAi.delete();}

        @JavascriptInterface public boolean hasNativeShell(){return shell!=null;}
        @JavascriptInterface public void shellState(String raw){runOnUiThread(()->{if(!isDestroyed()&&shell!=null)shell.update(raw);});}
        @JavascriptInterface public void shellToast(String message){runOnUiThread(()->android.widget.Toast.makeText(MainActivity.this,message,android.widget.Toast.LENGTH_SHORT).show());}
        @JavascriptInterface public void exportBackup(String raw){runOnUiThread(()->{
            if(pendingBackup!=null)return;
            if(!PersonalStore.fitsUtf8(raw,PersonalStore.MAX_BYTES)){android.widget.Toast.makeText(MainActivity.this,"备份超过 32 MB",0).show();return;}
            pendingBackup=raw;
            try{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,"Leafora-backup.json");startActivityForResult(i,EXPORT_BACKUP);}
            catch(Exception e){pendingBackup=null;android.widget.Toast.makeText(MainActivity.this,"文件保存器不可用",0).show();}
        });}
        @JavascriptInterface public void importTeaPack(){runOnUiThread(()->{
            if(importingBackup)return;importingBackup=true;
            try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");startActivityForResult(i,IMPORT_TEA_PACK);}
            catch(Exception e){importingBackup=false;android.widget.Toast.makeText(MainActivity.this,"文件选择器不可用",0).show();}
        });}
        @JavascriptInterface public void exportTeaPack(String raw){runOnUiThread(()->{
            if(pendingBackup!=null)return;
            if(!PersonalStore.fitsUtf8(raw,TEA_IMPORT_BYTES)){android.widget.Toast.makeText(MainActivity.this,"资料包超过 18 MB",0).show();return;}
            pendingBackup=raw;
            try{Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,"Leafora-teas.json");startActivityForResult(i,EXPORT_TEA_PACK);}
            catch(Exception e){pendingBackup=null;android.widget.Toast.makeText(MainActivity.this,"文件保存器不可用",0).show();}
        });}
        @JavascriptInterface public String networkStatus(){return networkAccess.state();}
        @JavascriptInterface public boolean networkForeground(){return networkForeground;}
        @JavascriptInterface public void setNetworkPolicy(String mode,boolean allowMetered){networkAccess.policy(mode,allowMetered);}
        @JavascriptInterface public void clearNetworkCache(){new Thread(()->{networkAccess.clearCache();publishNetwork();},"leafora-cache-clear").start();}
        @JavascriptInterface public void readCachedTeaDatabase(){
            new Thread(()->{try{teaDatabaseResult(networkAccess.readCache(),"",true);}catch(Exception e){teaDatabaseResult("","暂无可用离线缓存，请导入本地文件或连接网络。",true);}},"leafora-cache-read").start();
        }
        @JavascriptInterface public void readTeaDatabase(){
            new Thread(()->{
                String raw="",error="";boolean cached=false;HttpURLConnection conn=null;
                try{
                    conn=(HttpURLConnection)new URL("https://chinatea.house/data/chinese-tea-dataset.json").openConnection();networkAccess.track(conn);
                    conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(12000);conn.setReadTimeout(15000);
                    conn.setRequestProperty("Accept","application/json");conn.setRequestProperty("User-Agent","Leafora-Android");
                    if(conn.getResponseCode()!=200)throw new IOException("HTTP "+conn.getResponseCode());
                    try(InputStream in=conn.getInputStream()){
                        ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] buf=new byte[16384];int n;
                        while((n=in.read(buf))!=-1){if(bytes.size()+n>6000000)throw new IOException("Dataset too large");bytes.write(buf,0,n);}
                        raw=new String(bytes.toByteArray(),StandardCharsets.UTF_8);
                    }
                    if(!networkAccess.permitted())throw new IOException("Network policy blocked");
                    Object parsed=new org.json.JSONTokener(raw.startsWith("\uFEFF")?raw.substring(1):raw).nextValue();
                    JSONArray rows=parsed instanceof JSONArray?(JSONArray)parsed:null;
                    if(parsed instanceof JSONObject){JSONObject object=(JSONObject)parsed;for(String key:new String[]{"teas","records","results"}){rows=object.optJSONArray(key);if(rows!=null)break;}}
                    if(rows==null||rows.length()>3000)throw new IOException("Invalid tea dataset");
                    try{networkAccess.saveCache(raw);}catch(Exception ignored){}
                }catch(Exception e){raw="";try{raw=networkAccess.readCache();cached=true;}catch(Exception noCache){error="读取茶叶数据库失败或当前模式限制联网。可从本机导入 JSON。";}}
                finally{networkAccess.untrack(conn);}
                teaDatabaseResult(raw,error,cached);
            },"leafora-database").start();
        }
        @JavascriptInterface public void importBackup(){runOnUiThread(()->{
            if(importingBackup)return;importingBackup=true;
            try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");startActivityForResult(i,IMPORT_BACKUP);}
            catch(Exception e){importingBackup=false;android.widget.Toast.makeText(MainActivity.this,"文件选择器不可用",0).show();}
        });}

        @JavascriptInterface public void pickWikiPhoto(String token){chooseWikiPhoto(token,false);}
        @JavascriptInterface public void pickWikiPhotoHD(String token){chooseWikiPhoto(token,true);}
        private void chooseWikiPhoto(String token,boolean hd){runOnUiThread(()->{
            if(!wikiPhotoToken.isEmpty()){photoResult(token,"","已有照片选择任务");return;}
            wikiPhotoToken=token;wikiPhotoHD=hd;
            try{Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");startActivityForResult(i,PICK_WIKI_PHOTO);}
            catch(Exception e){wikiPhotoToken="";photoResult(token,"","系统相册不可用");}
        });}

        @JavascriptInterface public String schedule(int id,long end,String name,boolean live){return AlarmStore.schedule(MainActivity.this,id,end,name,live);}
        @JavascriptInterface public String takeLiveAction(){return takeAction();}
        @JavascriptInterface public void liveSettings(){runOnUiThread(()->{
            try{if(Build.VERSION.SDK_INT>=36){startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));return;}}catch(Exception ignored){}
            startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
        });}
        @JavascriptInterface public void cancel(int id){AlarmStore.cancel(MainActivity.this,id);}
        @JavascriptInterface public String loadState(){return store.read();}
        @JavascriptInterface public boolean saveState(String value){return store.write(value);}
        @JavascriptInterface public String version(){return BuildConfig.VERSION_NAME;}
        @JavascriptInterface public void checkUpdate(){
            new Thread(()->{
                JSONObject result=new JSONObject();
                HttpURLConnection connection=null;
                try{
                    connection=(HttpURLConnection)new URL("https://api.github.com/repos/lvnl123/Leafora/releases?per_page=30").openConnection();networkAccess.track(connection);connection.setInstanceFollowRedirects(false);
                    connection.setConnectTimeout(10000);connection.setReadTimeout(10000);
                    connection.setRequestProperty("Accept","application/vnd.github+json");
                    connection.setRequestProperty("User-Agent","Leafora-Android");
                    if(connection.getResponseCode()!=200)throw new IOException("HTTP "+connection.getResponseCode());
                    StringBuilder body=new StringBuilder();
                    try(BufferedReader reader=new BufferedReader(new InputStreamReader(connection.getInputStream(),StandardCharsets.UTF_8))){
                        String line;while((line=reader.readLine())!=null){body.append(line);if(body.length()>2000000)throw new IOException("Response too large");}
                    }
                    JSONArray releases=new JSONArray(body.toString());
                    JSONArray tags=new JSONArray();
                    for(int n=0;n<releases.length();n++){
                        JSONObject r=releases.getJSONObject(n);if(r.optBoolean("draft"))continue;
                        String tag=r.optString("tag_name");
                        if(!tag.matches("v[0-9]+\\.[0-9]+\\.[0-9]+(?:\\.[0-9]+)?(?:-preview)?"))continue;
                        JSONArray assets=r.optJSONArray("assets");boolean hasApk=false;
                        if(assets!=null)for(int j=0;j<assets.length();j++){
                            JSONObject asset=assets.getJSONObject(j);
                            if(("Leafora-"+tag+".apk").equals(asset.optString("name"))&&"uploaded".equals(asset.optString("state"))){hasApk=true;break;}
                        }
                        if(hasApk)tags.put(tag);
                    }
                    if(!networkAccess.permitted())throw new IOException("Network policy blocked");result.put("tags",tags);
                }catch(Exception e){try{result.put("error","无法获取版本信息，请检查网络或稍后重试");}catch(Exception ignored){}}
                finally{networkAccess.untrack(connection);}
                String js="window.leaforaUpdate && window.leaforaUpdate("+JSONObject.quote(result.toString())+")";
                runOnUiThread(()->{if(!isDestroyed()&&web!=null)web.evaluateJavascript(js,null);});
            },"leafora-update").start();
        }
        @JavascriptInterface public String brewWidgetCatalog(){return WidgetAppearance.catalog(MainActivity.this);}
        @JavascriptInterface public String brewWidgetPreviewArt(String theme,String style){return WidgetAppearance.previewArt(MainActivity.this,theme,style);}
        @JavascriptInterface public boolean setBrewWidgetAppearance(String appTheme,String mode,String style){
            return WidgetAppearance.sync(MainActivity.this,appTheme,mode,style);
        }
        @JavascriptInterface public boolean canPinBrewWidget(){return BrewWidget.canPin(MainActivity.this);}
        @JavascriptInterface public void pinBrewWidget(){runOnUiThread(()->{
            if(!BrewWidget.pin(MainActivity.this)){
                android.widget.Toast.makeText(MainActivity.this,"请从手机桌面的小组件列表添加茶笺",0).show();
            }
        });}
        @JavascriptInterface public String diagnostics(){return LiveBrew.diagnostics(MainActivity.this).toString();}
        @JavascriptInterface public void notificationPermission(){runOnUiThread(()->{
            if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED
                &&!getPreferences(MODE_PRIVATE).getBoolean("noticeRequested",false)){
                getPreferences(MODE_PRIVATE).edit().putBoolean("noticeRequested",true).apply();
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},102);
            }else startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
        });}
        @JavascriptInterface public void exactPermission(){runOnUiThread(()->{
            if(Build.VERSION.SDK_INT>=31&&!alarms.canScheduleExactAlarms()){
                try{startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));}
                catch(ActivityNotFoundException e){android.widget.Toast.makeText(MainActivity.this,"系统不提供此设置",0).show();}
            }
        });}
        @JavascriptInterface public void channelSettings(){runOnUiThread(()->{
            startActivity(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                .putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID,LiveBrew.CHANNEL));
        });}
        @JavascriptInterface public void systemTimer(int seconds,String label){runOnUiThread(()->{
            if(seconds<1||seconds>86400)return;
            try{startActivity(new Intent(AlarmClock.ACTION_SET_TIMER).putExtra(AlarmClock.EXTRA_LENGTH,seconds)
                .putExtra(AlarmClock.EXTRA_MESSAGE,label).putExtra(AlarmClock.EXTRA_SKIP_UI,false));}
            catch(ActivityNotFoundException|SecurityException e){android.widget.Toast.makeText(MainActivity.this,"此手机没有可用的系统倒计时接口",android.widget.Toast.LENGTH_LONG).show();}
        });}
        @JavascriptInterface public String status() {
            boolean exact=Build.VERSION.SDK_INT<31||alarms.canScheduleExactAlarms();
            boolean notice=((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled();
            return "{\"exact\":"+exact+",\"notifications\":"+notice+",\"promotion\":"+LiveBrew.supported(MainActivity.this)+",\"api\":"+Build.VERSION.SDK_INT+"}";
        }
        @JavascriptInterface public void permissions() {runOnUiThread(()->{
            if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},101);return;}
            if(Build.VERSION.SDK_INT>=31 && !alarms.canScheduleExactAlarms()){
                try{startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:"+getPackageName())));}catch(Exception ignored){}
            } else if(!((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled()) {
                startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));
            }
        });}
        @JavascriptInterface public void share(String value) {runOnUiThread(()->{
            Intent i=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,value);startActivity(Intent.createChooser(i,"分享茶笺数据"));
        });}
        @JavascriptInterface public void copy(String value){runOnUiThread(()->((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("茶笺",value)));}
        @JavascriptInterface public void open(String url){runOnUiThread(()->{try{Uri u=Uri.parse(url);if(networkAccess.permitted()&&"https".equals(u.getScheme()))startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}});}
        @JavascriptInterface public void keepAwake(boolean on){runOnUiThread(()->{if(keepScreenOn!=null&&keepScreenOn==on)return;keepScreenOn=on;if(on)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);});}
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(request,permissions,grants);
        if(web!=null&&(request==101||request==102))web.evaluateJavascript("window.appResume && appResume()",null);
    }
    @Override protected void onResume(){super.onResume();networkForeground=true;if(web!=null)web.evaluateJavascript("window.appResume && appResume()",null);}
    @Override protected void onPause(){networkForeground=false;super.onPause();}
    private void handleAppBack(){
        if(web==null){moveTaskToBack(true);return;}
        web.evaluateJavascript("window.appBack ? !!window.appBack() : false",result->{
            if("false".equals(result)&&!isDestroyed()&&!isFinishing())moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed(){handleAppBack();}
    private boolean localAiStatusBusy(){try{return new JSONObject(localAi.status()).optBoolean("busy");}catch(Exception e){return true;}}
    @Override public void onTrimMemory(int level){super.onTrimMemory(level);if(level>=android.content.ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW&&localAi!=null)localAi.release();}
    @Override protected void onStop(){if(localAi!=null)localAi.release();super.onStop();}
    @Override protected void onDestroy(){if(localAi!=null)localAi.close();if(networkAccess!=null)networkAccess.close();if(web!=null){web.removeJavascriptInterface("TeaAndroid");if(web.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)web.getParent()).removeView(web);web.destroy();web=null;}if(store!=null)store.close();super.onDestroy();}
}

