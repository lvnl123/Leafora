package com.teanotes.app

import android.graphics.BitmapFactory
import android.view.View
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.platform.ViewCompositionStrategy
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import org.json.JSONObject

/** Single WebView owns all existing data and alarms. Native UI sends commands, never writes a second database. */
class NativeShell(private val activity: ComponentActivity, private val web: WebView) {
    private var model by mutableStateOf(JSONObject())
    fun update(raw: String) {
        if (raw.length > 64000) return
        runCatching { JSONObject(raw) }.onSuccess { model = it }
    }
    fun createView(): View = ComposeView(activity).apply {
        setViewCompositionStrategy(ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed)
        setContent { Shell() }
    }
    private fun send(action: String, arg: String = "") {
        web.evaluateJavascript("window.leaforaShellAction && window.leaforaShellAction("+JSONObject.quote(action)+","+JSONObject.quote(arg)+")", null)
    }
    private fun palette(theme: String): ColorScheme {
        val colors = when(theme) {
            "white" -> listOf(0xff586c60,0xfff4f4f4,0xff303632,0xffe8ebe8,0xffffffff)
            "rock" -> listOf(0xff8a6043,0xfff4ede2,0xff473a2e,0xffeadcc8,0xfffffaf2)
            "matcha" -> listOf(0xff536d35,0xfff2f4e5,0xff3b4d2e,0xffe2e9c9,0xfffdfef5)
            "red" -> listOf(0xff985a50,0xfff7efeb,0xff553b38,0xfff1ddd4,0xfffff9f6)
            else -> listOf(0xff426b56,0xfff6f5ef,0xff283b33,0xffe2e9dc,0xfffffefa)
        }.map { Color(it) }
        return if(theme=="dark") darkColorScheme(primary=Color(0xffb4d6b6), onPrimary=Color(0xff203c29), background=Color(0xff17221e), surface=Color(0xff22312a), onBackground=Color(0xffe5eee4), onSurface=Color(0xffe5eee4), secondaryContainer=Color(0xff30463a), onSecondaryContainer=Color(0xffe5eee4), primaryContainer=Color(0xff30463a), onPrimaryContainer=Color(0xffe5eee4), surfaceVariant=Color(0xff30463a), onSurfaceVariant=Color(0xffb7c8ba), outlineVariant=Color(0xff405349)) else lightColorScheme(primary=colors[0],onPrimary=Color.White, background=colors[1],surface=colors[4],onBackground=colors[2],onSurface=colors[2],secondaryContainer=colors[3],onSecondaryContainer=colors[2],primaryContainer=colors[3],onPrimaryContainer=colors[2],surfaceVariant=colors[3],onSurfaceVariant=colors[2].copy(alpha=.72f),outlineVariant=colors[2].copy(alpha=.13f))
    }
    private data class Tab(val key:String,val label:String,val icon:ImageVector)
    private val tabs=listOf(Tab("home","首页",Icons.Outlined.Home),Tab("brew","冲泡",Icons.Outlined.Timer),Tab("wiki","百科",Icons.Outlined.MenuBook),Tab("inventory","茶仓",Icons.Outlined.Inventory2),Tab("me","我的",Icons.Outlined.Person))

