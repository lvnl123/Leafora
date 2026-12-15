package com.teanotes.app;
import android.app.*;
import android.content.*;
import android.os.Build;
public class TeaAlarm extends BroadcastReceiver {
    static final String CHANNEL="tea_brew";
    public static void channel(Context c){
        NotificationManager n=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel ch=new NotificationChannel(CHANNEL,"冲泡完成提醒",NotificationManager.IMPORTANCE_HIGH);
        ch.enableVibration(true);ch.setDescription("茶汤出汤时间及冷泡完成提醒");n.createNotificationChannel(ch);
    }
    @Override public void onReceive(Context c, Intent i){
        int id=i.getIntExtra("id",0);long end=i.getLongExtra("end",0);
        if(id<=0||!AlarmStore.consume(c,id,end))return;
        notifyReady(c,id,i.getStringExtra("name"));
    }
    static void notifyReady(Context c,int id,String name){
        channel(c);
        LiveBrew.clear(c,id);
        PendingIntent p=PendingIntent.getActivity(c,id,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(android.R.drawable.ic_popup_reminder).setContentTitle("茶笺 · 可以出汤了").setContentText(name==null?"冲泡计时完成":name+" · 计时完成").setContentIntent(p).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER).build();
        NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);if(nm.areNotificationsEnabled())nm.notify(id,n);
    }
}
