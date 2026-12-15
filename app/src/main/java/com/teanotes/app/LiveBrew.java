package com.teanotes.app;
import android.app.*;
import android.content.*;
import android.os.*;
import java.util.UUID;

final class LiveBrew {
    static final String CHANNEL="leafora_live_brew", TAG="leafora-live";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("leafora_live",Context.MODE_PRIVATE);}
    static synchronized String token(Context c){
        String t=prefs(c).getString("token","");
        if(t.isEmpty()){t=UUID.randomUUID().toString();prefs(c).edit().putString("token",t).commit();}
        return t;
    }
    static boolean supported(Context c){
        if(Build.VERSION.SDK_INT<36)return false;
        try{return Boolean.TRUE.equals(NotificationManager.class.getMethod("canPostPromotedNotifications").invoke(c.getSystemService(NotificationManager.class)));}catch(Exception e){return false;}
    }
    static void channel(Context c){
        NotificationChannel ch=new NotificationChannel(CHANNEL,"实时冲泡倒计时",NotificationManager.IMPORTANCE_DEFAULT);
        ch.setSound(null,null);ch.enableVibration(false);ch.setShowBadge(false);
        ch.setDescription("正在进行的冲泡；支持的系统可提升为状态栏胶囊");
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }
    private static PendingIntent open(Context c,int id,long end,String action){
        Intent i=new Intent(c,MainActivity.class).setAction("com.teanotes.app.LIVE."+action)
            .setData(android.net.Uri.parse("leafora://brew/"+id+"/"+action))
            .putExtra("leafora_token",token(c)).putExtra("leafora_alarm",id).putExtra("leafora_end",end)
            .putExtra("leafora_action",action).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c,id,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static synchronized void show(Context c,int id,long end,String name,boolean enabled){
        if(!enabled||end<=System.currentTimeMillis()){hide(c,id);return;}
        if(prefs(c).getBoolean("dismiss_"+id,false))return;
        NotificationManager nm=c.getSystemService(NotificationManager.class);
        if(!nm.areNotificationsEnabled())return;
        channel(c);
        Intent delete=new Intent(c,LiveDismissReceiver.class).putExtra("id",id).putExtra("end",end);
        PendingIntent dp=PendingIntent.getBroadcast(c,id,delete,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=new Notification.Builder(c,CHANNEL)
            .setSmallIcon(R.drawable.ic_live_leaf).setContentTitle("茶笺 · 正在冲泡").setContentText(name)
            .setOngoing(true).setOnlyAlertOnce(true).setCategory(Notification.CATEGORY_STOPWATCH).setVisibility(Notification.VISIBILITY_PRIVATE)
            .setWhen(end).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
            .setTimeoutAfter(Math.max(1,end-System.currentTimeMillis()))
            .setContentIntent(open(c,id,end,"open")).setDeleteIntent(dp)
            .addAction(new Notification.Action.Builder(null,"暂停",open(c,id,end,"pause")).build())
            .addAction(new Notification.Action.Builder(null,"+5 秒",open(c,id,end,"add")).build())
            .addAction(new Notification.Action.Builder(null,"出汤",open(c,id,end,"pour")).build());
        if(Build.VERSION.SDK_INT>=36){
            Bundle extras=new Bundle();extras.putBoolean("android.requestPromotedOngoing",true);b.addExtras(extras);
        }
        try{nm.notify(TAG,id,b.build());}catch(SecurityException ignored){}
    }
    static synchronized void dismiss(Context c,int id){if(id>0)prefs(c).edit().putBoolean("dismiss_"+id,true).apply();}
    static synchronized void hide(Context c,int id){c.getSystemService(NotificationManager.class).cancel(TAG,id);}
    static synchronized void clear(Context c,int id){hide(c,id);prefs(c).edit().remove("dismiss_"+id).apply();}
    private LiveBrew(){}
}
