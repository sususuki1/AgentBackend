// src/MathPanoramaPage.tsx

import React, { useState, useRef, useEffect, useCallback } from 'react';
// 假设 MarkdownLatexRenderer 在 App.tsx 旁边
import MarkdownLatexRenderer from './MarkdownLatexRenderer';
// ---------------------------------
// 1. 数据定义
// ---------------------------------

// --- 应用长河 数据 ---
interface AppCard {
  id: string;
  title: string;
  content: string;
  image: string; 
  name: string// [!! 在这里添加 !!]
}
// [!! 数据部分保持不变，此处折叠以节省空间 !!]
// ... (所有 allApplicationCards, storyData, careerMapData, interviewData 数据都在这里)
const allApplicationCards: AppCard[] = [
  { id: 'app-1', image:'./cover/桥的优雅.jpg',name:'桥的优雅',title: '《桥的优雅——抛物线与悬链线之舞》', content: '你是否注意过许多现代桥梁的优雅弧度？例如旧金山金门大桥或武汉长江大桥，它们的主缆曲线并不是简单的圆弧，而是一条**悬链线**。悬链线的方程为\n\n$$\n\ny = a \\cosh \\left( \\frac{x}{a} \\right)\n\n$$\n\n它描述的是一条在重力作用下由柔软链条自然下垂形成的曲线。\n\n\n\n在设计悬索桥时，工程师通过高等数学中“极值原理”的思想推导出：当链条受均匀重力分布时，悬链线正是**张力最小、受力最均匀**的形状。换句话说，这条“数学曲线”是大自然自动给出的“最省力方案”。\n\n\n\n在施工时，工程师会根据桥的跨度、缆索材料、重力加速度等参数，利用积分计算缆索的长度、受力分布和桥塔高度，从而确保桥梁既美观又坚固。数学让桥梁不仅能“立得住”，还能“弯得优雅”。' },
  { id: 'app-2', image:'./cover/音乐的魅力.jpg',name:'音乐的魅力',title: '《音乐的秘密——傅里叶分析在音乐与通信中的应用》', content: '当我们听到一段音乐时，其实每一个音符都可以被分解成一系列不同频率的正弦波。这一思想源自法国数学家傅里叶提出的——**傅里叶级数**。\n\n$$\n\nf(x) = a_0 + \\sum_{n=1}^{\\infty} [a_n \\cos(nx) + b_n \\sin(nx)]\n\n$$\n\n\n\n在音乐录制和播放中，声音信号经过麦克风采样后，计算机会用傅里叶变换将复杂的波形“拆分”为多个频率分量。这使得工程师能够清晰地分析某个乐器的音色、降噪或修复失真部分。\n\n\n\n同样的数学思想也支撑了现代通信技术——从手机信号、Wi-Fi 到卫星通讯，信号都需要通过傅里叶变换来在**时域与频域**之间转换，实现压缩、传输与还原。傅里叶的“无穷和”让我们的世界听得见、看得清。' },
  { id: 'app-3', image:'./cover/球面的秘密.jpg',name:'球面的秘密',title: '《球面的秘密——地球定位与经纬线的微积分》', content: '你是否想过，导航软件是如何计算出两地之间的最短路径的？在地球这种近似球面的表面上，两点之间的最短路径并不是一条直线，而是一条**测地线**——球面上的“大圆弧”。\n\n\n\n利用高等数学中的**变分法**思想，我们可以推导出：最短路径满足“路径长度泛函取极值”的条件，这就是“最短路问题”的数学本质。\n\n其方程形式为：\n\n$$\n\n\\delta \\int_{A}^{B} ds = 0\n\n$$\n\n通过微积分计算，可以求得球面上两点间的最短弧长，并进而得到航线或导航路线。\n\n\n\n在GPS系统中，卫星定位不仅用到了球面几何，还依赖**多元微分方程**计算卫星与地面的相对位置误差。我们每一次打开地图、规划路线，背后都有微积分在悄悄运行。' },
  { id: 'app-4', image:'./cover/水中的光.jpg',name:'水中的光',title: '《水中的光——折射定律与最小作用量原理》', content: '当你将吸管插入水中时，会发现它“折”了一下。光的折射其实遵循一个惊人的数学规律——**费马最小时间原理**。\n\n它可以用高数的变分思想表示为：光线传播的路径，使得传播时间\n\n$$\n\nT = \\int_{A}^{B} \\frac{ds}{v(x)}\n\n$$\n\n取极小值。\n\n\n\n通过对这个积分求极值，可以推导出熟知的**斯涅尔定律**：\n\n$$\n\nn_1 \\sin \\theta_1 = n_2 \\sin \\theta_2\n\n$$\n\n这条定律不仅解释了为什么光在不同介质中会“折弯”，也为**光纤通信、透镜设计、甚至相机自动对焦**提供了数学基础。\n\n\n\n现代光学工程师利用高等数学中的微分方程与最优化方法，计算光路的最佳路径，从而制造出清晰的成像系统。数学让光找到最美的路径，也让世界变得更清晰。' },
  { id: 'app-5', image:'./cover/城市的曲线.jpg',name:'城市的曲线',title: '《城市天际线的曲线——抛物线在建筑中的优雅》', content: '许多著名建筑——如北京国家大剧院的穹顶、悉尼歌剧院的屋顶、上海东方体育中心的拱形结构——都离不开一个常见的高数曲线：**抛物线**。\n\n\n\n抛物线方程为\n\n$$\n\ny = ax^2 + bx + c\n\n$$\n\n它的一个特殊性质是：抛物线上的每一点到焦点和准线的距离相等。正因为这一点，**抛物线具有理想的聚焦特性**。\n\n\n\n建筑师利用这一特性设计了各种声学建筑——例如音乐厅、剧场的穹顶往往是抛物线形的，使得声音从舞台传出后能集中反射到观众区，带来清晰洪亮的听觉体验。\n\n在太阳能反射器中，抛物面还能把平行光线聚焦到一点，实现高效加热。\n\n\n\n数学不仅塑造了建筑的形，还决定了它的“声与光”。每一条优雅的弧线背后，都有微积分和几何的精确计算。' },
  { id: 'app-6', image:'./cover/从山路到自动驾驶.jpg',name:'从山路到自动驾驶',title: '《从山路到自动驾驶——导数与曲率的力量》', content: '当你开车行驶在蜿蜒山路上，汽车的方向盘其实在不停地执行“微积分”。**导数**不仅表示函数的斜率，也刻画了曲线的“变化趋势”。公路设计师在绘制山路或城市匝道时，会用到曲率（curvature）这个概念，它来自导数的延伸：\n\n$$\n\n\\kappa = \\frac{|y\'\'|}{(1 + (y\')^2)^{3/2}}\n\n$$\n\n曲率表示弯曲的“紧凑程度”。如果道路曲率太大，转弯半径太小，车辆容易发生侧滑；反之，曲率太小，路面就会占用太多土地。因此，道路和轨道交通设计中，工程师会根据车辆速度、摩擦力、安全角度，计算出合适的曲率变化率，使弯道“自然过渡”，乘客不感到突兀的离心力。\n\n同样的数学原理也在**自动驾驶算法**中反复出现。车辆控制模块需要根据实时摄像头画面计算道路曲率，从而预测行驶轨迹。这些运算背后，正是导数与曲率的计算——它让车知道“该往哪转、转多少才安全”。' },
  { id: 'app-7', image:'./cover/卫星轨迹的秘密.jpg',name:'卫星轨迹的秘密',title: '《卫星轨迹的秘密——微分方程的现实演绎》', content: '每一颗人造卫星都在围绕地球运动，而它的轨迹并不是简单的圆，而是由**微分方程**描述的椭圆。根据牛顿第二定律 $F = ma$ 与万有引力定律 $F = G\\frac{Mm}{r^2}$，我们得到轨道方程：\n\n$$\n\n\\frac{d^2 r}{dt^2} = - \\frac{GM}{r^2}\n\n$$\n\n求解这个二阶微分方程，就能得到轨道形状与速度分布。这些方程不仅控制卫星，还指导火箭发射、行星探测和太空垃圾回收。\n\n在气象学中，类似的微分方程还用于预测台风路径；在生物学中，它用来模拟病毒传播；在化学中，描述反应速率。\n\n微分方程就像自然的“语言”，只要找到正确的形式，就能预测天体的运行、流体的运动，甚至生命的演化——它把世界变成一场可计算的舞蹈。' },
  { id: 'app-8', image:'./cover/摄影防抖的秘密.jpg',name:'摄影防抖的秘密',title: '《泰勒展开与小角近似——摄影、防抖与工程近似的秘密》', content: '在许多工程和物理问题中，变量在某点附近变化很小，直接使用完整复杂的函数会导致计算与理解困难。**泰勒展开**把一个光滑函数在某点附近表示成多项式和余项：\n\n$$\n\nf(x) = f(a) + f\'(a)(x-a) + \\frac{f\'\'(a)}{2!}(x-a)^2 + \\cdots\n\n$$\n\n一个常用的低阶近似是“小角近似”——当角度 $\\theta$ 很小时，$\\sin\\theta \\approx \\theta, \\cos\\theta \\approx 1 - \\theta^2/2$。在相机防抖算法、陀螺仪信号处理、机械微小偏转建模中，工程师用一阶或二阶泰勒项将非线性系统线性化，简化滤波与控制器设计。举例：在手持相机的微小抖动补偿里，镜头偏转角度很小，利用 $\\sin \\theta \\approx \\theta$ 可以把旋转矩阵的非线性项线性化，从而用简单的线性滤波器实时估计并补偿抖动。泰勒展开在工程里常起到“把复杂问题变成可解近似”的桥梁作用。' },
  { id: 'app-9', image:'./cover/园林的设计巧思.jpg',name:'园林的设计巧思',title: '《定积分与土方量计算——工程挖填的精确量化》', content: '在道路施工、河道改造与园林土方工程中，需要衡量某段地形在挖除或填筑后的体积。若地形高度可由函数 $h(x)$ 描述，沿一段基线从 $a$ 到 $b$，截面体积常通过**定积分**计算：\n\n$$\n\nV = \\int_a^b A(x),dx\n\n$$\n\n其中 $A(x)$ 是横截面面积，简单情况下 $A(x)$ 可由若干函数表达式确定。通过对地表剖面函数积分，工程师可精确计算需要搬运的土方量、估算工程成本并优化平衡挖填以减少运输。实际上，现代土木测量将离散测量点曲面拟合为插值函数或样条，然后用数值积分（复化求积）得到体积。定积分把空间量（体积）与一维函数联系起来，是地形工程量化的数学基础。' },
  { id: 'app-10', image:'./cover/理想的排水.jpg',name:'理想的排水',title: '《梯度与方向导数——坡度、排水与最陡下坡方向》', content: '在地形、农业排水和城市降雨洪水管理中，水沿着地面“下滑”的方向决定了洪水路径与积水点。对于二维标高函数 $z = f(x,y)$，**梯度** $\\nabla f = (f_x, f_y)$ 指明函数上升最快的方向，而**方向导数**在给定方向上衡量变化率。实际意义是：水会沿着梯度的反方向（即最大下降方向）流动。工程师利用梯度场分析得到最可能的径流路径、设计沟渠与排水坡度，避免积水或侵蚀问题。城市规划与农田整治常用数字高程模型（DEM）计算每个网格点的梯度向量，形成流向图，进而做洪水模拟与排水系统布置。梯度把微分信息变成“方向感”，在地面管理与工程布置中极其常用。' },
  { id: 'app-11', image:'./cover/平稳的航行.jpg',name:'平稳的航行',title: '《二重积分与重心计算——材料分布与结构平衡》', content: '在平面薄板或截面分析中，求物体面积、质量中心（重心）与惯性矩，直接用到**二重积分**。例如平面薄板的重心坐标 $(\\bar{x},\\bar{y})$ 可表示为：\n\n$$\n\n\\bar{x} = \\frac{1}{A}\\iint_{D} x,dA,\\qquad \\bar{y} = \\frac{1}{A}\\iint_{D} y,dA\n\n$$\n\n这里 $A=\\iint_D dA$ 是面积。建筑结构设计、桥梁截面力学、船体稳定性计算都需要精确的重心与截面惯性矩以分析受力与弯曲行为。例如，当设计楼板或梁的截面时，偏心荷载会产生额外弯矩，重心位置的偏移直接影响设计安全系数。二重积分把复杂的平面分布量化成几个关键数值，从而支持工程安全评估。' },
  { id: 'app-12', image:'./cover/小河道可不简单.jpg',name:'小河道可不简单',title: '《散度与旋度在流体与通风中的角色》', content: '向量分析中的散度（div）和旋度（curl）是描述三维场（如速度场、电场、流速）的基本算子。对速度场 $\\mathbf{v}(x,y,z)$：散度 $\\nabla\\cdot \\mathbf{v}$ 表示体积膨胀或压缩率，旋度 $\\nabla\\times \\mathbf{v}$ 表示局部旋转或涡量。\n\n在暖通空调（HVAC）与建筑通风设计中，工程师用散度检测室内空气是否存在源/汇（例如排风、进风位置），用旋度分析是否会形成回流或涡旋区（导致通风死角或噪声）。在河道与风工程中，识别涡流区对于防止冲刷与结构疲劳非常重要。散度与旋度将向量场的局部性质数值化，是流体动力学与空气质量控制不可缺缺的数学工具。' },
  { id: 'app-13', image:'./cover/滤波器的诞生.jpg',name:'滤波器的诞生',title: '《级数与无穷和在数值逼近与电子滤波器中的应用》', content: '无限级数（如几何级数、幂级数）在工程计算中频繁出现，例如在信号处理里，某些滤波器的冲激响应可用幂级数表示，系统稳定性与收敛性由级数的和与收敛半径决定。几何级数 $$\\sum_{n=0}^\\infty ar^n = \\frac{a}{1-r} （当 (|r|<1)）$$在控制系统的反馈分析中常被用到，用来求解无穷次反馈累积效应。\n\n此外，数值方法（例如用幂级数近似函数）在工程计算边界条件困难时提供可行表达。级数的收敛性判断直接关系到工程模型是否能被稳定逼近，工程师在设计时会关注误差项与截断项的估计，以保证实际解的可靠性。' },
  { id: 'app-14', image:'./cover/地球如何投影.jpg',name:'地球如何投影',title: '《雅可比行列式与坐标变换——地图投影与图像变形的数学》', content: '在做坐标变换（例如从经纬度到平面地图投影，或在图像处理里做扭曲变换）时，雅可比行列式 $$J = \\det\\left(\\frac{\\partial(x,y)}{\\partial(u,v)}\\right)$$ 描述了变换在局部的面积伸缩因子。地图投影将地球表面的面积映射到平面时，不同投影会在尺度或角度上产生变形，雅可比行列式给出每一点局部的面积误差；在图像纹理映射与计算机图形学中，判定变换是否保形、是否倒置也常依赖雅可比符号与大小。工程师与设计师用雅可比分析变换后的面积保真度与密度变化，从而选择适当的投影或做补偿校正。' },
  { id: 'app-15', image:'./cover/神奇的交流电机.jpg',name:'神奇的交流电机',title: '《复数与相量在交流电路中的简洁计算》', content: '在交流电路（AC）分析中，电压与电流随时间做正弦变化。把正弦信号表示为复数相量（phasor）能把微分运算变成代数运算：若 $v(t)=V_m\\cos(\\omega t+\\phi)$，可用复表示 $\\tilde V = V_m e^{i\\phi}$。电路中的阻抗 $Z$ （电阻 + 电抗）乘以相量表示 $\\tilde V = Z \\tilde I$，微分方程 $L\\frac{dI}{dt}$ 和 $C\\frac{dV}{dt}$ 在频域下变为 $i\\omega L$ 与 $\\frac{1}{i\\omega C}$。\n\n工程师用复数运算快速分析谐振、相位差与功率因数，把频域分析变得简洁高效。交流电机、变压器和滤波器设计中，复数方法是标准做法，既省时又直观地表征相位与幅值关系。' },
  { id: 'app-16', image:'./cover/迷人的拉普拉斯变换.jpg',name:'迷人的拉普拉斯变换',title: '《拉普拉斯变换在系统响应与控制中的应用》', content: '拉普拉斯变换把时间域的微分方程变换为复频域的代数方程：若 $y(t)$ 的拉普拉斯变换为 $Y(s)$，微分变为乘以 $s$。控制工程与信号处理常用它来求系统的传递函数 $G(s)$、分析系统稳定性（极点位置）与响应特性（阶跃响应、冲激响应）。例如，简单的二阶系统 $$\\ddot y + 2\\zeta\\omega_n\\dot y + \\omega_n^2 y = k u(t)$$ 在 $s$-域的传递函数能直接显示阻尼比 ($\\zeta$) 与自然频率 ($\\omega_n$) 对系统的影响，工程师据此设计 PID 控制器与滤波器。拉普拉斯变换把时间行为的复杂耦合变为频域的直观极点零点结构，便于工程设计与稳定性判断。' },
  { id: 'app-17', image:'./cover/万能的牛顿迭代法.jpg',name:'万能的牛顿迭代法',title: '《牛顿迭代法与快速求根——工程中的数值求解利器》', content: '许多工程问题最终需要求解非线性方程（例如材料本构关系、载荷-变形方程、气动阻力与速度关系），显式解析解通常不存在。**牛顿法**等迭代法通过序列逼近快速求根：若要解 $f(x)=0$，牛顿法迭代公式为\n\n$$\n\nx_{n+1} = x_n - \\frac{f(x_n)}{f\'(x_n)}.\n\n$$\n\n在工程仿真（有限元中的非线性求解、流体力学中的非线性方程求根）以及计算机视觉的几何校正中，牛顿法常被用来实现高效收敛。关键在于：收敛速度快（局部二阶收敛），但需要良好的初值与导数信息。数值迭代方法把抽象方程变为可计算步骤，是工程计算平台不可或缺的基础工具。' },
  { id: 'app-19', image:'./cover/旋转曲面的美学.jpg',name:'旋转曲面的美学',title: '《旋转曲面的美学——酒杯与抛物面反射器》', content: '在高等数学中，我们学习过**旋转曲面**，它是由一条平面曲线绕某一轴旋转而成的曲面。假设平面曲线为 $ y = f(x) $，它绕 $x$-轴旋转所生成的曲面面积可表示为：\n\n$$\n\nS = 2\\pi \\int_a^b y \\sqrt{1 + \\left(\\frac{dy}{dx}\\right)^2} , dx\n\n$$\n\n这种看似抽象的积分公式，在现实中却有着惊人的应用。高脚酒杯、卫星天线、甚至化妆镜的凹面设计，都依赖于这一数学原理。\n\n例如，**抛物面反射器**的母线是抛物线 $ y^2 = 4ax $。这种形状可以保证所有与轴平行的光线经过反射后会聚于焦点。这一特性正是卫星天线、探照灯反射碗以及太阳能聚光镜设计的核心。' },
  { id: 'app-20', image:'./cover/又堵车了.jpg',name:'又堵车了',title: '《微分方程与城市交通流》', content: '高数中的**常微分方程**不仅是描述自然界变化的重要工具，也在城市工程中发挥着重要作用。假设一段道路上车辆密度为 $ \\rho(x, t) $，流速为 $ v(x, t) $，则交通流可由连续性方程描述：\n\n$$\n\n\\frac{\\partial \\rho}{\\partial t} + \\frac{\\partial (\\rho v)}{\\partial x} = 0\n\n$$\n\n这其实就是一类**一阶偏微分方程**。\n\n交通管理系统利用这个模型模拟道路拥堵、红绿灯优化和车流预测。例如，设计智慧信号灯时，通过微分方程模型可以预测在不同放行时段下车流的变化趋势，从而减少排队等待时间。' },
  { id: 'app-21', image:'./cover/让CT扫一下.jpg',name:'让CT扫一下',title: '《极限思想在医学中的应用——CT成像原理》', content: 'CT（计算机断层扫描）背后的数学基础正是高数中反复出现的“极限与积分”思想。\n\n在CT扫描中，机器会从多个角度获取人体某一层的X射线投影数据，这些数据其实是一个积分：\n\n$$\n\nP(\\theta, t) = \\int f(x, y) , \\delta(x\\cos\\theta + y\\sin\\theta - t) , dxdy\n\n$$\n\n其中 $ f(x, y) $ 表示该层的密度函数，$ P(\\theta, t) $ 是沿角度 $\\theta$ 的投影。通过不断收集这些积分数据并利用**反投影算法（Radon变换的逆变换）**，计算机就能重建出清晰的二维切片图像。\n\n也就是说，CT图像的清晰程度，来源于**极限与积分运算的精度**——这正是高等数学在医学成像领域的现实体现。' },
  { id: 'app-22', image:'./cover/有导航不会错.jpg',name:'有导航不会错',title: '《泰勒展开与手机导航定位》', content: '我们常在高数中学习函数的泰勒展开式：\n\n$$\n\nf(x) \\approx f(a) + f\'(a)(x - a) + \\frac{f\'\'(a)}{2!}(x - a)^2 + \\cdots\n\n$$\n\n在**GPS导航系统**中，这一近似思想至关重要。\n\n卫星信号传输时间与位置的关系是一个非线性方程，求解用户位置时无法直接解析得到。导航系统便利用泰勒展开，将非线性方程在上一次估计位置附近展开并线性化，从而使用迭代方法逐步逼近真实坐标。\n\n可以说，每一次导航的实时更新，都是泰勒公式在工作——它让我们从“估计”走向“精准”。' },
  { id: 'app-23', image:'./cover/罗马万神殿的巧思.jpg',name:'罗马万神殿的巧思',title: '《二重积分与建筑穹顶设计》', content: '在高数中，**二重积分**用于计算曲面下的体积。假设穹顶的高度为 $ z = f(x, y) $，则穹顶的总体积为：\n\n$$\n\nV = \\iint_D f(x, y) , dxdy\n\n$$\n\n这并不仅是一个课堂上的公式。建筑师在设计**穹顶、天幕和拱形屋顶**时，会利用二重积分模型来计算体积与受力分布。例如，在罗马的万神殿或现代的球形天文馆设计中，通过对函数 $ f(x, y) $ 的积分分析，可以在确保美学对称的同时，实现最优的材料利用率与稳定性。' },
  { id: 'app-24', image:'./cover/让无人机来吧.jpg',name:'让无人机来吧',title: '《梯度与地形——导航地图的“坡度”计算》', content: '我们常见的地图导航系统会显示某地的**坡度**或**爬升难度**，其实这正是**梯度（gradient）**的直接应用。\n\n若地形高度由函数 $ h(x, y) $ 表示，则某点处的梯度为：\n\n$$\n\n\\nabla h = \\left( \\frac{\\partial h}{\\partial x}, \\frac{\\partial h}{\\partial y} \\right)\n\n$$\n\n梯度的方向表示地形上升最快的方向，其模长表示上升的快慢。\n\n在地理信息系统（GIS）和无人机地形绘制中，程序会通过数值微分计算大量网格点的梯度，进而绘制等高线图或三维地形模型。\n\n所以，当你在导航软件上看到“此路坡度为 7°”时，其背后正是微积分的计算结果。' },
  { id: 'app-25', image:'./cover/宏伟的高迪圣家堂.jpg',name:'宏伟的高迪圣家堂',title: '《曲率的力量——桥梁拱形的稳定之美》', content: '在高等数学中，我们学习了**曲率（curvature）**的定义：它刻画曲线弯曲的程度。对于平面曲线 $ y = f(x) $，曲率公式为：\n\n$$\n\n\\kappa = \\frac{|f\'\'(x)|}{\\left[1 + (f\'(x))^2 \\right]^{3/2}}\n\n$$\n\n这看似抽象的符号，却直接影响着桥梁与拱门的安全与美感。\n\n在桥梁工程中，设计者会通过控制拱形结构的曲率分布，让受力更加均匀。理想的**悬链线拱桥（catenary arch）**的形状其实来源于链条在重力下的形状 $ y = a \\cosh{\\frac{x}{a}} $，这种形状能使拱桥的压力沿拱线传递而非产生额外弯矩。\n\n西班牙建筑师高迪（Antoni Gaudí）在设计圣家堂时，甚至使用倒挂链条模型——用物理方式“求出”数学曲率的最优形态。' },
  { id: 'app-26', image:'./cover/那些悦耳的音符.jpg',name:'那些悦耳的音符',title: '《傅里叶级数与音乐还原》', content: '当我们在高数中学习**傅里叶级数**时，看到这样一个公式：\n\n$$\n\nf(x) = a_0 + \\sum_{n=1}^{\\infty} \\left[a_n \\cos(nx) + b_n \\sin(nx)\\right]\n\n$$\n\n它告诉我们，任何周期函数都能分解为无数个正弦波的叠加。\n\n在音频工程中，这正是声音分析与还原的核心。例如，吉他弹出的一个音符，看似单纯，但其实是多个不同频率的波叠加而成。通过傅里叶分解，音频软件能够识别出各个谐波分量，从而实现**音质修复、降噪、甚至乐器模拟**。\n\n换句话说，每一段美妙的音乐，都藏着数学的节奏。' },
  { id: 'app-27', image:'./cover/拔地参天哈利法.jpg',name:'拔地参天哈利法',title: '《重心与稳定——摩天大楼不倒的数学秘诀》', content: '在物理与数学中，**重心（centroid）**的概念源于高数的积分思想。\n\n对于一个平面图形 $ D $，其重心坐标为：\n\n$$\n\n\\bar{x} = \\frac{\\iint_D x f(x,y),dxdy}{\\iint_D f(x,y),dxdy}, \\quad\n\n\\bar{y} = \\frac{\\iint_D y f(x,y),dxdy}{\\iint_D f(x,y),dxdy}\n\n$$\n\n建筑师利用这一原理来确保结构稳定。例如，在**台北101**、**迪拜哈利法塔**等超高层建筑中，设计师通过积分模型精确计算整体重心位置，使建筑在强风或地震作用下依然保持平衡。\n\n甚至，塔顶的**调谐质量阻尼器（TMD）**设计也依赖于重心与动力学积分的数学分析，让建筑“随风而舞”而非“随风而倒”。' },
  { id: 'app-28', image:'./cover/无人驾驶背后的秘密.jpg',name:'无人驾驶背后的秘密',title: '《最优化思想在物流路径规划中的应用》', content: '高等数学中的**极值问题**与**拉格朗日乘子法**不仅是计算题，更是现实世界中“最优决策”的核心工具。\n\n假设需要在约束条件 $ g(x, y) = 0 $ 下使目标函数 $ f(x, y) $ 取得极值，我们构造拉格朗日函数：\n\n$$\n\nL(x, y, \\lambda) = f(x, y) + \\lambda g(x, y)\n\n$$\n\n并解方程组 $\\nabla \\L = 0$。\n\n这正是现代物流与无人驾驶中的核心算法思想。例如，**外卖配送路线优化**问题，就是在时间、距离与交通约束下寻找最短路径。许多调度算法（如 Dijkstra、A*、线性规划模型）本质上都源自高数中的**多元优化与约束条件求解**思想。' },
  { id: 'app-29', image:'./cover/人体的心跳节律.jpg',name:'人体的心跳节律',title: '《微分方程与人体心跳节律》', content: '在生物医学中，心脏电活动可被数学建模为一组非线性微分方程。\n\n例如，简化的**FitzHugh–Nagumo模型**用于描述神经与心肌的放电现象：\n\n$$\n\n\\begin{cases}\n\n\\frac{dv}{dt} = v - \\frac{v^3}{3} - w + I \\\n\n\\frac{dw}{dt} = 0.08(v + 0.7 - 0.8w)\n\n\\end{cases}\n\n$$\n\n其中 $v$ 表示膜电位，$w$ 表示恢复变量。\n\n通过求解这组方程，可以模拟心脏的节律变化、异常兴奋与早搏等情况。医学研究者正是利用高等数学中的**微分方程稳定性分析**，来辅助设计心律调节器（起搏器）的算法，实现对心律失常的早期干预。' },
  { id: 'app-30', image:'./cover/教堂的光照设计.jpg',name:'教堂的光照设计',title: '《积分与光照设计——建筑中的“光的数学”》', content: '建筑照明设计需要精确地计算光照在表面上的分布，这背后是高数中的积分思想。\n\n若光源强度为 $ I(\\theta, \\phi) $，表面反射率为 $ R(x, y) $，则某点接收到的光通量可近似表示为：\n\n$$\n\nE(x, y) = \\iint_{\\Omega} I(\\theta, \\phi) R(x, y) \\cos\\theta , d\\Omega\n\n$$\n\n这其实是一个**球面积分**。\n\n建筑设计师利用它来确定自然光的入射角与人工光的布局，例如博物馆、教堂或美术馆的光照设计。通过积分计算光通量分布，可以在减少能耗的同时，营造最柔和、均匀的视觉体验。\n\n在数学的光芒下，建筑的“光影”才真正有了灵魂。' },
  { id: 'app-31', image:'./cover/灵活的躲避障碍.jpg',name:'灵活的躲避障碍',title: '《向量分析与无人机路径控制》', content: '无人机在飞行过程中，既要保持稳定姿态，又要精确控制航线，其背后是典型的**向量分析与微分运算**问题。\n\n设无人机在空间中的位置为 $ \\mathbf{r}(t) = (x(t), y(t), z(t)) $，则其速度与加速度向量分别为：\n\n$$\n\n\\mathbf{v}(t) = \\frac{d\\mathbf{r}}{dt}, \\quad \\mathbf{a}(t) = \\frac{d^2\\mathbf{r}}{dt^2}\n$$\n\n在风力、重力和推力等多种力作用下，无人机的受力方程可写为：\n\n$$\n\nm\\mathbf{a}(t) = \\mathbf{F}*{thrust} + \\mathbf{F}*{wind} + \\mathbf{F}_{gravity}\n\n$$\n\n控制系统利用向量微积分实时求解这类方程，以确保无人机按预定航线飞行并稳定悬停。\n\n此外，路径规划算法中常用**梯度场（gradient field）**方法，通过计算势函数的梯度方向来避障和寻找最优路径。这正是高等数学中向量场知识的直接应用。' },
  { id: 'app-32', image:'./cover/明天下雨吗.jpg',name:'明天下雨吗',title: '《偏导与天气预报模型》', content: '天气预报其实就是一场巨大的偏微分方程运算。气象模型中，风速、温度、气压等量都依赖于时间和空间变量，它们满足**流体力学方程组（Navier–Stokes方程）**：\n\n$$\n\\rho \\left( \\frac{\\partial \\mathbf{v}}{\\partial t} + (\\mathbf{v}\\cdot\\nabla)\\mathbf{v} \\right) = -\\nabla p + \\mu \\nabla^2 \\mathbf{v} + \\rho \\mathbf{g}\n$$\n\n这些方程的每一项都包含偏导数，描述空气的流动、旋转与扩散。\n\n气象超级计算机会将地球大气分成无数网格，在每个网格上用有限差分法近似求解偏导，从而预测几小时或几天后的天气变化。\n\n所以，当你看手机上的“明天有雨”预报时，背后其实是成千上万个偏导数在并行计算。' },
  { id: 'app-33', image:'./cover/上瘾的VR眼镜.jpg',name:'上瘾的VR眼镜',title: '《矩阵与三维图像渲染》', content: '在计算机图形学中，三维物体的旋转、平移、缩放都依赖于矩阵运算。\n\n例如，一个点 $ P(x, y, z) $ 绕 $z$-轴旋转角度 $ \\theta $ 后的新坐标为：\n\n$$\n\n\\begin{bmatrix}\n\nx\' \\\ y\' \\\ z\'\n\n\\end{bmatrix}\n\n=\n\n\\begin{bmatrix}\n\n\\cos\\theta & -\\sin\\theta & 0 \\\n\n\\sin\\theta & \\cos\\theta & 0 \\\n\n0 & 0 & 1\n\n\\end{bmatrix}\n\n\\begin{bmatrix}\n\nx \\\ y \\\ z\n\n\\end{bmatrix}\n\n$$\n\n这正是**线性代数**与高数结合的典范。\n\n在动画电影、游戏、虚拟现实（VR）中，渲染引擎每一帧都需要对数百万个点进行矩阵运算，完成空间变换与透视投影。\n\n可以说，屏幕上每一个逼真的3D画面，都来自高数中那一串矩阵的乘法。' },
  { id: 'app-34', image:'./cover/法拉第与电磁感应.jpg',name:'法拉第与电磁感应',title: '《曲面积分与电磁感应》', content: '高等数学中的曲面积分公式：\n\n$$\n\n\\iint_S \\mathbf{F} \\cdot d\\mathbf{S}\n\n$$\n\n描述了向量场在曲面上的通量。在物理学中，这一概念是**麦克斯韦电磁理论**的核心。\n\n例如，法拉第电磁感应定律指出：穿过闭合线圈的磁通量变化会产生感应电动势：\n\n$$\n\n\\mathcal{E} = - \\frac{d}{dt} \\iint_S \\mathbf{B} \\cdot d\\mathbf{S}\n\n$$\n\n发电机、变压器的工作原理正是基于这一数学表达。\n\n当线圈旋转时，磁通量随时间变化，产生电流——这就是数学转化为能量的过程。高数中的一个“曲面积分”，让人类掌握了电能的来源。' },
  { id: 'app-35', image:'./cover/潜水艇来喽.jpg',name:'潜水艇来喽',title: '《重积分与流体体积测量》', content: '在工程设计中，我们常需要计算不规则容器的容积，比如油罐、水坝或潜艇壳体。这时高数中的**重积分**就登场了。\n\n若容器的形状可表示为 $ z = f(x, y) $，则容积为：\n\n$$\n\nV = \\iint_D f(x, y) , dxdy\n\n$$\n\n而若液面高度随时间变化 $ z = f(x, y, t) $，则可用**三重积分**求出任意时刻的流体体积：\n\n$$\n\nV(t) = \\iiint_\\Omega \\rho(x, y, z, t) , dxdydz\n\n$$\n\n这在**水利工程**与**航空燃油系统**中尤为重要。例如，在水坝设计中，工程师会用重积分模型计算水压分布，以确定坝体厚度与结构强度，使之既安全又经济。' },
  { id: 'app-36', image:'./cover/飞驰人生.jpg',name:'飞驰人生',title: '《微分几何与汽车外形设计》', content: '汽车的流线型外观并非仅靠审美决定，而是由**微分几何**塑造的。\n\n微分几何研究曲面上的曲率、法向量与切平面。例如，曲面的**平均曲率**为：\n\n$$\n\nH = \\frac{1}{2}\\left(\\frac{1}{R_1} + \\frac{1}{R_2}\\right)\n\n$$\n\n其中 $ R_1, R_2 $ 是主曲率半径。\n\n空气动力学要求车身表面曲率平滑变化，以减小阻力并防止空气分离。工程师利用微分几何算法调整曲面参数，确保曲率连续（称为 **G² 连续性**）。\n\n从保时捷的圆润车头到特斯拉的低阻线条，每一处流畅的弧度，都是数学计算的结果。' },
  { id: 'app-37', image:'./cover/你好AI.jpg',name:'你好AI',title: '《偏导与人工智能——反向传播的数学之心》', content: '在人工智能的核心算法——神经网络中，**偏导数**是学习的灵魂。\n\n每一层的参数都通过“反向传播（Backpropagation）”更新，其核心计算就是链式法则：\n\n$$\n\n\\frac{\\partial L}{\\partial w_i} = \\frac{\\partial L}{\\partial y} \\cdot \\frac{\\partial y}{\\partial x} \\cdot \\frac{\\partial x}{\\partial w_i}\n\n$$\n\n其中 $L$ 是损失函数，$w_i$ 是权重。\n\n高等数学中的偏导与复合函数求导思想，正是深度学习算法中“梯度下降”优化的数学基础。\n\n当AI在识别图像、生成语音或翻译语言时，它实际上在不停地进行数百万次偏导数运算，寻找最小误差点。\n\n也就是说，每一次机器“变聪明”的过程，都是数学在悄悄求导。' },
  { id: 'app-38', image:'./cover/卫星是如何测绘的.jpg',name:'卫星是如何测绘的',title: '《多重积分与地球体积估算》', content: '地球并不是一个完美的球体，而是略扁的椭球体。要估算地球的体积，就要用到**三重积分**。\n\n若地球的椭球模型为：\n\n$$\n\n\\frac{x^2}{a^2} + \\frac{y^2}{a^2} + \\frac{z^2}{b^2} = 1\n\n$$\n\n则其体积为：\n\n$$\n\nV = \\iiint_\\Omega dxdydz = \\frac{4}{3}\\pi a^2 b\n\n$$\n\n其中 $a$ 是赤道半径，$b$ 是极半径。\n\n现代地球物理学中，卫星测绘会将地球划分为上千万个小体元，对每个体元进行积分求和，以获得更精确的体积、重力分布和地壳厚度模型。\n\n高数的积分思想，让人类第一次真正“量出了地球”。' },
  { id: 'app-39', image:'./cover/悬浮列车真的来了.jpg',name:'悬浮列车真的来了',title: '《线积分与磁悬浮列车的电磁轨道设计》', content: '高数中的**线积分**常写作：\n\n$$\n\n\\int_C \\mathbf{F} \\cdot d\\mathbf{r}\n\n$$\n\n它表示力场沿曲线的总功。在磁悬浮列车中，这个数学概念成为现实。\n\n列车运行时，磁场线围绕导轨形成封闭回路。电磁力在空间路径上的分布，正是通过对磁场 $\\mathbf{B}$ 的线积分计算获得：\n\n$$\n\n\\oint_C \\mathbf{B} \\cdot d\\mathbf{l} = \\mu_0 I\n\n$$\n\n这就是**安培环路定理**，也是磁悬浮系统的物理基础。\n\n工程师通过数值线积分优化导轨线圈的电流分布，实现稳定悬浮与高速推进。\n\n换句话说，列车悬在空中飞驰的那一刻，其“轨迹”正是数学的线积分曲线。' },
  { id: 'app-40', image:'./cover/可怕的病毒.jpg',name:'可怕的病毒',title: '《微分方程与传染病传播模型》', content: '疫情期间，很多人第一次听说“数学模型预测感染人数”，其实它的核心就是微分方程。\n\n经典的 **SIR 模型** 将人群分为易感者 $S$、感染者 $I$、恢复者 $R$，其演化过程满足：\n\n$$\n\n\\begin{cases}\n\n\\frac{dS}{dt} = -\\beta SI \\\n\n\\frac{dI}{dt} = \\beta SI - \\gamma I \\\n\n\\frac{dR}{dt} = \\gamma I\n\n\\end{cases}\n\n$$\n\n其中 $ \\beta $ 是传播率，$ \\gamma $ 是恢复率。\n\n通过求解这些方程，可以预测疫情的峰值时间、拐点与最终感染比例。\n\n数学家用这种模型帮助政府制定防疫策略，控制疾病传播。\n\n从黑死病到新冠病毒，高等数学中的微分方程，始终在守护人类的生命线。' },
  { id: 'app-41', image:'./cover/无人驾驶看世界.jpg',name:'无人驾驶看世界',title: '《重积分与无人驾驶的激光雷达成像》', content: '无人驾驶汽车使用 **LiDAR（激光雷达）** 获取环境的三维数据。\n\n激光扫描仪在空间中发射光束，记录反射时间与角度，从而计算出空间点云密度分布函数 $\\rho(x, y, z)$。\n\n环境模型的总体积或反射强度可用三重积分表示：\n\n$$\n\nI = \\iiint_\\Omega \\rho(x, y, z) , dxdydz\n\n$$\n\n计算机通过实时积分这些点云数据，生成三维道路与障碍物模型。\n\n这正是高数在最前沿技术中的体现——数学不仅在“看世界”，更在“理解世界”。' },
  { id: 'app-42', image:'./cover/黑夜白昼.jpg',name:'黑夜白昼',title: '《偏微分方程与图像去噪》', content: '在图像处理领域，模糊与噪声是常见问题。解决这些问题的数学工具，正是**偏微分方程（PDE）**。\n\n经典的 **热传导方程**：\n\n$$\n\n\\frac{\\partial u}{\\partial t} = \\alpha \\nabla^2 u\n\n$$\n\n可以用于图像平滑。\n\n其中 $ u(x, y, t) $ 表示图像像素值随时间的变化，$\\nabla^2 u$ 是拉普拉斯算子，用来衡量像素灰度的空间变化。\n\n算法通过“让图像像热量一样扩散”，逐渐去除噪声而保持边缘清晰。\n\n如今，从 Photoshop 的“模糊修复”到手机相机的夜景模式，背后都藏着偏微分方程的力量。' },
];

