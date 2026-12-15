package com.teanotes.app;

import android.content.*;
import android.database.Cursor;
import android.database.sqlite.*;
import org.json.JSONObject;

final class PersonalStore extends SQLiteOpenHelper {
    PersonalStore(Context c){super(c.getApplicationContext(),"leafora-personal.db",null,1);}
    @Override public void onCreate(SQLiteDatabase db){
        db.execSQL("CREATE TABLE personal_state (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)");
    }
    @Override public void onUpgrade(SQLiteDatabase db,int oldVersion,int newVersion){
        throw new IllegalStateException("Unsupported database upgrade");
    }
    synchronized String read(){
        try(Cursor c=getReadableDatabase().rawQuery("SELECT payload FROM personal_state WHERE id=1",null)){
            return c.moveToFirst()?c.getString(0):"";
        }
    }
    synchronized boolean write(String value){
        try{
            JSONObject x=new JSONObject(value);
            if(x.optInt("version")!=1 || x.optJSONArray("sessions")==null || x.optJSONArray("inventory")==null || x.optJSONArray("logs")==null)return false;
            ContentValues v=new ContentValues();v.put("id",1);v.put("payload",value);
            return getWritableDatabase().insertWithOnConflict("personal_state",null,v,SQLiteDatabase.CONFLICT_REPLACE)!=-1;
        }catch(Exception e){android.util.Log.e("Leafora","Database write failed",e);return false;}
    }
}
