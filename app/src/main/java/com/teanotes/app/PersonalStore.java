package com.teanotes.app;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONObject;

final class PersonalStore extends SQLiteOpenHelper {
    static final int MAX_BYTES=32000000;
    private static final int CHUNK_CHARS=65536;
    private static final String CHUNKS="personal_chunks";

    PersonalStore(Context context) {
        super(context.getApplicationContext(),"leafora-personal.db",null,2);
    }

    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE personal_state (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL)");
        createChunks(db);
    }

    @Override public void onUpgrade(SQLiteDatabase db,int oldVersion,int newVersion) {
        if (oldVersion==1 && newVersion==2) {
            // Leave the old snapshot available until the first successful save.
            createChunks(db);
            return;
        }
        throw new IllegalStateException("Unsupported database upgrade");
    }

    private void createChunks(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE "+CHUNKS+" (part INTEGER PRIMARY KEY, payload TEXT NOT NULL)");
    }

    static int chunkEnd(String value,int start) {
        int end=Math.min(start+CHUNK_CHARS,value.length());
        if (end<value.length() && Character.isHighSurrogate(value.charAt(end-1))) end--;
        return end;
    }

    static boolean fitsUtf8(String value,int limit) {
        if (value==null || value.length()>limit) return false;
        int bytes=0;
        for (int i=0;i<value.length();i++) {
            char c=value.charAt(i);
            if (c<0x80) bytes++;
            else if (c<0x800) bytes+=2;
            else if (Character.isHighSurrogate(c) && i+1<value.length() && Character.isLowSurrogate(value.charAt(i+1))) {
                bytes+=4;
                i++;
            } else bytes+=3;
            if (bytes>limit) return false;
        }
        return true;
    }

    synchronized String read() {
        SQLiteDatabase db=getReadableDatabase();
        StringBuilder out=new StringBuilder();
        try (Cursor cursor=db.rawQuery("SELECT payload FROM "+CHUNKS+" ORDER BY part",null)) {
            while (cursor.moveToNext()) append(out,cursor.getString(0));
        }
        if (out.length()!=0) return out.toString();

        // Read older releases without forcing the full TEXT column into CursorWindow.
        for (int offset=1;;offset+=32768) {
            try (Cursor cursor=db.rawQuery("SELECT substr(payload,?,32768) FROM personal_state WHERE id=1",
                    new String[]{Integer.toString(offset)})) {
                if (!cursor.moveToFirst() || !append(out,cursor.getString(0))) break;
            }
        }
        return out.toString();
    }

    private boolean append(StringBuilder out,String part) {
        if (part==null || part.isEmpty()) return false;
        if (out.length()+part.length()>MAX_BYTES) throw new IllegalStateException("Personal snapshot too large");
        out.append(part);
        return true;
    }

    synchronized boolean write(String value) {
        if (!fitsUtf8(value,MAX_BYTES)) return false;
        try {
            JSONObject snapshot=new JSONObject(value);
            if (snapshot.optInt("version")!=1 || snapshot.optJSONArray("sessions")==null ||
                    snapshot.optJSONArray("inventory")==null || snapshot.optJSONArray("logs")==null) return false;
            SQLiteDatabase db=getWritableDatabase();
            db.beginTransaction();
            try {
                db.delete(CHUNKS,null,null);
                ContentValues row=new ContentValues();
                for (int part=0,start=0;start<value.length();part++) {
                    int end=chunkEnd(value,start);
                    row.put("part",part);
                    row.put("payload",value.substring(start,end));
                    db.insertOrThrow(CHUNKS,null,row);
                    start=end;
                }
                db.delete("personal_state",null,null);
                db.setTransactionSuccessful();
            } finally {
                db.endTransaction();
            }
            return true;
        } catch (Exception e) {
            android.util.Log.e("Leafora","Database write failed",e);
            return false;
        }
    }
}