// --- 人文故事 数据 ---
interface Story {
  id: string;
  year: string;
  title: string;
  content: string;
  name: string
  image: string; // [!! 在这里添加 !!] (用于存放肖像图片路径)
}
const storyData = [
  {
    id: 'story-1',
    year: '1637',
    image: './people/笛卡尔.jpg',
    name: '笛卡尔(René Descartes)',
    title: 'René Descartes：解析几何把代数和几何“拉到一张纸”上',
    content: '笛卡尔在 1637 年的《几何学》（La Géométrie）里提出把几何问题转为代数方程来处理的思想：把直线、曲线用坐标与方程表示，从此“点、线、面”可以用多项式来操纵。学生常常觉得几何和代数是两门独立的科目，笛卡尔做的事像搭了一座桥——直观的图形可以被代数规则精确计算，反过来代数问题也可以用图形直观化。这一思想是后续微积分、解析力学甚至现代计算机图形学的基础。\n\n有趣的细节：笛卡尔同时是哲学家，他把数学的明晰性看作哲学怀疑论的武器——“我思故我在”的作者用同样的求明确的精神去重构数学表达。'
  },
  {
    id: 'story-2',
    year: '1687',
    image: './people/牛顿-莱布尼兹.jpg',
    name: '牛顿(Newton) vs 莱布尼茨(Leibniz)',
    title: '牛顿 vs 莱布尼茨：微积分的世纪争论',
    content: '牛顿在 1687 年的《自然哲学的数学原理》之后以“流数法”处理变化率问题；莱布尼茨在同一时期独立发展了微积分的符号体系（$d$、$∫$），更便于推广与计算。两人各自的优先权争论一路从学术争执演变为国别之争（英格兰与大陆科学圈），影响了后世数学传播：牛顿派在英国长期使用几何式表述，欧洲大陆则广泛采用莱布尼茨的符号与方法，从而推动了解题技巧的发展。\n\n故事感：可以把这场争论做成“传记对话”——两位思想巨人在不同文化与工具下，分别用不同的语言去描述同一类问题，最终合力把“变化的数学”变成可被工程、天文学广泛使用的工具。\n\n关联知识点：微分与积分基本概念、符号的重要性（$d、∫$）、牛顿的物理直觉与莱布尼茨的算术体系、初等微积分的证明思想（基本定理的历史语境）。'
  },
  {
    id: 'story-3',
    year: '1748',
    image: './people/欧拉.jpg',
    name: '欧拉(Leonhard Euler)',
    title: 'Leonhard Euler：把数学公式写成优雅歌词的人',
    content: '欧拉几乎涉猎数学的所有分支：函数、图论（早期）、复变、数论、微分方程……他的名言“数学是发现上帝语言的艺术”反映出他对公式美感的追求。欧拉把许多散在的观念统一成便于使用的符号和公式（例如 ($e^{i\\pi}+1=0$) 的美学示例），并系统化了函数与解析方法，使得“把问题交给公式”成为可能。\n\n实际应用上，欧拉的方法把抽象微分方程工具化，为工程、力学、振动分析提供了解题套路；他大量的记号和技巧仍然在高等数学与工程数学课上被沿用。\n\n关联知识点：级数与解析函数、常微分方程、复数表示、数学符号与建模（课程中可做欧拉公式的直观证明与应用案例）。'
  },
  {
    id: 'story-4',
    year: '1801',
    image: './people/高斯.jpg',
    name: '高斯(Carl Friedrich Gauss)',
    title: 'Carl Friedrich Gauss：“数学王子”的精确与广度',
    content: '高斯在《算术研究》（Disquisitiones Arithmeticae, 1801）中奠定了现代数论的体系化写法：模运算、二次互反律、素数分布的结构性观点。他追求极致精确——无论是在测地学、天文学（轨道计算）、还是复数与高斯曲率的研究中，都展示了把抽象理论用于具体测量与预测的能力。高斯的工作表明，高等数学既可以是纯粹的结构美学，也是解决实际测量、误差分析与工程问题的利器。\n\n趣味点：高斯小时候据说用“高效算法”在很短时间内把一大堆数相加，显示出他对数学直觉与计算技巧的天赋——这也很适合做成卡片的“童年轶事”音频段落。\n\n关联知识点：复数与几何（复平面）、误差理论与最小二乘法、数论（模、二次互反律）、多变量微分几何（曲率的思想可延伸到更高年级）。'
  },
  {
    id: 'story-5',
    year: '1820s',
    image: './people/傅里叶.jpg',
    name: '傅里叶(Joseph Fourier)',
    title: 'Joseph Fourier：从热流到频率的交响曲',
    content: '在拿破仑远征埃及时，傅里叶身处炙热的沙漠，他对“热是如何流动的”产生了浓厚兴趣。回国后，他在研究热传导方程时，提出了一个惊世骇俗的想法：任何复杂的函数都可以被分解成一组正弦和余弦的叠加。\n\n这一观点在当时被许多数学家质疑，因为他们无法接受用“波”的方式去表达任意曲线。但傅里叶坚信“自然界中一切变化都是周期叠加的结果”。\n\n他的理论后来不仅成为现代信号处理、声学和量子物理的基石，还让人们第一次真正理解到：混乱的现象之下，隐藏着可分解、可重构的秩序。\n\n傅里叶是那种能“听见方程的声音”的人——他让热的流动、光的传播、音的震动，都化作一场数学的交响。'
  },
  {
    id: 'story-6',
    year: '1822',
    image: './people/傅里叶.jpg',
    name: '傅里叶(Joseph Fourier)',
    title: 'Joseph Fourier：把“热”变成“波”的人',
    content: '傅里叶研究的起点并不是抽象方程，而是一个具体问题——**热是如何在金属棒中传播的？**\n\n他发现，如果要描述温度随时间和空间的变化，就必须求解一个偏微分方程。为了得到解，他大胆提出：**任意函数都可以写成一系列正弦、余弦波的叠加。**\n\n当时的数学界炸了锅。拉格朗日和柯西认为傅里叶疯了——“怎么能用光滑的三角函数去拼凑出有棱角的曲线？”\n\n傅里叶坚持己见，他相信自然界的一切变化都可以分解成波动。后来事实证明他是对的——无论是声波、光波还是电磁波，都能被这种“傅里叶级数”精确刻画。\n\n如今我们学习的**傅里叶展开、正交函数、周期函数分解**，正是从他对“热”的思考中诞生的。\n\n\n\n> 这是一种思想的飞跃：把“混乱的变化”理解为“秩序的叠加”。'
  },
  {
    id: 'story-7',
    year: '1824',
    image: './people/柯西.jpg',
    name: '柯西(Augustin Cauchy)',
    title: 'Augustin Cauchy：让“极限”变得严谨的人',
    content: '19世纪初，微积分被广泛使用，但没有人能准确说清楚什么是“极限”。莱布尼茨和牛顿用“无穷小”解释导数，却常被批评“模糊不清”。\n\n柯西（Cauchy）决心为微积分立法。他提出了“ε-δ 定义”：一个数列有极限，当且仅当对任意$ ε>0 $，都存在 $δ$，使得当$ |x–x₀|<δ $时，$|f(x)–L|<ε $。\n\n这一抽象的表达方式，彻底改变了数学的逻辑——从直觉到严格推理的转变。\n\n他的学生们起初苦不堪言，觉得这不过是“写不完的希腊字母”，但正是这种严谨，让后来的一切分析方法（积分、连续、收敛）都有了坚实的基础。\n\n\n\n> 当你今天在作业里证明“$lim(x→a)f(x)=L$”时，背后站着的正是柯西。'
  },
  {
    id: 'story-8',
    year: '1840s',
    image: './people/狄利克雷.jpg',
    name: '狄利克雷(Dirichlet)',
    title: 'Dirichlet：定义函数的人',
    content: '“什么是函数？”——在傅里叶展开和微积分的早期，人们总觉得函数必须是“可画的曲线”。\n\n狄利克雷（Dirichlet）提出了一个颠覆性的定义：**函数不必连续、不必可导，甚至不必可画——只要对每个 x，有一个唯一的 y 对应，它就是函数。**\n\n为了支持傅里叶的理论，他构造了著名的“狄利克雷函数”：\n\n$$\n\nf(x)=\n\n\\begin{cases}\n\n1,& x\\text{ 是有理数}\\\n\n0,& x\\text{ 是无理数}\n\n\\end{cases}\n\n$$\n\n这函数处处不连续，却仍然符合定义。\n\n他的思想让数学从“图形直觉”走向了“逻辑定义”，直接推动了后来的**极限、连续与可积性理论**。\n\n\n\n> 从那以后，函数不再只是曲线，而是可以是任何“对应关系”——这为现代分析和计算机函数概念奠基。'
  },
  {
    id: 'story-9',
    year: '1847',
    image: './people/布尔.jpg',
    name: '布尔(George Boole)',
    title: 'George Boole：用“真与假”搭建逻辑世界',
    content: '布尔出身于英国一个鞋匠家庭，自学成才。年轻时他一边教书、一边研究数学，却始终被一个问题困扰：“人类的思考能不能用符号来表达？”\n\n他在 1847 年发表了《思想法则》，首次提出了逻辑运算的代数化，把“真与假”抽象为 1 和 0，用代数规则去操作思维。这在当时被认为是哲学幻想，而不是数学。\n\n然而百年之后，他的符号逻辑成为计算机电路的语言——每一次“与、或、非”运算，都是布尔代数的体现。\n\n有人说，布尔并未见到自己的思想如何改变世界，但正是他的逻辑，让后世的“电子大脑”学会了思考。'
  },
  {
    id: 'story-10',
    year: '1853',
    image: './people/黎曼.jpg',
    name: '黎曼(Bernhard Riemann)',
    title: 'Bernhard Riemann：重新定义积分的人',
    content: '黎曼在博士论文中提出了“黎曼积分”的概念——他把求面积的问题重新表述为“极限的和”：\n\n$$\n\n\\int_a^b f(x),dx = \\lim_{\\max|\\Delta x_i|\\to 0} \\sum f(x_i)\\Delta x_i\n\n$$\n\n他认为，即使函数在某些点不连续，只要“间断点不太多”，仍然可以被积分。\n\n黎曼的思想把“面积”这种几何概念彻底代数化，为后来的积分学、概率论乃至量子力学打下了基础。\n\n更有趣的是，他的论文答辩时，指导教授高斯极为激动——“这个年轻人让我们重新理解了连续与面积的意义。”\n\n\n\n> 今天我们算的每一个“定积分”，其实都在重复黎曼当年的思想实验：把曲线切成无数细片，再用极限拼回整体。'
  },
  {
    id: 'story-11',
    year: '1854',
    image: './people/黎曼.jpg',
    name: '黎曼(Bernhard Riemann)',
    title: 'Bernhard Riemann：把空间弯曲成诗',
    content: '黎曼的老师是高斯。在一次课堂报告中，黎曼提出了一个大胆的问题：“如果空间不是平的呢？”\n\n在那个时代，欧几里得几何被视为天经地义。黎曼却构建出一个全新的概念——“流形”和“度量”，可以描述弯曲的空间。他的理论最初被认为只是“数学幻想”，但几十年后，爱因斯坦正是以黎曼几何为基础建立了广义相对论。\n\n黎曼不仅改变了数学的结构，也改变了人类对宇宙的想象方式。他让人第一次意识到：数学不只是计算工具，它可以是宇宙结构的语言。\n\n据说黎曼性格温和、羞怯，他的讲稿寥寥数页，却足以重塑整个几何世界。'
  },
  {
    id: 'story-12',
    year: '1870s',
    image: './people/康托尔.jpg',
    name: '康托尔(Georg Cantor)',
    title: 'Georg Cantor：无穷的孤独探索者',
    content: '康托尔的研究对象是“无穷”。在那个年代，数学家普遍把“无限”视为模糊、危险的概念，而康托尔却勇敢地闯入其中。他提出不同“大小”的无穷集合概念，证明有理数和整数是可数的，但实数是不可数的，从而揭示出“无穷也有层次”。\n\n这在当时震惊了整个数学界。伟大的克罗内克直言不讳地攻击他：“上帝创造整数，其余皆人类之作。” 康托尔因此备受孤立，一度陷入精神崩溃。\n\n但正是他的勇气，为现代集合论与数学基础打下了根。如今，我们理解函数、极限、概率、拓扑，都离不开他为“无限”建立的秩序。\n\n他是一个孤独的旅人，用心智去丈量无穷的边界。'
  },
  {
    id: 'story-13',
    year: '1872',
    image: './people/魏尔施特拉斯.jpg',
    name: '魏尔施特拉斯(Weierstrass)',
    title: 'Weierstrass：恶魔函数与极限的终极考验',
    content: '魏尔施特拉斯被称为“分析学之父”，他提出“连续但处处不可导函数”的惊世例子：\n\n$$\n\nf(x) = \\sum_{n=0}^{\\infty} a^n \\cos(b^n \\pi x), \\quad \\text{满足条件：} \\begin{cases}\n\n0 < a < 1, \\\\\n\nb\\ \\text{为奇数}, \\\\\n\nab > 1 + \\dfrac{3}{2} \\pi\n\n\\end{cases}\n\n$$\n\n这函数处处连续，却在任何一点都没有导数——它像一条“无穷褶皱”的曲线。\n\n这打破了当时人们的直觉：连续性≠平滑性。\n\n他的构造让数学家们意识到，**直觉并不可靠，只有定义才可靠**。\n\n这场“恶魔函数”的震撼，使得分析学进入现代阶段，也让学生在学习导数时，不再以为“光滑的曲线”是理所当然的。\n\n\n\n> 有人说，魏尔施特拉斯教会了人类——数学的世界，比想象的还要荒诞而真实。'
  },
  {
    id: 'story-14',
    year: '1876',
    image: './people/赫尔姆霍兹.jpg',
    name: '赫尔姆霍兹(Hermann von Helmholtz)',
    title: '赫尔姆霍兹与波动的“傅里叶灵魂”',
    content: '19世纪末，德国物理学家 **赫尔姆霍兹（Hermann von Helmholtz）** 试图揭示声波与光波的传播机制。\n\n他借助傅里叶的思想，把复杂的振动拆解为**无数简谐波的叠加**，从而提出了著名的**赫尔姆霍兹方程**：\n\n$$\n\n\\nabla^2 u + k^2 u = 0\n\n$$\n\n这正是波动方程在频域下的形式。\n\n赫尔姆霍兹的工作把傅里叶分析从“热”推广到了“光与声”，让“波动”成为数学与物理的共同语言。今天我们在电磁学、量子力学、声学设计甚至 MRI 成像中用到的频谱分析，都源自他的推广。'
  },
  {
    id: 'story-15',
    year: '1820-1851',
    image: './people/柯西.jpg',
    name: '柯西(Augustin Cauchy)',
    title: '柯西的复变奇迹与闭合积分的魔法',
    content: '法国数学家 **奥古斯丁·柯西（Augustin Cauchy）** 是复变函数论的奠基人，他证明了一个几乎神秘的结果：\n\n如果函数在区域内解析，那么其闭合路径积分为零：\n\n$$\n\n\\oint_\\Gamma f(z),dz = 0\n\n$$\n\n这个定理看似抽象，却孕育出强大的计算技巧——**留数定理**、**解析延拓**等。\n\n在现代工程中，柯西定理能快速求解看似复杂的积分与振动问题。\n\n柯西一生秉持极度严谨的精神，他让“无穷小”不再模糊，让微积分真正走向严密的极限语言。'
  },
  {
    id: 'story-16',
    year: '1890',
    image: './people/泊松与拉普拉斯.jpg',
    name: '泊松(Poisson)与拉普拉斯(Laplace)',
    title: '泊松与拉普拉斯：微分方程里的物理世界',
    content: '19世纪末的法国，两位数学巨匠 **拉普拉斯（Laplace）** 与 **泊松（Poisson）** 为物理世界写下了方程的诗篇。\n\n他们研究电势与引力势时，分别提出：\n\n$$\n\n\\nabla^2 \\phi = 0 \\quad （拉普拉斯方程）\n\n$$\n\n$$\n\n\\nabla^2 \\phi = -4\\pi \\rho \\quad （泊松方程）\n\n$$\n\n这些方程成为**电磁场、流体、量子力学**的基础。\n\n学生们在高数课上第一次见到“调和函数”“势函数”的概念，其实是在理解宇宙中力的分布规律。\n\n泊松曾说：“方程比力更诚实。” 他让数学成为物理的镜子。'
  },
  {
    id: 'story-17',
    year: '1901',
    image: './people/斯托克斯.jpg',
    name: '斯托克斯(George Stokes)与高斯(Carl F. Gauss)',
    title: '斯托克斯与高斯定理：曲面与空间的隐秘联系',
    content: '19世纪后半叶，英国数学家 **斯托克斯（George Stokes）** 与德国数学家 **高斯（Carl F. Gauss）** 各自独立揭示了“曲面”与“体积”之间的深层关系。\n\n高斯定理：\n\n$$\n\n\\iiint_V (\\nabla \\cdot \\mathbf{F}),dV = \\iint_S \\mathbf{F}\\cdot \\mathbf{n},dS\n\n$$\n\n斯托克斯定理：\n\n$$\n\n\\oint_{\\partial S} \\mathbf{F}\\cdot d\\mathbf{r} = \\iint_S (\\nabla\\times\\mathbf{F})\\cdot d\\mathbf{S}\n\n$$\n\n这两个公式把**微积分的局部变化**与**几何的整体特征**连接在一起。\n\n它们不仅是高数难点，更是电磁学、流体力学的核心语言——麦克斯韦方程组几乎全由它们构成。'
  },
  {
    id: 'story-18',
    year: '1905',
    image: './people/庞加莱.jpg',
    name: '庞加莱(Henri Poincaré)',
    title: 'Henri Poincaré：混沌边缘的哲学家',
    content: '庞加莱被称为“最后一个懂全数学的人”。他既是数学家、物理学家，也是哲学思考者。他提出了拓扑学的许多核心概念，研究动力系统的稳定性，并首次发现了“混沌”的迹象——那种在确定规则下却呈现不可预测行为的系统。\n\n他写作优美，常以诗意的语言解释数学：“数学家不仅是逻辑家，更是诗人——在抽象的符号里看见和谐。”\n\n1905年，他在研究三体问题时无意间触及了混沌动力学的核心——微小的初始差异会引发巨大的结果变化。这一思想后来发展为“蝴蝶效应”的数学根源。\n\n庞加莱的思想提醒我们：数学不是冰冷的，它能揭示宇宙的秩序与不可预知的美。'
  },
  {
    id: 'story-19',
    year: '1910',
    image: './people/勒贝格.jpg',
    name: '勒贝格(Henri Lebesgue)',
    title: '勒贝格：为“积分”正名的孤独革命',
    content: '传统的积分（黎曼积分）无法处理某些“间断太多”的函数。\n\n法国数学家 **亨利·勒贝格（Henri Lebesgue）** 静静地提出了一个大胆的想法：\n\n不要先“划分区间”，而是先“测量函数值的分布”。\n\n他重新定义了积分：\n\n$$\n\n\\int f(x),dx = \\int_0^{+\\infty} m({x : f(x) > t}),dt\n\n$$\n\n这被称为**勒贝格积分**。\n\n它彻底改变了数学分析的基础，让我们可以处理“几乎处处连续”的函数。\n\n今天，概率论、泛函分析、量子物理的每个公式都离不开他。\n\n勒贝格一生寡言，数学史称他为“**沉默的革命者**”。'
  },
  {
    id: 'story-20',
    year: '1930',
    image: './people/大卫·希尔伯特.jpg',
    name: '大卫·希尔伯特(David Hilbert)',
    title: '希尔伯特的“无限挑战”与数学的形式化梦',
    content: '20世纪初，德国数学家 **大卫·希尔伯特（David Hilbert）** 在哥廷根大学掀起了一场“数学的净化运动”。\n\n他提出著名的“**希尔伯特23个问题**”，希望以公理体系彻底奠定数学基础。\n\n他追求一种理想：一切数学真理都能被逻辑证明。\n\n他曾豪言：“我们必须知道，我们将会知道。”\n\n但随着哥德尔的不完备定理出现，希尔伯特的梦想破碎——数学不可能自洽地证明自身。\n\n然而，他建立的 **希尔伯特空间理论** 却成为后世量子力学、偏微分方程、泛函分析的支柱，让“高数”进入无限维世界。'
  },
  {
    id: 'story-21',
    year: '1934',
    image: './people/保罗·狄拉克.jpg',
    name: '保罗·狄拉克(Paul Dirac)',
    title: '狄拉克与“δ函数”的诞生：物理家的数学反叛',
    content: '英国物理学家 **保罗·狄拉克（Paul Dirac）** 在构建量子力学时遇到麻烦——如何描述粒子“只在一点上存在”的状态？\n\n于是他“创造”了一个神秘的函数：\n\n$$\n\n\\delta(x) = \\begin{cases}\n\n+\\infty, & x=0 \\\n\n0, & x\\n\ne 0\n\n\\end{cases}, \\quad \\text{且} \\quad \\int_{-\\infty}^{+\\infty} \\delta(x),dx = 1\n\n$$\n\n严格来说，这并不是一个函数，而是一种“广义函数”的概念。\n\n后来法国数学家 **洛朗·施瓦兹** 将其严格化，开创了**分布理论（Distribution Theory）**。\n\n如今它已是高数与工程数学中处理脉冲信号、边界条件的核心工具。\n\n狄拉克的“物理直觉”让数学家重新思考了“函数”是什么。'
  },
  {
    id: 'story-22',
    year: '1940',
    image: './people/约翰·冯·诺依曼.jpg',
    name: '约翰·冯·诺依曼(John von Neumann)',
    title: '冯·诺依曼：把数学装进计算机的大脑',
    content: '**约翰·冯·诺依曼（John von Neumann）** 是一位天才的桥梁建造者。\n\n他把微积分、线性代数与逻辑结合，构建了**计算机体系结构**，即“存储程序计算机”模型。\n\n他提出的**数值分析思想**，将微分方程离散化，让机器可以“近似地思考”。\n\n他还研究了**偏微分方程的稳定性与收敛性**，提出“冯·诺依曼稳定判据”，这直接影响了现代有限差分与有限元方法。\n\n如今，工程学生在求解偏微分方程时的数值算法，几乎都继承自这位巨人的思想。\n\n冯·诺依曼让“高等数学”第一次进入硅芯片。'
  },
  {
    id: 'story-23',
    year: '1944',
    image: './people/冯·诺依曼与经济学家摩根斯坦.jpg',
    name: '冯·诺依曼(Von Neumann)与摩根斯坦(Morgenstern)',
    title: '冯·诺依曼与摩根斯坦：博弈论中的“数学理性”',
    content: '二战期间，冯·诺依曼与经济学家摩根斯坦合著《博弈论与经济行为》，用严谨的数学描述了“理性决策”的冲突与合作。\n\n其核心模型是极值思想的应用：\n\n$$\n\n\\min_x \\max_y f(x,y)\n\n$$\n\n这是典型的**极值与微积分**的结合，诞生了“零和博弈”的数学框架。\n\n如今，从AI的强化学习到市场博弈模型，都离不开这一思想。\n\n它让微积分走下黑板，进入人类社会行为的预测与优化中。'
  },
  {
    id: 'story-24',
    year: '1960',
    image: './people/勒内·托姆.jpg',
    name: '勒内·托姆(René Thom)',
    title: '勒内·托姆与“奇点的几何”：从曲面到命运的转折',
    content: '法国数学家 **勒内·托姆（René Thom）** 以微分几何与拓扑学为工具，提出了**奇点理论（Catastrophe Theory）**。\n\n他研究的是函数曲面的突变行为——当参数微小变化时，结果却“骤变”。\n\n这正是高数中多元函数偏导数与稳定性分析的延伸。\n\n他发现了七种基本突变形，如折叠、尖点、燕尾等。\n\n虽然数学极为抽象，但它被用于生态系统崩溃、经济危机、地震预测、心理状态转折等领域。\n\n托姆的思想告诉学生：\n\n“函数图像不仅是线条，它是世界的命运曲线。”'
  }
];

