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
import org.json.JSONObject;
import org.json.JSONArray;
import java.net.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private WebView web;
    private AlarmManager alarms;
    private PersonalStore store;
    private String queuedAction="";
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
        web.setBackgroundColor(0xfff6f5ef);
        FrameLayout root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left,bars.top,bars.right,bars.bottom); return insets;
            });
        }
        setContentView(root);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false); settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setTextZoom(100);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                return true; // Keep all untrusted web content outside the native bridge.
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(),"TeaAndroid");
        web.loadUrl("file:///android_asset/index.html");
    }
    public class Bridge {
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
                    connection=(HttpURLConnection)new URL("https://api.github.com/repos/lvnl123/Leafora/releases?per_page=30").openConnection();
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
                        JSONArray assets=r.optJSONArray("assets");boolean hasApk=false;
                        if(assets!=null)for(int j=0;j<assets.length();j++){
                            if(assets.getJSONObject(j).optString("name").matches("Leafora-v[0-9]+\\.[0-9]+\\.[0-9]+\\.apk")){hasApk=true;break;}
                        }
                        if(hasApk)tags.put(r.optString("tag_name"));
                    }
                    result.put("tags",tags);
                }catch(Exception e){try{result.put("error","无法获取版本信息，请检查网络或稍后重试");}catch(Exception ignored){}}
                finally{if(connection!=null)connection.disconnect();}
                String js="window.leaforaUpdate && window.leaforaUpdate("+JSONObject.quote(result.toString())+")";
                runOnUiThread(()->{if(!isDestroyed()&&web!=null)web.evaluateJavascript(js,null);});
            },"leafora-update").start();
        }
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
        @JavascriptInterface public void open(String url){runOnUiThread(()->{try{Uri u=Uri.parse(url);if("https".equals(u.getScheme()))startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}});}
        @JavascriptInterface public void keepAwake(boolean on){runOnUiThread(()->{if(on)getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);});}
    }
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(request,permissions,grants);
        if(web!=null&&(request==101||request==102))web.evaluateJavascript("window.appResume && appResume()",null);
    }
    @Override protected void onResume(){super.onResume();if(web!=null)web.evaluateJavascript("window.appResume && appResume()",null);}
    @Override public void onBackPressed(){if(web!=null)web.evaluateJavascript("window.appBack && appBack()",null);else super.onBackPressed();}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("TeaAndroid");web.destroy();web=null;}if(store!=null)store.close();super.onDestroy();}
}
