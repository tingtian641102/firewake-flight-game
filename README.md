# FIREWAKE · 烈焰竞速

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/tingtian641102/firewake-flight-game/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/tingtian641102/firewake-flight-game/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

驾驶 07 号双发水上飞机，从高山湖泊飞过悬索桥与针叶林。三条计时赛道、三次救援任务和自由飞行共用同一个三维湖区。个人纪录和幽灵数据只保存在当前浏览器中。

## 开始

单文件发行版 Firewake.html 可用启用 WebGL 的桌面浏览器直接打开。源码版在本目录执行 `node serve.ts`，浏览器打开 http://localhost:3000 即可。需要 Node 22.18 或更新版本。游戏不请求外部资源。建议桌面 Chrome 横屏使用。浏览器限制本地纹理读取时，直接双击源码内 game/index.html 会改用程序生成的天空。

## 操作

- Enter 启动。W / S 爬升和俯冲，A / D 左右压坡度。也可用方向键或按住鼠标拖动。
- Q / E 减小和增大油门。Z / X 微调方向舵。G 收放起落架。C 循环切换追尾、驾驶舱、远景。
- 空格在竞速模式消耗能量加速。门心补给 24%，普通通过补给 9%。R 返回上一航点并罚时 5 秒。Esc 暂停。首次建议使用辅助飞行，熟悉后可在设置中切换手动操纵。
- 竞速初次挑战对照金牌配速，此后对照本人最快完赛轨迹。按顺序穿过所有航门，最快时间决定奖牌。注意观察右侧雷达，急弯前先松开加速。接近 360 km/h 应减油门。
- 救援时在水面上方 7 米内保持水平并按住空格汲水。瞄准圈变绿时按空格投水。进近跑道时保持机翼水平，速度低于 230 km/h，下降率小于 5.6 m/s，接地后按住空格刹车。

## 技术与验证

- 以 120 Hz 固定步长计算简化的升阻力、姿态响应、失速、地效、风、燃油及水载变化。游戏采用辅助稳定和竞速增压，并非经认证的飞行模拟器。机体多点采样地形，桥梁、塔楼等使用简化碰撞体，装饰树木不逐棵碰撞。
- 地形在渲染、降落、投水预测间共享。模型通过自定义截面、翼型与程序涂装构建。音乐、螺旋桨、风声、反馈音由 Web Audio 实时合成。
- `node verify.cjs` 用模拟控制输入验证六条航线、重试和加速，不需要安装依赖。实际显示帧率取决于设备、分辨率和硬件加速。
- `MAKEFUN_OUTPUT_DIR=out node main.ts` 生成 game、screenshots 和 dossier.json。四张 JPG 均直接由浏览器渲染并截图，精细画质，1280 × 800。截图由测试操纵器按实际物理步进至相应航段。未编辑或拼接。
- 本工程由 ChatGPT 开发，用户提供源码与人工整理的开发记录（非原始会话日志，无逐条时间戳/模型用量）；提交时如实附该人工记录，未冒充其他 agent 的开发记录。

## 许可

原创代码使用 MIT。标题画及天空纹理由图像生成工具为本作制作。Three.js r160 及各字体许可证位于 game/vendor 和 game/fonts。vendor/makefun-game.ts 取自本次 make.fun 官方工具包，保持原样。