// --- 生涯规划 数据 ---
interface Career {
  name: string;
  link: string;
}
interface CareerSubject {
  id: string;
  subject: string;
  careers: Career[];
}
const careerMapData: CareerSubject[] = [
  {
    id: 'career-1',
    subject: '微积分 (Calculus)',
    careers: [
      { name: '人工智能工程师', link: 'https://www.zhipin.com/web/geek/job?query=人工智能工程师' },
      { name: '金融量化分析师', link: 'https://www.zhipin.com/web/geek/job?query=量化分析师' },
      { name: '自动驾驶算法工程师', link: 'https://www.zhipin.com/web/geek/job?query=自动驾驶算法' },
      { name: '环境建模师', link: 'https://www.zhipin.com/web/geek/job?query=环境建模' },
      { name: '医学影像分析师', link: 'https://www.zhipin.com/web/geek/job?query=医学影像算法' },
    ],
  },
  {
    id: 'career-2',
    subject: '线性代数 (Linear Algebra)',
    careers: [
      { name: '计算机图形学专家', link: 'https://www.zhipin.com/web/geek/job?query=图形学' },
      { name: '3D游戏开发工程师', link: 'https://www.zhipin.com/web/geek/job?query=3D游戏开发' },
      { name: '数据科学家', link: 'https://www.zhipin.com/web/geek/job?query=数据科学家' },
      { name: '机器人运动规划师', link: 'https://www.zhipin.com/web/geek/job?query=机器人运动规划' },
    ],
  },
  {
    id: 'career-3',
    subject: '概率论与数理统计',
    careers: [
      { name: '精算师', link: 'https://www.zhipin.com/web/geek/job?query=精算师' },
      { name: '风险分析师', link: 'https://www.zhipin.com/web/geek/job?query=风险分析师' },
      { name: '数据挖掘工程师', link: 'https://www.zhipin.com/web/geek/job?query=数据挖掘' },
      { name: '生物信息学家', link: 'https://www.zhipin.com/web/geek/job?query=生物信息' },
      { name: '质量检测工程师', link: 'https://www.zhipin.com/web/geek/job?query=质量检测' },
    ],
  },
];

