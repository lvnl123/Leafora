package com.teanotes.app;
import android.content.*;
public class LiveDismissReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c,Intent i){
        int id=i.getIntExtra("id",0);long end=i.getLongExtra("end",0);
        if(AlarmStore.matches(c,id,end))LiveBrew.dismiss(c,id);
    }
}
