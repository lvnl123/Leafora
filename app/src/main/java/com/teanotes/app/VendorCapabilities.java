package com.teanotes.app;

import android.content.*;
import android.os.Build;
import android.provider.AlarmClock;
import java.util.Locale;
import org.json.JSONObject;

/** OEM names are identification, not proof of an approved proprietary channel. */
final class VendorCapabilities {
    static String family(String manufacturer,String brand){
        String s=(manufacturer+" "+brand).toLowerCase(Locale.ROOT);
        if(s.contains("xiaomi")||s.contains("redmi")||s.contains("poco"))return "xiaomi";
        if(s.contains("oneplus")||s.contains("oppo")||s.contains("realme")||s.contains("oplus"))return "oppo";
        if(s.contains("vivo")||s.contains("iqoo"))return "vivo";
        if(s.contains("honor"))return "honor";
        if(s.contains("huawei"))return "huawei";
        if(s.contains("samsung"))return "samsung";
        if(s.contains("google")||s.contains("pixel"))return "google";
        if(s.contains("nothing")||s.contains("cmf"))return "nothing";
        if(s.contains("motorola")||s.contains("lenovo"))return "motorola";
        if(s.contains("asus"))return "asus";
        if(s.contains("sony"))return "sony";
        if(s.contains("meizu"))return "meizu";
        if(s.contains("zte")||s.contains("nubia")||s.contains("redmagic"))return "zte";
        if(s.contains("infinix")||s.contains("tecno")||s.contains("itel"))return "transsion";
        return "other";
    }
    static void report(Context c,JSONObject d)throws org.json.JSONException {
        String family=family(Build.MANUFACTURER,Build.BRAND);
        d.put("vendorFamily",family).put("brand",Build.BRAND).put("osRelease",Build.VERSION.RELEASE)
            .put("standardLiveApi",Build.VERSION.SDK_INT>=36)
            .put("systemClockAvailable",new Intent(AlarmClock.ACTION_SET_TIMER).resolveActivity(c.getPackageManager())!=null)
            .put("vendorAuthorized",false);
    }
    private VendorCapabilities(){}
}