interface Interview {
  id: string;
  title: string;
  link: string;
}
const interviewData: Interview[] = [
  { id: 'iv-1', title: '李永乐对谈数学家丘成桐：聊数学，聊教育，给年轻人一些建议', link: 'https://www.bilibili.com/video/BV1SLRNYzEBK/' },
  { id: 'iv-2', title: '菲尔兹奖得主 Timothy Gowers 谈如何不害怕数学', link: 'https://www.bilibili.com/video/BV11V4nzEEtw/' },
  { id: 'iv-3', title: '晚点专访张益唐：70 岁数学家，追逐第二次闪电', link: 'https://www.bilibili.com/video/BV12unizyEwA/' },
  { id: 'iv-4', title: '难到崩溃？！一个视频讲透数学/统计类所有专业/行业！', link: 'https://www.bilibili.com/video/BV1tV4y137MK/' },
  { id: 'iv-5', title: '【TED 中英字幕】理解世界的秘诀：数学', link: 'https://www.bilibili.com/video/BV1ds411h7Qe/' },
];


// ---------------------------------
// 2. 辅助函数和组件
// ---------------------------------

/**
 * 从数组中随机抽取 N 个元素
 */
function shuffleAndPick<T>(array: T[], n: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, n);
}

/**
 * --- 开始修改 ---
 * 侧边栏导航按钮 (替换原来的 TabButton)
 */
