package com.teanotes.app;

import android.app.*;
import android.content.*;
import android.os.Build;
import org.json.*;
import java.util.Map;

final class AlarmStore {
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("leafora_alarms",Context.MODE_PRIVATE);}
    static final class WidgetTimer {
        final int id;
        final long end;
        final String name;

        WidgetTimer(int id,long end,String name) {
            this.id=id;
            this.end=end;
            this.name=name;
        }
    }
    static synchronized WidgetTimer nextWidgetTimer(Context c) {
        WidgetTimer next=null;
        long now=System.currentTimeMillis();
        for(Map.Entry<String,?> entry:prefs(c).getAll().entrySet()){
            try{
                int id=Integer.parseInt(entry.getKey());
                JSONObject data=new JSONObject((String)entry.getValue());
                long end=data.getLong("end");
                if(id>0&&end>now&&(next==null||end<next.end||end==next.end&&id<next.id)){
                    next=new WidgetTimer(id,end,data.getString("name"));
                }
            }catch(JSONException|IllegalArgumentException|ClassCastException ignored){}
        }
        return next;
    }
    private static PendingIntent intent(Context c,int id,long end,String name,int flags){
        Intent i=new Intent(c,TeaAlarm.class).putExtra("id",id).putExtra("end",end).putExtra("name",name);
        return PendingIntent.getBroadcast(c,id,i,flags|PendingIntent.FLAG_IMMUTABLE);
    }
    static synchronized String schedule(Context c,int id,long end,String name,boolean live){
        if(id<=0||end<=System.currentTimeMillis())return "invalid";
        try{
            JSONObject data=new JSONObject().put("end",end).put("name",name).put("live",live);
            if(!prefs(c).edit().putString(Integer.toString(id),data.toString()).commit())return "error";
            String result=arm(c,id,end,name);
            LiveBrew.show(c,id,end,name,live);
            BrewWidget.refresh(c);
            return result;
        }catch(Exception e){return "error";}
    }
    private static String arm(Context c,int id,long end,String name){
        AlarmManager a=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p=intent(c,id,end,name,PendingIntent.FLAG_UPDATE_CURRENT);
        if(Build.VERSION.SDK_INT<31||a.canScheduleExactAlarms()){
            try{a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,end,p);return "exact";}catch(SecurityException ignored){}
        }
        a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,end,p);return "inexact";
    }
    static synchronized void cancel(Context c,int id){
        prefs(c).edit().remove(Integer.toString(id)).commit();
        LiveBrew.clear(c,id);
        PendingIntent p=intent(c,id,0,"",PendingIntent.FLAG_NO_CREATE);
        if(p!=null){((AlarmManager)c.getSystemService(Context.ALARM_SERVICE)).cancel(p);p.cancel();}
        ((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(id);
        BrewWidget.refresh(c);
    }
    static synchronized boolean matches(Context c,int id,long end){
        try{return id>0&&new JSONObject(prefs(c).getString(Integer.toString(id),"{}")).optLong("end",-1)==end;}catch(Exception e){return false;}
    }
    static synchronized boolean consume(Context c,int id,long end){
        try{
            JSONObject d=new JSONObject(prefs(c).getString(Integer.toString(id),""));
            if(d.optLong("end")!=end||System.currentTimeMillis()<end)return false;
            boolean removed=prefs(c).edit().remove(Integer.toString(id)).commit();
            if(removed)BrewWidget.refresh(c);
            return removed;
        }catch(Exception e){return false;}
    }
    static synchronized void restore(Context c){
        for(Map.Entry<String,?> entry:prefs(c).getAll().entrySet()){
            try{
                int id=Integer.parseInt(entry.getKey());
                JSONObject d=new JSONObject((String)entry.getValue());
                long end=d.getLong("end");String name=d.optString("name");
                if(end>System.currentTimeMillis()){arm(c,id,end,name);LiveBrew.show(c,id,end,name,d.optBoolean("live",true));}
                else if(consume(c,id,end))TeaAlarm.notifyReady(c,id,end,name);
            }catch(Exception e){android.util.Log.w("Leafora","Alarm restore failed",e);}
        }
    }
    private AlarmStore(){}
}

