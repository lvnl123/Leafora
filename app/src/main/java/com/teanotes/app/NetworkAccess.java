package com.teanotes.app;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.util.AtomicFile;
import org.json.JSONObject;
import java.net.HttpURLConnection;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ConcurrentHashMap;

/** Device network policy; app data stays local. No network probes or background polling. */
final class NetworkAccess {
    private final ConnectivityManager manager;
    private final Runnable changed;
    private final AtomicFile cache;
    private final ConcurrentHashMap<HttpURLConnection,Boolean> active=new ConcurrentHashMap<>();
    private volatile String mode="auto";
    private volatile boolean meteredAllowed=false,closed=false;
    private boolean registered=false;
    private final ConnectivityManager.NetworkCallback callback=new ConnectivityManager.NetworkCallback(){
        @Override public void onAvailable(Network network){signal();}
        @Override public void onLost(Network network){signal();}
        @Override public void onCapabilitiesChanged(Network network,NetworkCapabilities caps){signal();}
    };
    NetworkAccess(Context context,Runnable changed){
        this.manager=(ConnectivityManager)context.getSystemService(Context.CONNECTIVITY_SERVICE);
        this.changed=changed;this.cache=new AtomicFile(new File(context.getCacheDir(),"leafora-tea-database.json"));
    }
    void start(){try{if(manager!=null){manager.registerDefaultNetworkCallback(callback);registered=true;}}catch(Exception ignored){}}
    private NetworkCapabilities caps(){try{Network n=manager==null?null:manager.getActiveNetwork();return n==null?null:manager.getNetworkCapabilities(n);}catch(Exception e){return null;}}
    private boolean validated(NetworkCapabilities c){return c!=null&&c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)&&c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);}
    private boolean metered(NetworkCapabilities c){return c==null||!c.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED);}
    boolean permitted(){NetworkCapabilities c=caps();return !closed&&!"offline".equals(mode)&&validated(c)&&("online".equals(mode)||meteredAllowed||!metered(c));}
    String state(){NetworkCapabilities c=caps();JSONObject j=new JSONObject();try{
        j.put("connected",c!=null&&c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET));
        j.put("validated",validated(c));j.put("metered",metered(c));
        j.put("transport",c==null?"none":c.hasTransport(NetworkCapabilities.TRANSPORT_VPN)?"vpn":c.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)?"wifi":c.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)?"cellular":c.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)?"ethernet":"other");
        j.put("permitted",permitted());j.put("cache",cache.getBaseFile().isFile());j.put("cacheAt",cache.getBaseFile().lastModified());
    }catch(Exception ignored){}return j.toString();}
    void policy(String value,boolean allowMetered){mode="offline".equals(value)||"online".equals(value)?value:"auto";meteredAllowed=allowMetered;cancelBlocked();}
    private void signal(){if(closed)return;cancelBlocked();changed.run();}
    private void cancelBlocked(){if(!permitted()&&!active.isEmpty()){
        HttpURLConnection[] connections=active.keySet().toArray(new HttpURLConnection[0]);
        new Thread(()->{for(HttpURLConnection c:connections){try{c.disconnect();}catch(Exception ignored){}}},"leafora-network-cancel").start();
    }}
    void track(HttpURLConnection c)throws IOException{if(!permitted())throw new IOException("Network policy blocked");active.put(c,Boolean.TRUE);if(!permitted()){untrack(c);throw new IOException("Network policy blocked");}}
    void untrack(HttpURLConnection c){if(c!=null){active.remove(c);try{c.disconnect();}catch(Exception ignored){}}}
    boolean hasCache(){return cache.getBaseFile().isFile();}
    synchronized String readCache()throws IOException{
        try(InputStream in=cache.openRead();ByteArrayOutputStream buffer=new ByteArrayOutputStream()){
            byte[] chunk=new byte[16384];int n;while((n=in.read(chunk))!=-1){if(buffer.size()+n>6000000)throw new IOException("Cache too large");buffer.write(chunk,0,n);}return new String(buffer.toByteArray(),StandardCharsets.UTF_8);
        }
    }
    synchronized void saveCache(String value)throws IOException{
        byte[] bytes=value.getBytes(StandardCharsets.UTF_8);if(bytes.length>6000000)throw new IOException("Cache too large");FileOutputStream out=null;
        try{out=cache.startWrite();out.write(bytes);cache.finishWrite(out);}catch(IOException e){if(out!=null)cache.failWrite(out);throw e;}
    }
    synchronized void clearCache(){cache.delete();}
    void close(){closed=true;if(registered){try{manager.unregisterNetworkCallback(callback);}catch(Exception ignored){}registered=false;}cancelBlocked();}
}