const SidebarButton: React.FC<{
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full text-left px-4 py-3 rounded-lg font-medium text-sm transition-all duration-200 ${
      isActive
        ? 'bg-blue-100 text-blue-700 border-l-4 border-blue-600'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`}
  >
    {label}
  </button>
);
// --- 结束修改 ---

const FlippableAppCard: React.FC<{ 
  card: AppCard;
  isSelected: boolean;
  onClick: () => void;
}> = ({ card, isSelected, onClick }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  
  const [cardTransformStyle, setCardTransformStyle] = useState({});
  const [contentTransformStyle, setContentTransformStyle] = useState({}); 
  
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  const [zIndexClass, setZIndexClass] = useState('z-auto');

  useEffect(() => {
    if (isSelected) {
      setZIndexClass('z-50');
    } else {
      const timer = setTimeout(() => {
        setZIndexClass('z-auto');
      }, 500); 
      return () => clearTimeout(timer);
    }
  }, [isSelected]); 


  useEffect(() => {
    const handleResize = () => {
      setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []); 

  useEffect(() => {
    const { width: viewportWidth, height: viewportHeight } = windowSize;

    if (isSelected) {
      const currentOriginalRect = cardRef.current?.getBoundingClientRect();

      if (!currentOriginalRect || currentOriginalRect.width === 0) {
        console.warn("FlippableCard: Aborted animation, original rect has no width.");
        return; 
      }

      let leftNavWidth = 0;
      if (viewportWidth >= 1024) { // lg
        leftNavWidth = 192; // 12rem (w-48)
      } else if (viewportWidth >= 768) { // md
        leftNavWidth = 160; // 10rem (w-40)
      }
      
      const contentPadding = viewportWidth >= 768 ? 32 : 24; // p-8 或 p-6

      const contentLeftOffset = leftNavWidth + contentPadding;
      const contentAreaWidth = viewportWidth - contentLeftOffset - contentPadding;
      const contentAreaHeight = viewportHeight - contentPadding * 2; 

      const targetWidth = contentAreaWidth * 0.8;
      const targetHeight = contentAreaHeight * 0.8;

      const cardAspectRatio = currentOriginalRect.height / currentOriginalRect.width;
      let finalWidth = targetWidth;
      let finalHeight = targetWidth * cardAspectRatio;

      if (finalHeight > targetHeight) {
        finalHeight = targetHeight;
        finalWidth = targetHeight / cardAspectRatio;
      }
      
      const targetCenterX = contentLeftOffset + contentAreaWidth / 2;
      const targetCenterY = contentPadding + contentAreaHeight / 2;
      
      const originalCenterX = currentOriginalRect.left + currentOriginalRect.width / 2;
      const originalCenterY = currentOriginalRect.top + currentOriginalRect.height / 2;
      
      const translateX = targetCenterX - originalCenterX;
      const translateY = targetCenterY - originalCenterY;
      
      const scale = finalWidth / currentOriginalRect.width; 
      
      setCardTransformStyle({
        transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
        transition: 'transform 500ms ease-out', // 确保这是 500ms
      });

      const counterScale = 1 / scale;
      setContentTransformStyle({
        transform: `scale(${counterScale})`,
        transformOrigin: 'top left',
        width: `${scale * 100}%`,
        height: `${scale * 100}%`,
        transition: 'transform 500ms ease-out',
      });

    } else {
      setCardTransformStyle({
        transform: 'translate(0, 0) scale(1)',
        transition: 'transform 500ms ease-out', // 确保这是 500ms
      });
      setContentTransformStyle({
        transform: 'scale(1)',
        transformOrigin: 'top left',
        width: '100%',
        height: '100%',
        transition: 'transform 500ms ease-out',
      });
    }
  }, [isSelected, windowSize]);


  return (
    <div
      ref={cardRef}
      className={`w-full cursor-pointer group
                  [perspective:1000px]
                  ${isSelected ? 'relative h-80' : 'relative h-80'} 
                  ${zIndexClass}
                `}
      onClick={onClick} 
      title="点击翻转查看详情"
      style={cardTransformStyle} 
    >
      <div
        className={`relative w-full h-full [transform-style:preserve-3d] 
                    transition-transform duration-500 ease-out 
                    ${isSelected ? '[transform:rotateY(180deg)] delay-100' : ''}
                  `}
      >
        {/* --- 卡片正面 (保持不变) --- */}
        <div
          className="absolute w-full h-full [backface-visibility:hidden] 
                     rounded-xl overflow-hidden shadow-md border border-slate-200"
        >
          <img
            src={card.image}
            alt={card.name}
            className="w-full h-full object-cover"
          />  
          <div className="absolute top-0 left-0 right-0 bottom-0 p-4 
                          bg-black/40
                          flex items-center justify-center">
            <h3 className="text-2xl font-semibold text-white group-hover:text-blue-300 transition-colors text-center">
             {card.name}
            </h3>
          </div>
        </div>

        {/* --- 卡片背面 ( [!!] 已修改 ) --- */}
        <div
          className="absolute w-full h-full [backface-visibility:hidden] [transform:rotateY(180deg)]
                     /* [!!] 1. 移除 bg-white, 添加 bg-black 作为后备 */
                     bg-black rounded-xl shadow-lg border border-slate-200 overflow-hidden"
        >
          {/* [!!] 2. 添加背景图片 */}
          <img
            src={card.image}
            alt={card.name}
            className="absolute top-0 left-0 w-full h-full object-cover"
          />
          {/* [!!] 3. 添加深色遮罩 (使用 80% 不透明度以保证易读性) */}
          <div className="absolute top-0 left-0 w-full h-full bg-white/70" />

          {/* [!!] 4. 内容容器，设为 relative 浮动在遮罩之上 */}
          <div 
            style={contentTransformStyle}
            /* [!!] 添加 relative，并让其可滚动 */
            className="relative w-full h-full "
          >
            <div className="p-20 overflow-y-auto max-h-full">
              
              <h3 className="text-xl text-center font-semibold text-black mb-3">{card.title}</h3>

                <MarkdownLatexRenderer >{card.content}</MarkdownLatexRenderer>
              </div>
            </div>
          </div>
        </div>
        
      </div>
  //  </div>
  );
};
const StoryCard: React.FC<{ story: Story; index: number }> = ({ story, index }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  // 索引 0, 2, 4... 在右侧 (isRightSide = true)
  // 索引 1, 3, 5... 在左侧 (isRightSide = false)
  const isRightSide = index % 2 === 0;

  // 整个卡片行的容器，在桌面端 (md) 通过 justify-start/end 来实现左右对齐
  const rowClasses = `relative flex mb-12 ${isRightSide ? 'justify-start' : 'justify-end'}`;

  // 卡片本身，桌面端 50% 宽度，并根据左右添加 pl/pr
  const cardContainerClasses = `w-full md:w-1/2 ${isRightSide ? 'md:pl-8' : 'md:pr-8'}`;
  
  // 时间线上的圆点
  const dotClasses = "absolute top-1 w-4 h-4 bg-blue-600 rounded-full border-4 border-white left-4 md:left-1/2 -translate-x-1/2";
  
  // 卡片内容的外壳（用于处理移动端的 ml-12）
  const cardBoxClasses = `ml-12 md:ml-0`;

  return (
    // [建议 3: "之" 字形布局的行容器]
    <div className={rowClasses}>
      <div className={cardContainerClasses}>
        
        {/* 时间线圆点 (在左侧或居中) */}
        <div className={dotClasses} />
        
        <div className={cardBoxClasses}>
          {/* 年份标签 */}
          <span className="text-sm font-semibold text-blue-700 bg-blue-100 px-3 py-1 rounded-full">
            {story.year}
          </span>
          
          {/* [建议 2: 可点击折叠的卡片] */}
          <div 
            className="mt-3 bg-white p-6 rounded-lg shadow-md border border-slate-200 cursor-pointer 
                        transition-all duration-300 hover:shadow-lg"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {/* [建议 1: 肖像 & 标题] */}
            <div className="flex items-center gap-4">
              <img 
                src={story.image} 
                alt={story.name} 
                className="w-16 h-16 rounded-full object-cover flex-shrink-0 border-2 border-slate-200"
              />
              <h3 className="text-xl font-semibold text-slate-900">{story.name}</h3>
            </div>

            {/* [建议 1: 名言] */}
            <blockquote className="mt-4 text-sm text-slate-600 italic border-l-4 border-slate-300 pl-4">
              {story.title}
            </blockquote>
            
            {/* [建议 2: 可折叠的内容] */}
            {isExpanded && (
              <div className="prose prose-slate max-w-none text-sm mt-4 pt-4 border-t border-slate-200">
                <MarkdownLatexRenderer>{story.content}</MarkdownLatexRenderer>
              </div>
            )}

            {/* 切换按钮 */}
            <div className="text-right mt-3 text-sm font-medium text-blue-600">
              {isExpanded ? '收起' : '阅读详情...'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
// ---------------------------------
// 3. 子板块组件
// ---------------------------------

/**
 * 3.1 应用长河
 */
const ApplicationRiver: React.FC<{
  selectedCardId: string | null;
  onCardClick: (cardId: string) => void;
}> = ({ selectedCardId, onCardClick }) => {
  const [displayedCards, setDisplayedCards] = useState<AppCard[]>([]);

  const refreshCards = () => {
    // [!!] 点击“换一批”时，不再清除选中状态，
    // (或者，如果需要清除，应调用 onCardClick(null))
    setDisplayedCards(shuffleAndPick(allApplicationCards, 6));
  };

  useEffect(() => {
    refreshCards();
  }, []);

  // [!!] 移除 handleCardClick，因为点击事件直接调用 onCardClick

  return (
    // [!!] 此 div 不再需要 'relative'
    <div className=""> 
      {/* [!!] 遮罩层已从此组件移除 */}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {displayedCards.map((card) => (
          <FlippableAppCard 
            key={card.id}
            card={card}
            isSelected={selectedCardId === card.id}
            // [!!] 调用从 props 传入的 onCardClick
            onClick={() => onCardClick(card.id)}
          />
        ))}
      </div>


      <div className="flex justify-center mt-3">
        <button
          onClick={refreshCards}
          className="bg-white text-blue-600 font-medium py-2 px-4 rounded-lg border border-slate-300 hover:bg-slate-50 transition-colors shadow-sm flex items-center space-x-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m-15.357-2a8.001 8.001 0 0015.357 2m0 0H15" />
          </svg>
          <span>换一批</span>
        </button>
      </div>
    </div>
  );
};
/**
 * 3.2 人文故事
 */
const HumanisticStories: React.FC = () => {
  return (
    <div>
      {/* * relative: 用于绝对定位时间线
        * max-w-5xl: 比之前的 max-w-3xl 更宽，以适应 "之" 字形
        * mx-auto: 居中
      */}
      <div className="relative max-w-5xl mx-auto">
        {/* 桌面端时间线 (居中, 仅 md 及以上显示) */}
        <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-300 -translate-x-1/2 hidden md:block" />
        
        {/* 移动端时间线 (居左, 仅 md 以下显示) */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-300 md:hidden" />
        
        {/* 循环渲染 StoryCard */}
        {storyData.map((story, index) => (
          <StoryCard key={story.id} story={story} index={index} />
        ))}
      </div>
    </div>
  );
};
/**
 * 3.3 数字画廊 - GeoGebra 加载组件
 */
const GeoGebraApplet: React.FC = () => {
  const geogebraContainerRef = useRef<HTMLDivElement>(null);
  const appletRef = useRef<any>(null);

  useEffect(() => {
    const scriptId = 'geogebra-script';
    const appletContainerId = 'geogebra-applet-container';

    if (!geogebraContainerRef.current) return;
    
    geogebraContainerRef.current.id = appletContainerId;

    const loadScript = () => {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://cdn.geogebra.org/apps/deployggb.js';
      script.async = true;
      script.onload = initializeGeoGebra;
      document.body.appendChild(script);
    };

    const initializeGeoGebra = () => {
      // @ts-ignore
      if (typeof window.GGBApplet === 'undefined') {
        console.error('GeoGebra Applet script loaded, but GGBApplet is not defined.');
        return;
      }

      // @ts-ignore
      const ggb = new window.GGBApplet({
        "appName": "graphing",
        "showToolBar": true,
        "showAlgebraInput": true,
        "showMenuBar": false,
        "enableLabelDrags": false,
        "enableShiftDragZoom": true,
        "useBrowserForJS": false,
        "responsive": true,
        "autoSize": true,
        "language": "zh",


      }, true);

      if (geogebraContainerRef.current) {
        ggb.inject(appletContainerId);
        appletRef.current = ggb;
      }
    };

    // @ts-ignore
    if (!document.getElementById(scriptId) && !window.GGBApplet) {
      loadScript();
    // @ts-ignore
    } else if (window.GGBApplet) {
      initializeGeoGebra();
    }

    return () => {
      if (appletRef.current && typeof appletRef.current.remove === 'function') {
        appletRef.current.remove();
      }
      if (geogebraContainerRef.current) {
        geogebraContainerRef.current.innerHTML = '';
      }
    };
  }, []);

  return (
    <div 
      ref={geogebraContainerRef} 
      className="w-full aspect-video bg-white rounded-lg shadow-md border border-slate-200"
    >
      <p className="p-6 text-slate-500">正在加载 GeoGebra ...</p>
    </div>
  );
};

/**
 * 3.3 数字画廊 (主组件)
 */
const DigitalGallery: React.FC = () => {
  return (
    <div>
      
      <GeoGebraApplet />
    </div>
  );
};


/**
 * 3.4 生涯规划
 */
const CareerPlanning: React.FC = () => {
  const ArrowIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
    </svg>
  );

  return (
    <div>


      {/* Part 1: 职业图谱 */}
      <h3 className="text-2xl font-semibold text-slate-700 mb-6">职业图谱</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {careerMapData.map((subject) => (
          <div key={subject.id} className="bg-white p-6 rounded-lg shadow-md border border-slate-200">
            <h4 className="text-xl font-bold text-blue-700 mb-4">{subject.subject}</h4>
            <div className="space-y-3">
              {subject.careers.map((career) => (
                <a
                  key={career.name}
                  href={career.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex justify-between items-center p-3 bg-slate-50 rounded-md hover:bg-slate-100 transition-colors group"
                >
                  <span className="text-sm font-medium text-slate-800 group-hover:text-blue-600">{career.name}</span>
                  <ArrowIcon />
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Part 2: 人物专访 */}
      <h3 className="text-2xl font-semibold text-slate-700 mb-6">人物专访 & 启迪</h3>
      <div className="bg-white p-6 rounded-lg shadow-md border border-slate-200">
        <div className="space-y-4">
          {interviewData.map((interview) => (
             <a
              key={interview.id}
              href={interview.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex justify-between items-center p-4 rounded-lg hover:bg-slate-100 transition-colors group border-b border-slate-200 last:border-b-0"
            >
              <span className="text-md font-medium text-slate-800 group-hover:text-blue-600">{interview.title}</span>
              <ArrowIcon />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};


// ---------------------------------
// 4. 主组件
// ---------------------------------

type ActiveTab = 'applications' | 'stories' | 'gallery' | 'careers';

const MathPanoramaPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('applications');

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [leftNavWidth, setLeftNavWidth] = useState(0);

  const updateNavWidth = useCallback(() => {
    const viewportWidth = window.innerWidth;
    let navWidth = 0;
    if (viewportWidth >= 1024) { // lg
      navWidth = 192; // 12rem (w-48)
    } else if (viewportWidth >= 768) { // md
      navWidth = 160; // 10rem (w-40)
    }
    // 在移动端 (< 768px), navWidth 为 0
    setLeftNavWidth(navWidth);
  }, []);

  useEffect(() => {
    updateNavWidth();
    window.addEventListener('resize', updateNavWidth);
    return () => window.removeEventListener('resize', updateNavWidth);
  }, [updateNavWidth]);

  const handleCardClick = (cardId: string) => {
    setSelectedCardId(prevId => (prevId === cardId ? null : cardId));
  };

  const handleBackdropClick = () => {
    setSelectedCardId(null);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'applications':
        // [!!] 将 state 和 handler 传递下去
        return <ApplicationRiver 
                  selectedCardId={selectedCardId} 
                  onCardClick={handleCardClick} 
                />;
      case 'stories':
        return <HumanisticStories />;
      case 'gallery':
        return <DigitalGallery />;
      case 'careers':
        return <CareerPlanning />;
      default:
        // [!!] 默认情况也应传递
        return <ApplicationRiver 
                  selectedCardId={selectedCardId} 
                  onCardClick={handleCardClick} 
                />;
    }
  };

  return (
    // 1. 最外层容器 (保持不变)
    <div className="flex-1 bg-transparent flex flex-col">
      
      {/* 2. 内部容器 (保持不变) */}
      <div className="w-full flex flex-col md:flex-row flex-1 overflow-hidden relative">
        
        {/* 3. 左侧导航栏 (保持不变) */}
        <nav className="md:w-40 lg:w-48 flex-shrink-0 mb-8 md:mb-0 p-6 md:p-8">
          <div className="space-y-2">
            <SidebarButton
              label="应用长河"
              isActive={activeTab === 'applications'}
              onClick={() => setActiveTab('applications')}
            />
            <SidebarButton
              label="人文故事"
              isActive={activeTab === 'stories'}
              onClick={() => setActiveTab('stories')}
            />
            <SidebarButton
              label="数字画廊"
              isActive={activeTab === 'gallery'}
              onClick={() => setActiveTab('gallery')}
            />
            <SidebarButton
              label="生涯规划"
              isActive={activeTab === 'careers'}
              onClick={() => setActiveTab('careers')}
            />
          </div>
        </nav>

        {/* [!! 核心修改在这里 !!] */}
        {/* 4. 右侧主内容区 (根据 activeTab 动态切换布局) */}
        {activeTab === 'applications' && (
          <div
            className={`absolute top-0 bottom-0 right-0 bg-black/20 backdrop-blur-sm 
                        transition-opacity duration-500 ease-out
                        ${selectedCardId ? 'opacity-100' : 'opacity-0 pointer-events-none'}
                        /* z-40 低于卡片的 z-50 */
                        z-40
                      `}
            // [!!] 使用 leftNavWidth 来避开左侧导航栏
            style={{ left: `${leftNavWidth}px` }}
            onClick={handleBackdropClick}
            aria-hidden="true"
          />
        )}


        {/* [!! 7. 核心修改：右侧主内容区 !!] */}
        {activeTab === 'gallery' ? (
          
          <div className="flex-1 min-w-0 overflow-y-scroll">
            {renderContent()}
          </div>

        ) : (
          <div className="flex-1 min-w-0 overflow-y-scroll">
            {/* 遮罩层已从此 div 移出 */}
            <div className="p-6 md:p-8">
              <div className="max-w-7xl mx-auto">
                {renderContent()}
              </div>
            </div>
          </div>

        )}
      </div>
    </div>
  );
};
export default MathPanoramaPage;