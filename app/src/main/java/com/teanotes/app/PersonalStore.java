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
        SQLiteDatabase database=getReadableDatabase();
        StringBuilder out=new StringBuilder();
        // Read in chunks to avoid CursorWindow's per-row size limit with personal photos.
        for(int offset=1;;offset+=32768){
            try(Cursor c=database.rawQuery("SELECT substr(payload,?,32768) FROM personal_state WHERE id=1",new String[]{Integer.toString(offset)})){
                if(!c.moveToFirst())break;
                String part=c.getString(0);if(part==null||part.isEmpty())break;out.append(part);
                if(out.length()>16000000)throw new IllegalStateException("Personal snapshot too large");
            }
        }
        return out.toString();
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
