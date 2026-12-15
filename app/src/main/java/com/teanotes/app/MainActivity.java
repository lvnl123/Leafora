package com.teanotes.app;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.FrameLayout;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private WebView web;
    private AlarmManager alarms;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        alarms = (AlarmManager)getSystemService(ALARM_SERVICE);
        TeaAlarm.channel(this);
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
    private PendingIntent alarmIntent(int id, String name) {
        Intent i = new Intent(this,TeaAlarm.class).putExtra("id",id).putExtra("name",name);
        return PendingIntent.getBroadcast(this,id,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    public class Bridge {
        @JavascriptInterface public String schedule(int id,long end,String name) {
            if(id<=0 || end<=System.currentTimeMillis()) return "invalid";
            PendingIntent p=alarmIntent(id,name);
            try {
                if(Build.VERSION.SDK_INT<31 || alarms.canScheduleExactAlarms()) {
                    alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,end,p); return "exact";
                }
                alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,end,p); return "inexact";
            } catch(Exception e) {return "error";}
        }
        @JavascriptInterface public void cancel(int id) {
            alarms.cancel(alarmIntent(id,""));
            ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).cancel(id);
        }
        @JavascriptInterface public String status() {
            boolean exact=Build.VERSION.SDK_INT<31||alarms.canScheduleExactAlarms();
            boolean notice=((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled();
            return "{\"exact\":"+exact+",\"notifications\":"+notice+"}";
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
    @Override protected void onResume(){super.onResume();if(web!=null)web.evaluateJavascript("window.appResume && appResume()",null);}
    @Override public void onBackPressed(){if(web!=null)web.evaluateJavascript("window.appBack && appBack()",null);else super.onBackPressed();}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("TeaAndroid");web.destroy();}super.onDestroy();}
}
