@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动本地游戏服务（支持原生 360 度鼠标锁定）...
python -c "import functools, http.server, socketserver, threading, urllib.parse, webbrowser; h=functools.partial(http.server.SimpleHTTPRequestHandler, directory='.'); s=socketserver.TCPServer(('127.0.0.1', 0), h); p=s.server_address[1]; u=f'http://127.0.0.1:{p}/'+urllib.parse.quote('雁鸣尸潮.html'); print('游戏地址:', u); print('游玩结束后直接关闭此窗口即可。'); threading.Timer(0.4, lambda: webbrowser.open(u)).start(); s.serve_forever()"
pause