    @OptIn(ExperimentalMaterial3Api::class)
    @Composable private fun Shell() {
        val m=model
        val theme=m.optString("theme","jade")
        val page=m.optString("page","home")
        val sub=m.optString("sub")
        val ready=m.optBoolean("ready")
        val immersive=m.optBoolean("focus") || m.optBoolean("modal")
        val nativeHome=ready && page=="home" && !immersive
        MaterialTheme(colorScheme=palette(theme),shapes=Shapes(extraSmall=RoundedCornerShape(4.dp),small=RoundedCornerShape(8.dp),medium=RoundedCornerShape(12.dp),large=RoundedCornerShape(16.dp),extraLarge=RoundedCornerShape(22.dp))) {
            val colors=MaterialTheme.colorScheme
            SideEffect {
                activity.window.statusBarColor=android.graphics.Color.TRANSPARENT
                activity.window.navigationBarColor=android.graphics.Color.TRANSPARENT
                val dark=theme=="dark"
                val decor=activity.window.decorView
                val mask=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                decor.systemUiVisibility=(decor.systemUiVisibility and mask.inv()) or (if(dark) 0 else mask)
            }
            Surface(Modifier.fillMaxSize(),color=colors.background) {
                BoxWithConstraints(Modifier.fillMaxSize()) {
                    val rail=maxWidth>=600.dp || maxWidth>maxHeight*1.35f
                    Row(Modifier.fillMaxSize()) {
                        if(ready && !immersive && rail) {
                            NavigationRail(containerColor=colors.surface,windowInsets=WindowInsets(0,0,0,0)) {
                                tabs.forEach { tab -> NavigationRailItem(selected=page==tab.key,onClick={send("go",tab.key)},icon={Icon(tab.icon,null)},label={Text(tab.label)}) }
                            }
                        }
                        Column(Modifier.weight(1f).fillMaxHeight()) {
                            if(ready && !immersive) {
                                TopAppBar(
                                    title={Text(if(page=="home") "茶笺" else m.optString("title",tabs.firstOrNull { it.key==page }?.label?:"茶笺"),maxLines=1,overflow=TextOverflow.Ellipsis,fontWeight=FontWeight.Medium)},
                                    navigationIcon={if(sub.isNotEmpty()) IconButton(onClick={send("go","me")}) {Icon(Icons.Outlined.ArrowBack,"返回我的")}},
                                    actions={IconButton(onClick={send("theme")}) {Icon(if(theme=="dark") Icons.Outlined.LightMode else Icons.Outlined.DarkMode,"切换深浅色")}},
                                    windowInsets=WindowInsets(0,0,0,0),
                                    colors=TopAppBarDefaults.topAppBarColors(containerColor=colors.background)
                                )
                                HorizontalDivider(color=colors.outlineVariant)
                            }
                            Box(Modifier.weight(1f).fillMaxWidth()) {
                                AndroidView(factory={web},modifier=Modifier.fillMaxSize(),update={
                                    it.visibility=if(nativeHome) View.INVISIBLE else View.VISIBLE
                                    it.importantForAccessibility=if(nativeHome) View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS else View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
                                })
                                if(nativeHome) Home(m)
                            }
                            if(ready && !immersive && !rail) {
                                HorizontalDivider(color=colors.outlineVariant)
                                NavigationBar(containerColor=colors.surface,tonalElevation=0.dp,windowInsets=WindowInsets(0,0,0,0)) {
                                    tabs.forEach { tab -> NavigationBarItem(selected=page==tab.key,onClick={send("go",tab.key)},icon={Icon(tab.icon,null)},label={Text(tab.label)}) }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    @Composable private fun Home(m:JSONObject) {
        val c=MaterialTheme.colorScheme
        val pick=m.optJSONObject("pick")?:JSONObject()
        val batch=m.optJSONObject("batch")
        val sessions=m.optJSONArray("sessions")
        val photoId=pick.optString("photo")
        val bitmap=remember(photoId) {
            if(photoId.matches(Regex("tea[0-9]+"))) runCatching { activity.assets.open("photos/"+photoId+".jpg").use { BitmapFactory.decodeStream(it)?.asImageBitmap() } }.getOrNull() else null
        }
        LazyColumn(modifier=Modifier.fillMaxSize().background(c.background),contentPadding=PaddingValues(horizontal=20.dp,vertical=18.dp),verticalArrangement=Arrangement.spacedBy(18.dp)) {
            item {
                Text(m.optString("date"),style=MaterialTheme.typography.labelLarge,color=c.onSurfaceVariant)
                Spacer(Modifier.height(5.dp))
                Text("今天，喝杯茶。",style=MaterialTheme.typography.headlineLarge.copy(fontFamily=FontFamily.Serif,fontWeight=FontWeight.Medium))
            }
            if(sessions!=null && sessions.length()>0) item {
                Text("进行中的茶席",style=MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(5.dp))
                for(i in 0 until sessions.length()) {
                    val s=sessions.optJSONObject(i)?:continue
                    ListItem(headlineContent={Text(s.optString("name"),maxLines=1,overflow=TextOverflow.Ellipsis)},supportingContent={Text(s.optString("status"))},leadingContent={Icon(Icons.Outlined.Timer,null,tint=c.primary)},trailingContent={TextButton(onClick={send("session",s.optString("id"))}) { Text(s.optString("time")+"  ·  打开") }},colors=ListItemDefaults.colors(containerColor=c.background))
                    HorizontalDivider(color=c.outlineVariant)
                }
            }
            item {
                Text("今日探索",style=MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(8.dp))
                Surface(shape=MaterialTheme.shapes.large,color=c.primaryContainer) {
                    Column {
                        if(bitmap!=null) {
                            Image(bitmap,contentDescription=if(pick.optBoolean("example")) "同类参考照片" else "茶叶照片",modifier=Modifier.fillMaxWidth().height(132.dp),contentScale=ContentScale.Crop)
                        }
                        Column(Modifier.padding(16.dp)) {
                            if(pick.optBoolean("example") && bitmap!=null) Text("同类参考图",style=MaterialTheme.typography.labelSmall,color=c.onSurfaceVariant)
                            Text(pick.optString("name","茶叶百科"),style=MaterialTheme.typography.headlineSmall.copy(fontFamily=FontFamily.Serif,fontWeight=FontWeight.Medium))
                            Text(pick.optString("meta"),style=MaterialTheme.typography.bodySmall,color=c.onSurfaceVariant)
                            Text(pick.optString("flavor"),style=MaterialTheme.typography.bodyMedium,modifier=Modifier.padding(top=7.dp,bottom=13.dp))
                            Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                Button(onClick={send("newbrew",pick.optString("id"))}) { Icon(Icons.Outlined.PlayArrow,null);Spacer(Modifier.width(4.dp));Text("开始冲泡") }
                                TextButton(onClick={send("tea",pick.optString("id"))}) { Text("茶品详情") }
                            }
                        }
                    }
                }
            }
            if(batch!=null) item {
                Text("茶仓推荐",style=MaterialTheme.typography.titleMedium)
                ListItem(headlineContent={Text(batch.optString("name"))},supportingContent={Text(batch.optString("meta"))},leadingContent={Icon(Icons.Outlined.Inventory2,null,tint=c.primary)},trailingContent={TextButton(onClick={send("invbrew",batch.optString("id"))}){Text("冲泡")}},colors=ListItemDefaults.colors(containerColor=c.background))
                HorizontalDivider(color=c.outlineVariant)
            }
            item {
                Text("今日记录",style=MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(10.dp))
                Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween) {
                    Metric(m.optString("count","0"),"茶席")
                    Metric(m.optString("grams","0")+" g","用茶")
                    Metric(m.optString("water","0")+" ml","注水")
                }
                HorizontalDivider(Modifier.padding(top=16.dp),color=c.outlineVariant)
            }
            item {
                Text("常用工具",style=MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(4.dp))
                val tools=listOf(
                    Triple("品鉴日志","me:logs",Icons.Outlined.History),
                    Triple("冲泡实验室","me:experiments",Icons.Outlined.Science),
                    Triple("专业品鉴分析","me:tasting",Icons.Outlined.BarChart),
                    Triple("个人收藏库","me:collection",Icons.Outlined.Inventory2),
                    Triple("茶艺助手","me:assistant",Icons.Outlined.LocalCafe),
                    Triple("茶学知识","me:knowledge",Icons.Outlined.MenuBook)
                )
                tools.forEach { (label,target,icon) ->
                    ListItem(headlineContent={Text(label)},leadingContent={Icon(icon,null,tint=c.primary)},trailingContent={IconButton(onClick={send("go",target)}){Icon(Icons.Outlined.ChevronRight,"打开"+label)}},colors=ListItemDefaults.colors(containerColor=c.background),modifier=Modifier.fillMaxWidth().clickable { send("go",target) })
                    HorizontalDivider(color=c.outlineVariant)
                }
            }
        }
    }
    @Composable private fun Metric(value:String,label:String) {
        Column {
            Text(value,style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Medium)
            Text(label,style=MaterialTheme.typography.labelSmall,color=MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}
