=== Hugh Games – Click to Play ===
Stable tag: 1.0.0
Requires at least: 6.0
Requires PHP: 7.4
License: GPL-2.0-or-later

Install the ZIP in Plugins → Add Plugin → Upload Plugin, activate, then add a Shortcode block to a post or page. Use one shortcode per block:

[hugh_game game="ten" lang="en" width="520"]
[hugh_game game="reaction" lang="zh" width="320"]
[hugh_game game="cps" lang="en" width="520" seconds="10"]

Game: ten (default), reaction, cps. Language: en (default), zh.
Maximum width: 520 (default), 320. Height: 300 pixels.
CPS only: 1, 5 (default), 10, 30, 60 seconds.

The site must allow plugin installation. The theme must call wp_footer().
Allow https://game.chcbz.net in your frame-src policy. Clear page caches after activating or deactivating.
Remove the shortcodes from your content when removing the plugin. No settings or database tables are created.

External service: pressing Play loads a game in a sandboxed iframe from https://game.chcbz.net. This makes a normal browser request including the visitor's IP address and browser headers. The iframe uses no cookies, analytics, microphone or local storage. No scores are returned to WordPress. Choosing the separate link opens the full site. No external request is made by the PHP plugin. Include this information in your site's privacy notice as appropriate.

在插件管理中上传 ZIP 并启用，向文章添加「短代码」区块，粘贴上面的示例。lang="zh" 为中文。每个区块使用一条短代码。
点击试玩才会从 game.chcbz.net 加载沙箱组件，浏览器会发出包含 IP 等正常网络信息的请求。组件不统计试玩，不使用 Cookie 或本地存储，成绩不回传 WordPress。外部链接可打开完整版。停用前请移除短代码。

Generator: https://game.chcbz.net/embed-games/
中文工具：https://game.chcbz.net/zh/embed-games/
