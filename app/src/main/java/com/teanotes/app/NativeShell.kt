package com.teanotes.app

import android.view.View
import android.webkit.WebView
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.background
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.sp
import coil3.compose.AsyncImage
import coil3.request.ImageRequest
import coil3.request.crossfade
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
import org.json.JSONArray

/** Single WebView owns all existing data and alarms. Native UI sends commands, never writes a second database. */
class NativeShell(private val activity: MainActivity, private val web: WebView) {
    private data class Chrome(
        val theme: String = "jade", val page: String = "home", val sub: String = "",
        val title: String = "", val ready: Boolean = false, val immersive: Boolean = false
    )
    private var chrome by mutableStateOf(Chrome(theme = activity.readChromeTheme()))
    private var homeModel by mutableStateOf(JSONObject())
    private var sessionModel by mutableStateOf(JSONArray())
    private var lastHome = ""
    private var lastSessions = ""
    fun prepareChrome() {
        val c = palette(chrome.theme)
        activity.applyChrome(chrome.theme, c.background.toArgb(), c.surface.toArgb(), false)
    }
    fun update(raw: String) {
        if (raw.length > 64000) return
        runCatching { JSONObject(raw) }.onSuccess { m ->
            val next = Chrome(m.optString("theme","jade"), m.optString("page","home"), m.optString("sub"),
                m.optString("title"), m.optBoolean("ready"), m.optBoolean("focus") || m.optBoolean("modal"))
            // Timer updates must not invalidate the shell, navigation, or photo card.
            if (next.ready && next.page == "home" && !next.immersive) {
                val sessions = m.optJSONArray("sessions") ?: JSONArray()
                val sessionJson = sessions.toString()
                if (lastSessions != sessionJson) { lastSessions = sessionJson; sessionModel = sessions }
                m.remove("sessions")
                val homeJson = m.toString()
                if (lastHome != homeJson) { lastHome = homeJson; homeModel = m }
            }
            if (chrome != next) chrome = next
        }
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
            else -> listOf(0xff3e694f,0xfff7f6f0,0xff25382e,0xffe4ece0,0xfffffdf8)
        }.map { Color(it) }
        return if(theme=="dark") darkColorScheme(primary=Color(0xffb4d6b6), onPrimary=Color(0xff203c29), background=Color(0xff18231f), surface=Color(0xff24332b), onBackground=Color(0xffe5eee4), onSurface=Color(0xffe5eee4), secondaryContainer=Color(0xff30463a), onSecondaryContainer=Color(0xffe5eee4), primaryContainer=Color(0xff30463a), onPrimaryContainer=Color(0xffe5eee4), surfaceVariant=Color(0xff30463a), onSurfaceVariant=Color(0xffb7c8ba), outlineVariant=Color(0xff405349)) else lightColorScheme(primary=colors[0],onPrimary=Color.White, background=colors[1],surface=colors[4],onBackground=colors[2],onSurface=colors[2],secondaryContainer=colors[3],onSecondaryContainer=colors[2],primaryContainer=colors[3],onPrimaryContainer=colors[2],surfaceVariant=colors[3],onSurfaceVariant=colors[2].copy(alpha=.72f),outlineVariant=colors[2].copy(alpha=.13f))
    }
    private data class Tab(val key:String,val label:String,val icon:ImageVector)
    private val tabs=listOf(Tab("home","首页",Icons.Outlined.Home),Tab("brew","冲泡",Icons.Outlined.Timer),Tab("wiki","百科",Icons.Outlined.MenuBook),Tab("inventory","茶仓",Icons.Outlined.Inventory2),Tab("me","我的",Icons.Outlined.Person))

    private data class QuickTool(val label: String, val target: String, val icon: ImageVector)
    private val quickTools = listOf(
        QuickTool("品鉴日志", "me:logs", Icons.Outlined.History),
        QuickTool("冲泡实验室", "me:experiments", Icons.Outlined.Science),
        QuickTool("专业品鉴分析", "me:tasting", Icons.Outlined.BarChart),
        QuickTool("个人收藏库", "me:collection", Icons.Outlined.Inventory2),
        QuickTool("茶笺助手", "me:ai", Icons.Outlined.LocalCafe),
        QuickTool("茶学知识", "me:knowledge", Icons.Outlined.MenuBook)
    )

    @Composable private fun Shell() {
        val m = chrome
        val theme = m.theme
        val page = m.page
        val sub = m.sub
        val ready = m.ready
        val immersive = m.immersive
        val nativeHome = ready && page == "home" && !immersive
        MaterialTheme(
            colorScheme = remember(theme) { palette(theme) },
            shapes = Shapes(
                extraSmall = RoundedCornerShape(8.dp), small = RoundedCornerShape(12.dp),
                medium = RoundedCornerShape(16.dp), large = RoundedCornerShape(22.dp),
                extraLarge = RoundedCornerShape(28.dp)
            )
        ) {
            val colors = MaterialTheme.colorScheme
            Surface(Modifier.fillMaxSize(), color = colors.background) {
                BoxWithConstraints(Modifier.fillMaxSize()) {
                    val rail = maxWidth >= 600.dp || maxWidth > maxHeight * 1.35f
                    val bottomChrome = ready && !immersive && !rail
                    SideEffect { activity.applyChrome(theme, colors.background.toArgb(), colors.surface.toArgb(), bottomChrome) }
                    Row(Modifier.fillMaxSize()) {
                        if (ready && !immersive && rail) {
                            Column(
                                Modifier.width(100.dp).fillMaxHeight()
                                    .background(colors.surface).selectableGroup().verticalScroll(rememberScrollState()).padding(8.dp),
                                verticalArrangement = Arrangement.Center
                            ) {
                                tabs.forEach { tab ->
                                    LeafTab(tab, page == tab.key, Modifier.fillMaxWidth())
                                    Spacer(Modifier.height(8.dp))
                                }
                            }
                        }
                        Column(Modifier.weight(1f).fillMaxHeight()) {
                            if (ready && !immersive) {
                                LeafHeader(
                                    if (page == "home") "茶笺" else m.title.ifBlank {
                                        tabs.firstOrNull { it.key == page }?.label ?: "茶笺"
                                    },
                                    sub.isNotEmpty(), theme
                                )
                            }
                            // Keep the one WebView attached across all screens. No duplicate data store.
                            Box(Modifier.weight(1f).fillMaxWidth()) {
                                AndroidView(factory = { web }, modifier = Modifier.fillMaxSize(), update = {
                                    val visibility = if (nativeHome) View.INVISIBLE else View.VISIBLE
                                    if (it.visibility != visibility) {
                                        it.visibility = visibility
                                        if (visibility == View.VISIBLE) {
                                            it.requestLayout()
                                            it.postInvalidateOnAnimation()
                                        }
                                    }
                                    val accessibility = if (nativeHome) View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS else View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
                                    if (it.importantForAccessibility != accessibility) it.importantForAccessibility = accessibility
                                })
                                if (nativeHome) Home()
                            }
                            if (ready && !immersive && !rail) {
                                HorizontalDivider(color = colors.outlineVariant)
                                Surface(color = colors.surface) {
                                    Row(
                                        Modifier.fillMaxWidth().selectableGroup().padding(horizontal = 8.dp, vertical = 5.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        tabs.forEach { tab -> LeafTab(tab, page == tab.key, Modifier.weight(1f)) }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    @Composable private fun LeafHeader(title: String, canBack: Boolean, theme: String) {
        val c = MaterialTheme.colorScheme
        Row(
            Modifier.fillMaxWidth().heightIn(min = 58.dp).padding(horizontal = 20.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (canBack) {
                IconButton(onClick = { send("go", "me") }) { Icon(Icons.Outlined.ArrowBack, "返回我的") }
            }
            Text(
                title, Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis,
                style = MaterialTheme.typography.titleLarge.copy(
                    fontFamily = if (title == "茶笺") FontFamily.Serif else FontFamily.Default,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = if (title == "茶笺") 2.sp else 0.sp
                ), color = c.onBackground
            )
            Surface(color = c.surface, shape = RoundedCornerShape(50), border = BorderStroke(1.dp, c.outlineVariant)) {
                IconButton(onClick = { send("theme") }) {
                    Icon(if (theme == "dark") Icons.Outlined.LightMode else Icons.Outlined.DarkMode, "切换深浅色", tint = c.primary)
                }
            }
        }
    }

    @Composable private fun LeafTab(tab: Tab, selected: Boolean, modifier: Modifier = Modifier) {
        val c = MaterialTheme.colorScheme
        val tint by animateColorAsState(if (selected) c.primary else c.onSurfaceVariant, tween(180), label = "tabTint")
        val fill by animateColorAsState(if (selected) c.primaryContainer else Color.Transparent, tween(180), label = "tabFill")
        val indicatorWidth by animateDpAsState(if (selected) 52.dp else 36.dp, tween(180), label = "tabIndicator")
        Column(
            modifier.clip(RoundedCornerShape(18.dp))
                .selectable(selected = selected, onClick = { send("go", tab.key) }, role = Role.Tab)
                .heightIn(min = 62.dp).padding(vertical = 5.dp),
            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center
        ) {
            Box(
                Modifier.width(indicatorWidth).height(32.dp).background(fill, RoundedCornerShape(50)),
                contentAlignment = Alignment.Center
            ) { Icon(tab.icon, contentDescription = null, tint = tint, modifier = Modifier.size(23.dp)) }
            Spacer(Modifier.height(3.dp))
            Text(tab.label, color = tint, style = MaterialTheme.typography.labelMedium,
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal)
        }
    }

    @Composable private fun Home() {
        val m = homeModel
        val c = MaterialTheme.colorScheme
        val pick = m.optJSONObject("pick") ?: JSONObject()
        val batch = m.optJSONObject("batch")
        val hasSessions by remember { derivedStateOf { sessionModel.length() > 0 } }
        BoxWithConstraints(Modifier.fillMaxSize().background(c.background), contentAlignment = Alignment.TopCenter) {
            val wide = maxWidth >= 580.dp
            val columns = if (maxWidth >= 680.dp) 3 else 2
            LazyColumn(
                modifier = Modifier.widthIn(max = 930.dp).fillMaxSize(),
                contentPadding = PaddingValues(horizontal = if (wide) 28.dp else 20.dp, vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(22.dp)
            ) {
                item(key = "greeting") {
                    Text(m.optString("date"), style = MaterialTheme.typography.labelLarge, color = c.onSurfaceVariant)
                    Spacer(Modifier.height(6.dp))
                    Text(m.optString("greeting"), style = MaterialTheme.typography.headlineLarge.copy(
                        fontFamily = FontFamily.Serif, fontWeight = FontWeight.Medium, lineHeight = 41.sp
                    ), color = c.onBackground)
                }
                if (hasSessions) item(key = "sessions") { SessionCards() }
                item(key = "explore") {
                    SectionHeading("今日探索", "更多茶品") { send("go", "wiki") }
                    Spacer(Modifier.height(10.dp))
                    TeaFeature(pick, wide)
                }
                item(key = "metrics") {
                    SectionHeading("今日记录", "查看日志") { send("go", "me:logs") }
                    Spacer(Modifier.height(10.dp))
                    Surface(color = c.surface, shape = MaterialTheme.shapes.large,
                        border = BorderStroke(1.dp, c.outlineVariant), modifier = Modifier.fillMaxWidth()) {
                        Row(Modifier.padding(vertical = 18.dp, horizontal = 5.dp), verticalAlignment = Alignment.CenterVertically) {
                            Metric(m.optString("count", "0"), "茶席", Icons.Outlined.LocalCafe, Modifier.weight(1f))
                            Box(Modifier.width(1.dp).height(46.dp).background(c.outlineVariant))
                            Metric(m.optString("grams", "0") + " g", "用茶", Icons.Outlined.Inventory2, Modifier.weight(1f))
                            Box(Modifier.width(1.dp).height(46.dp).background(c.outlineVariant))
                            Metric(m.optString("water", "0") + " ml", "注水", Icons.Outlined.WaterDrop, Modifier.weight(1f))
                        }
                    }
                }
                if (batch != null) item(key = "batch") {
                    SectionHeading("茶仓推荐")
                    Spacer(Modifier.height(10.dp))
                    Surface(
                        shape = MaterialTheme.shapes.large, color = c.surface,
                        border = BorderStroke(1.dp, c.outlineVariant), modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            IconBadge(Icons.Outlined.Inventory2)
                            Column(Modifier.weight(1f)) {
                                Text(batch.optString("name"), style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                Text(batch.optString("meta"), style = MaterialTheme.typography.bodySmall, color = c.onSurfaceVariant)
                            }
                            FilledTonalButton(onClick = { send("invbrew", batch.optString("id")) },
                                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp)) { Text("冲泡") }
                        }
                    }
                }
                item(key = "tools") {
                    SectionHeading("常用工具")
                    Spacer(Modifier.height(10.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        quickTools.chunked(columns).forEach { group ->
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                group.forEach { tool -> ToolTile(tool, Modifier.weight(1f)) }
                                repeat(columns - group.size) { Spacer(Modifier.weight(1f)) }
                            }
                        }
                    }
                }
            }
        }
    }

    @Composable private fun SessionCards() {
        val sessions = sessionModel
        val c = MaterialTheme.colorScheme
        SectionHeading("进行中的茶席")
        Spacer(Modifier.height(10.dp))
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            for (i in 0 until sessions.length()) {
                val s = sessions.optJSONObject(i) ?: continue
                Surface(
                    onClick = { send("session", s.optString("id")) },
                    color = c.primaryContainer, shape = MaterialTheme.shapes.large,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        IconBadge(Icons.Outlined.Timer)
                        Column(Modifier.weight(1f)) {
                            Text(s.optString("name"), style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            Text(s.optString("status"), style = MaterialTheme.typography.bodySmall, color = c.onSurfaceVariant)
                        }
                        Text(s.optString("time"), style = MaterialTheme.typography.titleLarge, color = c.primary,
                            fontWeight = FontWeight.SemiBold)
                        Icon(Icons.Outlined.ChevronRight, "打开茶席", tint = c.primary)
                    }
                }
            }
        }

    }

    @Composable private fun SectionHeading(title: String, action: String? = null, onAction: () -> Unit = {}) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
            Text(title, style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.SemiBold), modifier = Modifier.weight(1f))
            if (action != null) {
                TextButton(onClick = onAction, contentPadding = PaddingValues(horizontal = 4.dp, vertical = 3.dp)) {
                    Text(action, style = MaterialTheme.typography.labelLarge)
                    Icon(Icons.Outlined.ChevronRight, null, Modifier.size(16.dp))
                }
            }
        }
    }

    @Composable private fun TeaFeature(pick: JSONObject, wide: Boolean) {
        val c = MaterialTheme.colorScheme
        Surface(
            color = c.surface, shape = MaterialTheme.shapes.extraLarge,
            border = BorderStroke(1.dp, c.outlineVariant), modifier = Modifier.fillMaxWidth()
        ) {
            if (wide) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    FeaturePhoto(pick, Modifier.weight(1f).height(238.dp))
                    FeatureDetails(pick, Modifier.weight(1f))
                }
            } else {
                Column {
                    FeaturePhoto(pick, Modifier.fillMaxWidth().height(190.dp))
                    FeatureDetails(pick, Modifier.fillMaxWidth())
                }
            }
        }
    }

    @Composable private fun FeaturePhoto(pick: JSONObject, modifier: Modifier) {
        val c = MaterialTheme.colorScheme
        val photoId = pick.optString("photo")
        val context = LocalContext.current
        val hasId = photoId.matches(Regex("tea[0-9]+"))
        val request = remember(photoId, context) {
            if (hasId) ImageRequest.Builder(context)
                .data("file:///android_asset/photos/" + photoId + ".jpg")
                .crossfade(true).build() else null
        }
        var loaded by remember(photoId) { mutableStateOf(false) }
        var failed by remember(photoId) { mutableStateOf(false) }
        Box(modifier.background(c.primaryContainer), contentAlignment = Alignment.Center) {
            if (request == null || failed || !loaded) {
                Icon(Icons.Outlined.LocalCafe, if (request == null || failed) "暂无茶叶照片" else null,
                    tint = c.primary.copy(alpha = .48f), modifier = Modifier.size(56.dp))
            }
            if (request != null) {
                AsyncImage(
                    model = request,
                    contentDescription = if (pick.optBoolean("example")) "同类参考照片" else pick.optString("name") + "照片",
                    modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop,
                    onSuccess = { loaded = true; failed = false }, onError = { failed = true; loaded = false }
                )
            }
            if (loaded && pick.optBoolean("example")) {
                Surface(color = Color(0xd9213128), shape = RoundedCornerShape(30),
                    modifier = Modifier.align(Alignment.BottomStart).padding(12.dp)) {
                    Text("同类参考图", color = Color.White, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 9.dp, vertical = 5.dp))
                }
            }
        }
    }

    @Composable private fun FeatureDetails(pick: JSONObject, modifier: Modifier) {
        val c = MaterialTheme.colorScheme
        Column(modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Text(pick.optString("name", "茶叶百科"), style = MaterialTheme.typography.headlineSmall.copy(
                fontFamily = FontFamily.Serif, fontWeight = FontWeight.SemiBold))
            Text(pick.optString("meta"), style = MaterialTheme.typography.bodySmall, color = c.onSurfaceVariant)
            if (pick.optString("flavor").isNotBlank()) {
                Text(pick.optString("flavor"), style = MaterialTheme.typography.bodyMedium, color = c.onSurface,
                    maxLines = 3, overflow = TextOverflow.Ellipsis)
            }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Button(onClick = { send("newbrew", pick.optString("id")) }, modifier = Modifier.weight(1f),
                    contentPadding = PaddingValues(horizontal = 9.dp, vertical = 11.dp)) {
                    Icon(Icons.Outlined.PlayArrow, null, Modifier.size(18.dp))
                    Spacer(Modifier.width(3.dp))
                    Text("开始冲泡")
                }
                OutlinedButton(onClick = { send("tea", pick.optString("id")) },
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 11.dp), border = BorderStroke(1.dp, c.outlineVariant)) {
                    Text("茶品详情")
                }
            }
        }
    }

    @Composable private fun IconBadge(icon: ImageVector) {
        val c = MaterialTheme.colorScheme
        Box(Modifier.size(42.dp).background(c.primaryContainer, RoundedCornerShape(14.dp)), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = c.primary, modifier = Modifier.size(22.dp))
        }
    }

    @Composable private fun Metric(value: String, label: String, icon: ImageVector, modifier: Modifier) {
        val c = MaterialTheme.colorScheme
        Column(modifier.padding(horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Icon(icon, null, tint = c.primary, modifier = Modifier.size(19.dp))
            Text(value, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold,
                color = c.onSurface, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(label, style = MaterialTheme.typography.bodySmall, color = c.onSurfaceVariant)
        }
    }

    @Composable private fun ToolTile(tool: QuickTool, modifier: Modifier) {
        val c = MaterialTheme.colorScheme
        Surface(
            onClick = { send("go", tool.target) }, modifier = modifier,
            color = c.surface, shape = MaterialTheme.shapes.large,
            border = BorderStroke(1.dp, c.outlineVariant)
        ) {
            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    IconBadge(tool.icon)
                    Spacer(Modifier.weight(1f))
                    Icon(Icons.Outlined.ChevronRight, null, tint = c.onSurfaceVariant, modifier = Modifier.size(18.dp))
                }
                Text(tool.label, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Medium,
                    maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

