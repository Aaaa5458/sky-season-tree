export interface GraduationGift {
  /** 季号-序号的稳定键，如 s01-g1 */
  key: string;
  /** 核对后的中文名称 */
  name: string;
  /** 通行别名（可选） */
  alias?: string;
  /** 毕业礼类别（国服向导兑换表口径） */
  category: string;
  /** public 下相对图片路径；null 表示暂缺清晰素材 */
  image: string | null;
  /** 图片来源类型：icon / showcase / photo / bwiki-rgb */
  imageKind?: string;
  /** 素材核对备注（可选） */
  note?: string;
}

export interface Season {
  /** 国服真实上线顺序（1 = 感恩季） */
  id: number;
  /** 徽章素材路径（注：18/19 两枚素材文件顺序与上线顺序相反，已按图案核对正位） */
  icon: string;
  nameZh: string;
  nameEn: string;
  year: number;
  /** 国服上线日期（YYYY-MM-DD） */
  start: string;
  /** 国服结束日期（YYYY-MM-DD）；null 表示官方未公布 */
  end: string | null;
  /** 该结束日期为官方公告的预计结束日（当前进行中季节） */
  endExpected?: boolean;
  /** 当前仍在进行中 */
  ongoing?: boolean;
  /** 毕业礼图文清单（国服向导兑换表 / 官方通用名称 + 对应图） */
  gifts: GraduationGift[];
  location: string;
  theme: string;
  highlights: string[];
  spirits: string[];
  spiritNote?: string;
}


export const SEASONS: Season[] = [
  {
    "id": 1,
    "icon": "./sky/icons/season-01.webp",
    "nameZh": "感恩季",
    "nameEn": "Season of Gratitude",
    "year": 2019,
    "start": "2019-06-21",
    "end": "2019-08-19",
    "gifts": [
      {
        "key": "s01-g1",
        "name": "鹿头面具",
        "category": "毕业面具",
        "image": "sky/gifts/s01-g1.webp",
        "alias": "鹿头",
        "imageKind": "icon"
      }
    ],
    "location": "天空王国 · 六大领域",
    "theme": "国服正式上线后的首个季节。六位来自远方的先灵带着礼物散落天空王国，邀请旅人重温他们的记忆，以感恩之心分享旅途中的温暖。",
    "highlights": [
      "国服正式上线的首个季节，奠定季节先灵、季节蜡烛与季票的基本玩法",
      "六位先灵分布在晨岛、云野、雨林、霞谷、暮土、禁阁六大领域",
      "带来敬礼、拳礼等礼仪动作与一系列经典早期装扮"
    ],
    "spirits": [
      "刁蛮浪者",
      "舒展大师",
      "挑衅艺伎",
      "跳跃舞者",
      "敬礼护卫",
      "拳礼武僧",
      "感恩季向导"
    ],
    "spiritNote": "共六位季节先灵，向导为感恩季向导。"
  },
  {
    "id": 2,
    "icon": "./sky/icons/season-02.webp",
    "nameZh": "追光季",
    "nameEn": "Season of Lightseekers",
    "year": 2019,
    "start": "2019-10-10",
    "end": "2019-12-04",
    "gifts": [
      {
        "key": "s02-g1",
        "name": "大伞",
        "category": "毕业手持",
        "image": "sky/gifts/s02-g1.webp",
        "alias": "花伞、追光伞",
        "imageKind": "icon"
      }
    ],
    "location": "雨林及各大领域",
    "theme": "以雨林为灵感的寻光者季节。六位寻光者带来伙伴动作、站姿与叫声互动，邀请玩家一同追逐散落世间的光。",
    "highlights": [
      "唯一使用蓝色季节蜡烛的季节，后续因辨识度问题改回橙色",
      "新增「Catch the Light（追光）」日常任务，并扩展伙伴动作、站姿与叫声互动",
      "带来越野斗笠、雨伞、灯泡斗篷、排箫等经典装扮"
    ],
    "spirits": [
      "肩背追光",
      "击掌光农",
      "随性拓荒者",
      "螺旋舞冠",
      "蟹语者",
      "静光学者",
      "追光季向导"
    ],
    "spiritNote": "共六位季节先灵，向导为追光季向导。"
  },
  {
    "id": 3,
    "icon": "./sky/icons/season-03.webp",
    "nameZh": "归属季",
    "nameEn": "Season of Belonging",
    "year": 2019,
    "start": "2019-12-19",
    "end": "2020-02-07",
    "gifts": [
      {
        "key": "s03-g1",
        "name": "篝火",
        "category": "毕业大型家具",
        "image": "sky/gifts/s03-g1.webp",
        "imageKind": "icon"
      }
    ],
    "location": "天空王国 · 各大领域",
    "theme": "一家人的六位先灵失散在天空王国各地，旅人结伴帮他们重聚，回到归属向导身边，讲述关于家、亲情与团聚的温暖故事。",
    "highlights": [
      "首次引入季节爱心，可用于向导兑换毕业礼",
      "新增晨岛 Dawn Overlook、雨林 Forest Cavern 等 5 处区域",
      "先祖按舞蹈、表亲、少年、父母、祖辈等家族角色设定",
      "带来尤克里里、吉他等乐器与家族主题的舞蹈、互动动作"
    ],
    "spirits": [
      "踏舞孩童",
      "彩纸表亲",
      "蓬头青年",
      "火花家长",
      "不舍家长",
      "智慧长者",
      "归属季向导"
    ],
    "spiritNote": "共六位季节先灵，向导为归属季向导。"
  },
  {
    "id": 4,
    "icon": "./sky/icons/season-04.webp",
    "nameZh": "音韵季",
    "nameEn": "Season of Rhythm",
    "year": 2020,
    "start": "2020-03-12",
    "end": "2020-05-21",
    "gifts": [
      {
        "key": "s04-g1",
        "name": "黑脸面具",
        "category": "毕业面具",
        "image": "sky/gifts/s04-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s04-g2",
        "name": "白鸟发型",
        "category": "毕业发型",
        "image": "sky/gifts/s04-g2.webp",
        "alias": "白鸟",
        "imageKind": "showcase"
      }
    ],
    "location": "遇境 · 冰场与剧团舞台",
    "theme": "以音乐、舞蹈与剧团为主题，翻新自早期测试季的「凛冬」先灵并加入新的收集品，在冰雪与旋律中开启一场舞台巡演。",
    "highlights": [
      "内容翻新自早期测试季的「凛冬」先灵，并加入新收集品",
      "游戏首次引入「回归先祖（Traveling Spirits）」机制",
      "遇境迎来雪景与冰场，季节时长自此延长至约 10 周",
      "毕业礼「白鸟发型」成为光遇最具代表性的绝版装扮之一，乐器含冬之钢琴与木琴"
    ],
    "spirits": [
      "迎宾侍者",
      "旋转舞者",
      "献情演员",
      "抛球杂耍",
      "致敬钢琴家",
      "沉思编导",
      "音韵季向导"
    ],
    "spiritNote": "共六位季节先灵，向导为音韵季向导。"
  },
  {
    "id": 5,
    "icon": "./sky/icons/season-05.webp",
    "nameZh": "魔法季",
    "nameEn": "Season of Enchantment",
    "year": 2020,
    "start": "2020-05-28",
    "end": "2020-08-05",
    "gifts": [
      {
        "key": "s05-g1",
        "name": "毕业耳坠",
        "category": "毕业耳饰",
        "image": "sky/gifts/s05-g1.webp",
        "alias": "单边耳坠",
        "imageKind": "icon"
      },
      {
        "key": "s05-g2",
        "name": "咖喱王子发型",
        "category": "毕业发型",
        "image": "sky/gifts/s05-g2.webp",
        "alias": "富商发型、王子头",
        "imageKind": "icon"
      }
    ],
    "location": "失落方舟（暮土）",
    "theme": "一队神秘先灵的船只坠落在暮土荒漠，玩家乘船前往「失落方舟 / 遗忘方舟」，逐步解开他们的故事与魔法谜题。",
    "highlights": [
      "首个采用叙事化任务流程的季节，由季节向导发布连续剧情任务",
      "首个将所有季节先灵集中在单一新区域「失落方舟」的季节",
      "新增方舟、迷宫洞穴、黑暗螃蟹等场景要素与魔法主题装扮",
      "安卓国服在魔法季期间正式开服，使其成为安卓平台的首个季节"
    ],
    "spirits": [
      "瞌睡木匠",
      "赞许壁画家",
      "蟹舞者",
      "情绪草药师",
      "稻草人农夫",
      "冷漠术士",
      "魔法季向导"
    ],
    "spiritNote": "共六位季节先灵，向导为魔法季向导。"
  },
  {
    "id": 6,
    "icon": "./sky/icons/season-06.webp",
    "nameZh": "圣岛季",
    "nameEn": "Season of Sanctuary",
    "year": 2020,
    "start": "2020-09-03",
    "end": "2020-11-12",
    "gifts": [
      {
        "key": "s06-g1",
        "name": "手碟",
        "category": "毕业手持",
        "image": "sky/gifts/s06-g1.webp",
        "alias": "Handpan",
        "imageKind": "icon"
      },
      {
        "key": "s06-g2",
        "name": "遥鲲斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s06-g2.webp",
        "alias": "鲲斗篷",
        "imageKind": "icon"
      }
    ],
    "location": "圣域群岛 / 圣岛（云野）",
    "theme": "充满避暑度假气息的季节。六位先灵在云野新增的圣域群岛静修观光，在瀑布、沙滩与浮岛之间享受一段松弛的夏日时光。",
    "highlights": [
      "云野新增专属群岛「圣域群岛」，包含瀑布、沙滩、海洞与浮岛",
      "场景设计充满避暑度假风情，间歇泉可弹射玩家并回复斗篷能量",
      "群岛中散布 8 个可收集的「光之崽崽」",
      "向导毕业乐器为手碟（Handpan）"
    ],
    "spirits": [
      "放松日浴者",
      "热血运动员",
      "鸣谢收藏家",
      "母语者",
      "内秀书虫",
      "固执登山者",
      "圣岛季向导"
    ],
    "spiritNote": "共六位季节先灵，向导为圣岛季向导。"
  },
  {
    "id": 7,
    "icon": "./sky/icons/season-07.webp",
    "nameZh": "预言季",
    "nameEn": "Season of Prophecy",
    "year": 2020,
    "start": "2020-11-26",
    "end": "2021-02-03",
    "gifts": [
      {
        "key": "s07-g1",
        "name": "腰鼓",
        "category": "毕业手持",
        "image": "sky/gifts/s07-g1.webp",
        "alias": "非洲鼓、大鼓",
        "imageKind": "icon"
      },
      {
        "key": "s07-g2",
        "name": "阿努比斯面具",
        "category": "毕业面具",
        "image": "sky/gifts/s07-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "预言山谷（晨岛）",
    "theme": "补完天空王国起源传说的季节。晨岛「预言山谷」中，四位先知分别以水、土、风、火试炼考验旅人，揭示王国的古老预言。",
    "highlights": [
      "先灵数量首次缩减为四位元素先知，分别对应水、土、风、火试炼",
      "新增专属新区域「预言山谷」与四项元素试炼小游戏",
      "入口需在雨林解锁两位先灵后方可进入",
      "带来阿努比斯面具等古文明风格装扮与经典武士裤"
    ],
    "spirits": [
      "水先知",
      "土先知",
      "风先知",
      "火先知",
      "预言季向导"
    ],
    "spiritNote": "四位先知分别对应水、土、风、火试炼；向导为预言季向导。"
  },
  {
    "id": 8,
    "icon": "./sky/icons/season-08.webp",
    "nameZh": "梦想季",
    "nameEn": "Season of Dreams",
    "year": 2021,
    "start": "2021-02-06",
    "end": "2021-04-16",
    "gifts": [
      {
        "key": "s08-g1",
        "name": "凤凰面具",
        "category": "毕业面具",
        "image": "sky/gifts/s08-g1.webp",
        "alias": "孔雀面具",
        "imageKind": "icon"
      },
      {
        "key": "s08-g2",
        "name": "凤凰斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s08-g2.webp",
        "alias": "孔雀斗篷",
        "imageKind": "icon"
      }
    ],
    "location": "圆梦村与隐士山谷（霞谷）",
    "theme": "一位年轻滑冰者梦想在霞谷竞技场演出。玩家沿着训练与成长的故事线陪伴她一路前行，直到梦想在烟花中成真。",
    "highlights": [
      "首个包含两个季节区域的季节：山脚圆梦村与需乘缆车抵达的隐士山谷",
      "季节任务以「先灵记忆」展开，包含滑冰与速降滑雪竞速",
      "故事在霞谷竞技场的烟花演出中迎来结局",
      "带来滑冰、滑雪与舞台梦想主题的装扮和动作"
    ],
    "spirits": [
      "回旋大师",
      "跳舞艺人",
      "偷窥邮差",
      "熊抱雪人",
      "梦想季向导"
    ],
    "spiritNote": "共四位季节先灵与梦想季向导；年轻滑冰者为剧情角色。"
  },
  {
    "id": 9,
    "icon": "./sky/icons/season-09.webp",
    "nameZh": "集结季",
    "nameEn": "Season of Assembly",
    "year": 2021,
    "start": "2021-04-28",
    "end": "2021-07-13",
    "gifts": [
      {
        "key": "s09-g1",
        "name": "花脸面具",
        "category": "毕业面具",
        "image": "sky/gifts/s09-g1.webp",
        "alias": "集结面具",
        "imageKind": "icon"
      },
      {
        "key": "s09-g2",
        "name": "锅盖头",
        "category": "毕业发型",
        "image": "sky/gifts/s09-g2.webp",
        "alias": "锅型帽子",
        "imageKind": "icon"
      },
      {
        "key": "s09-g3",
        "name": "号角",
        "category": "毕业手持",
        "image": "sky/gifts/s09-g3.webp",
        "alias": "喇叭",
        "imageKind": "icon"
      },
      {
        "key": "s09-g4",
        "name": "毛毯斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s09-g4.webp",
        "alias": "单边披风",
        "imageKind": "icon"
      }
    ],
    "location": "大树屋（雨林）",
    "theme": "雨林中的童子军先灵邀请旅人合力搭建并装饰一间树屋，让朋友们重新聚在一起，围绕「协作、重建与相聚」展开故事。",
    "highlights": [
      "首个全程发生在雨林的季节，季节区域为雨林「大树屋」",
      "六位童子军先灵回归，围绕树屋建造与多人协作任务展开",
      "树屋可布置家具、篝火、吊床、聚光灯、穿越光环与遮阳棚",
      "向导任务奖励可放置于共享空间的家具道具，季节结束后仍可收集"
    ],
    "spirits": [
      "茫然植物学家",
      "管事小队长",
      "胆小鬼学员",
      "正步冒险家",
      "白日梦森林人",
      "傻笑童子军",
      "集结季向导"
    ],
    "spiritNote": "本季共有六位童子军先灵，向导为集结季向导。"
  },
  {
    "id": 10,
    "icon": "./sky/icons/season-10.webp",
    "nameZh": "小王子季",
    "nameEn": "Season of The Little Prince",
    "year": 2021,
    "start": "2021-07-20",
    "end": "2021-10-13",
    "gifts": [
      {
        "key": "s10-g1",
        "name": "小王子发型",
        "category": "毕业发型",
        "image": "sky/gifts/s10-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s10-g2",
        "name": "小王子裤子",
        "category": "毕业裤子",
        "image": "sky/gifts/s10-g2.webp",
        "alias": "佩剑礼服裤",
        "imageKind": "icon"
      },
      {
        "key": "s10-g3",
        "name": "玫瑰音乐盒",
        "category": "毕业小型家具",
        "image": "sky/gifts/s10-g3.webp",
        "alias": "玫瑰摆件",
        "imageKind": "icon"
      }
    ],
    "location": "星光沙漠（知识库 / 禁阁）",
    "theme": "与安托万·德·圣-埃克苏佩里《小王子》联动。小王子作为 NPC 与玩家结伴，玫瑰担任季节向导，在星光沙漠重走小说中六个角色的故事。",
    "highlights": [
      "游戏首个联动季节，携手《小王子》IP",
      "专属区域「星光沙漠 / 星漠」，小说中的六位角色化为季节先灵",
      "推出狐狸背包、小王子围巾斗篷、小行星夹克等付费装扮礼包",
      "最终任务陪伴小王子走完伊甸重生之路"
    ],
    "spirits": [
      "被逼无奈的掌灯人",
      "打喷嚏的地理学家",
      "呼风唤雨的统治者",
      "萎靡不振的士兵",
      "星光收藏家",
      "沾沾自喜的自恋者",
      "玫瑰（向导）"
    ],
    "spiritNote": "玫瑰为季节向导，小王子为剧情 NPC；六位小说角色化为季节先灵。"
  },
  {
    "id": 11,
    "icon": "./sky/icons/season-11.webp",
    "nameZh": "风行季",
    "nameEn": "Season of Flight",
    "year": 2021,
    "start": "2021-10-14",
    "end": "2022-01-05",
    "gifts": [
      {
        "key": "s11-g1",
        "name": "风行季毕业裤子",
        "category": "毕业裤子",
        "image": "sky/gifts/s11-g1.webp",
        "alias": "黄色裤子",
        "imageKind": "showcase"
      },
      {
        "key": "s11-g2",
        "name": "羽毛头饰",
        "category": "毕业发饰",
        "image": "sky/gifts/s11-g2.webp",
        "alias": "大羽毛、羽翼头饰",
        "imageKind": "showcase"
      }
    ],
    "location": "风之大道（雨林云海）",
    "theme": "雨林云海中的飞鸟先灵小队，乘着气流在浮岛之间开辟航线，探索与光之生物共生的生活，把各个远方重新连接起来。",
    "highlights": [
      "专属空中区域「风之大道（Wind Paths）」，以航线连接雨林与多个过往季节区域",
      "共 5 项季节任务，为光之子与光之生物打通新航线",
      "完成第四项任务后，会有一只友善小鸟一路随行",
      "带来幼鲲叫声、羽毛与飞行主题装扮等收集品"
    ],
    "spirits": [
      "光之低语者",
      "风铃修补匠",
      "天才建筑师",
      "风行领航员",
      "风行季向导"
    ],
    "spiritNote": "共四位季节先灵，向导为风行季向导。"
  },
  {
    "id": 12,
    "icon": "./sky/icons/season-12.webp",
    "nameZh": "潜海季",
    "nameEn": "Season of Abyss",
    "year": 2022,
    "start": "2022-01-20",
    "end": "2022-04-13",
    "gifts": [
      {
        "key": "s12-g1",
        "name": "单边耳坠",
        "category": "毕业耳饰",
        "image": "sky/gifts/s12-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s12-g2",
        "name": "潜海季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s12-g2.webp",
        "alias": "维京斗篷",
        "imageKind": "icon"
      },
      {
        "key": "s12-g3",
        "name": "潜水面具",
        "category": "毕业面具",
        "image": "sky/gifts/s12-g3.webp",
        "alias": "水面具",
        "imageKind": "icon"
      }
    ],
    "location": "宝藏礁（暮土）",
    "theme": "暮土「宝藏礁」上一支拾荒者小队，探寻海域深处的秘密与宝藏。潜入海底，在幽暗海流中寻找被遗忘的故事。",
    "highlights": [
      "游戏首次引入潜水与水下游泳机制，并开辟首个水下探索区域",
      "专属区域「宝藏礁（Treasure Reef）」，由暮土休息处码头乘船抵达",
      "水下受氧气计量表限制，佩戴呼吸面具可延长潜水时间",
      "共 4 位季节先灵，带来 Anxious、Calm Down、Ouch、Evil Laugh 等动作"
    ],
    "spirits": [
      "威严舰长",
      "笨拙水手",
      "焦虑渔夫",
      "嬉笑炮手",
      "潜海季向导"
    ],
    "spiritNote": "共四位季节先灵，向导为潜海季向导。"
  },
  {
    "id": 13,
    "icon": "./sky/icons/season-13.webp",
    "nameZh": "表演季",
    "nameEn": "Season of Performance",
    "year": 2022,
    "start": "2022-04-28",
    "end": "2022-07-20",
    "gifts": [
      {
        "key": "s13-g1",
        "name": "企鹅面具",
        "category": "毕业面具",
        "image": "sky/gifts/s13-g1.webp",
        "alias": "白毛面具",
        "imageKind": "showcase"
      },
      {
        "key": "s13-g2",
        "name": "白枭",
        "category": "毕业发型",
        "image": "sky/gifts/s13-g2.webp",
        "imageKind": "showcase"
      },
      {
        "key": "s13-g3",
        "name": "燕尾服斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s13-g3.webp",
        "alias": "燕尾服",
        "imageKind": "showcase"
      }
    ],
    "location": "乡村剧场（霞谷圆梦村）",
    "theme": "一群年轻舞台先灵共享对戏剧与音乐的热情，在剧团中从独自练习走向彼此合作，在乡村剧场完成属于他们的演出。",
    "highlights": [
      "专属剧场区域「乡村剧场（Village Theater）」，由圆梦村进入",
      "舞台上解除隐私阻隔：台下玩家可见彼此，并可公开对话",
      "可在舞台重演剧目或进行乐器演出，推出支持持续音（sustained notes）的乐器",
      "后续任务解锁和声大厅（Harmony Hall）"
    ],
    "spirits": [
      "谦虚舞者",
      "忙碌舞台管理员",
      "老练音乐家",
      "健忘叙事者",
      "表演季向导"
    ],
    "spiritNote": "共四位季节先灵，向导为表演季向导。"
  },
  {
    "id": 14,
    "icon": "./sky/icons/season-14.webp",
    "nameZh": "破晓季",
    "nameEn": "Season of Shattering",
    "year": 2022,
    "start": "2022-08-05",
    "end": "2022-10-30",
    "gifts": [
      {
        "key": "s14-g1",
        "name": "光鳐斗篷",
        "category": "毕业斗篷1",
        "image": "sky/gifts/s14-g1.webp",
        "alias": "遥鲲斗篷、鲲鹏斗篷",
        "imageKind": "photo",
        "note": "BWiki 该季毕业礼展示图缺文件；采用 4399 攻略实拍并裁切，未用徽章或相近斗篷代替。"
      },
      {
        "key": "s14-g2",
        "name": "冥龙斗篷",
        "category": "毕业斗篷2",
        "image": "sky/gifts/s14-g2.webp",
        "imageKind": "photo",
        "note": "BWiki 该季毕业礼展示图缺文件；采用攻略正面/背面实拍并裁切去水印，菱星纹与冥龙斗篷对应。"
      }
    ],
    "location": "天空王国 · 除晨岛外各领域",
    "theme": "伊甸之眼崩裂的碎片携黑暗降临王国，旅人在各领域的碎片事件中清理黑暗、找回被冻结的远古记忆，直面光与暗的循环。",
    "highlights": [
      "自音韵季以来首个未展示新区域的季节",
      "首个不包含传统季节先灵的季节，以季节向导与破晓任务推进",
      "碎片喷发事件覆盖除晨岛外所有领域，分红碎片与黑碎片",
      "任务引导玩家进入远古记忆，最终汇集六位长老的回忆"
    ],
    "spirits": [
      "远古光明记忆（水母）",
      "远古光明记忆（遥鲲）",
      "远古黑暗记忆（冥龙）",
      "远古黑暗记忆（暗花）",
      "伊甸的记忆碎片（向导）"
    ],
    "spiritNote": "本季不设传统季节先灵与表情；装扮通过「远古光明记忆」与「远古黑暗记忆」兑换，向导为伊甸的记忆碎片。"
  },
  {
    "id": 15,
    "icon": "./sky/icons/season-15.webp",
    "nameZh": "欧若拉季",
    "nameEn": "Season of AURORA",
    "year": 2022,
    "start": "2022-11-03",
    "end": "2023-01-15",
    "gifts": [
      {
        "key": "s15-g1",
        "name": "欧若拉发型",
        "category": "毕业发型",
        "image": "sky/gifts/s15-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s15-g2",
        "name": "欧若拉毕业裤子",
        "category": "毕业裤子",
        "image": "sky/gifts/s15-g2.webp",
        "alias": "绿色裤子",
        "imageKind": "icon"
      },
      {
        "key": "s15-g3",
        "name": "蝶翼斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s15-g3.webp",
        "alias": "蓝色仿翼斗篷、蝴蝶蓝斗篷",
        "imageKind": "icon"
      }
    ],
    "location": "霞谷竞技场",
    "theme": "与挪威歌手 AURORA 联动，以音乐讲述先祖在挣扎与失去中怀抱希望的记忆；夜晚的霞谷竞技场化作歌声与极光交汇的舞台。",
    "highlights": [
      "第二个联动季节，与歌手 AURORA 合作，先灵故事由她的声音演绎",
      "核心活动为霞谷竞技场「AURORA 演唱会 The Musical Voyage」",
      "使用 Festival Tech 实现数千玩家同屏情感互动",
      "继音韵季后第二个未展示新区域的季节；推出「Wings of AURORA」蝶翼斗篷与透明金蝶翼毕业礼"
    ],
    "spirits": [
      "希望之种",
      "爱之战士",
      "奔离旅行者",
      "细心矿工",
      "欧若拉季向导"
    ],
    "spiritNote": "共四位季节先灵与欧若拉季向导；联动艺人 AURORA 本人亦登场。"
  },
  {
    "id": 16,
    "icon": "./sky/icons/season-16.webp",
    "nameZh": "追忆季",
    "nameEn": "Season of Remembrance",
    "year": 2023,
    "start": "2023-01-19",
    "end": "2023-04-19",
    "gifts": [
      {
        "key": "s16-g1",
        "name": "围巾",
        "category": "毕业颈饰",
        "image": "sky/gifts/s16-g1.webp",
        "alias": "围脖",
        "imageKind": "icon"
      },
      {
        "key": "s16-g2",
        "name": "鲲灯",
        "category": "毕业大型家具",
        "image": "sky/gifts/s16-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "庇护所（禁阁）",
    "theme": "在禁阁新增的「庇护所」中，陪伴经历过动荡与失去的季节先灵，用共享空间为他们搭建慰藉的居所，重拾记忆碎片。",
    "highlights": [
      "禁阁新增专属区域「庇护所 / Repository of Refuge」",
      "共享空间搭建玩法：为先灵布置居所与纪念物",
      "围绕失去、陪伴与重建展开的温情叙事",
      "向导带来风铃、盆栽、玩偶等可布置的永久道具"
    ],
    "spirits": [
      "丧子老兵",
      "蹑足沏茶师",
      "负伤战士",
      "乞求孩童",
      "追忆季向导"
    ],
    "spiritNote": "国服官方名「追忆季」；其他资料偶见「缅怀季」译法。"
  },
  {
    "id": 17,
    "icon": "./sky/icons/season-17.webp",
    "nameZh": "夜行季",
    "nameEn": "Season of Passage",
    "year": 2023,
    "start": "2023-04-27",
    "end": "2023-07-19",
    "gifts": [
      {
        "key": "s17-g1",
        "name": "熊面具",
        "category": "毕业面具",
        "image": "sky/gifts/s17-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s17-g2",
        "name": "毛领斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s17-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "夜行石（晨岛）",
    "theme": "黄昏入夜后，在晨岛「夜行石」与四位年轻先灵结伴，完成一段段成长仪式，学习如何走向彼此、不落下任何一人。",
    "highlights": [
      "任务在入夜后的晨岛夜行石开启，部分地图呈现夜间氛围",
      "围绕成长仪式与社群接纳的叙事，四位年轻先灵各自对应一项试炼",
      "带来熊面具等仪式感装扮与「遥鲲陶笛」乐器",
      "结束日曾由 6 月 25 日延长至 7 月 2 日"
    ],
    "spirits": [
      "活跃优等生",
      "忧郁自艾者",
      "翻滚捣蛋鬼",
      "古怪边缘人",
      "夜行季向导"
    ],
    "spiritNote": "共四位季节先灵，向导为夜行季向导。"
  },
  {
    "id": 18,
    "icon": "./sky/icons/season-19.webp",
    "nameZh": "拾光季",
    "nameEn": "Season of Moments",
    "year": 2023,
    "start": "2023-07-27",
    "end": "2023-10-11",
    "gifts": [
      {
        "key": "s18-g1",
        "name": "黑框眼镜",
        "category": "毕业面饰",
        "image": "sky/gifts/s18-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s18-g2",
        "name": "白相机",
        "category": "毕业手持",
        "image": "sky/gifts/s18-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s18-g3",
        "name": "牛仔帽",
        "category": "毕业发饰",
        "image": "sky/gifts/s18-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "云峰（云野）",
    "theme": "追随先灵足迹，以相机探索并记录云野「云峰」的辽阔山景、光之生物与山间朝圣旅程，把转瞬即逝的光阴留在镜头里。",
    "highlights": [
      "季节永久引入「相机」道具与拍照模式，含变焦、曝光等拍照功能",
      "专属场景「云峰（Prairie Peaks）」，可在夜景中拍摄光之生物",
      "四位先灵围绕护林、观鸟、地质与苦修展开",
      "向导毕业礼含终极相机，带来 Side Hug 等好友互动动作"
    ],
    "spirits": [
      "夜行鸟语者",
      "可靠护林员",
      "愉悦地理学家",
      "苦修行者",
      "拾光季向导"
    ],
    "spiritNote": "共四位季节先灵，向导为拾光季向导。"
  },
  {
    "id": 19,
    "icon": "./sky/icons/season-18.webp",
    "nameZh": "归巢季",
    "nameEn": "Season of Revival",
    "year": 2023,
    "start": "2023-10-19",
    "end": "2024-01-10",
    "gifts": [
      {
        "key": "s19-g1",
        "name": "挑染发型",
        "category": "毕业发型",
        "image": "sky/gifts/s19-g1.webp",
        "imageKind": "left"
      },
      {
        "key": "s19-g2",
        "name": "归巢季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s19-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "云巢（花鸟乡）",
    "theme": "重建承载 Sky 历史的废弃村落「云巢 / 花鸟乡」，让它重新成为先灵与光之子共聚的城镇中心，在熟悉的老地方找回归属。",
    "highlights": [
      "本季不新增季节先灵与表情，装扮由云巢村内商店出售",
      "随季节任务逐步修复村落，解锁服装店、理发店、魔法商店等设施",
      "云巢后来成为新玩家的初始场景，并可被设为「家」",
      "向导「耐心助手」发布重建任务，毕业礼含彩色发型与飞行时带彩色尾迹的斗篷"
    ],
    "spirits": [
      "耐心助手（向导）"
    ],
    "spiritNote": "与破晓季一样，本季没有传统季节先灵与季节星座；向导为耐心助手。"
  },
  {
    "id": 20,
    "icon": "./sky/icons/season-20.webp",
    "nameZh": "九色鹿季",
    "nameEn": "Season of the Nine-Colored Deer",
    "year": 2024,
    "start": "2024-01-15",
    "end": "2024-04-07",
    "gifts": [
      {
        "key": "s20-g1",
        "name": "九色鹿季毕业发型",
        "category": "毕业发型",
        "image": "sky/gifts/s20-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s20-g2",
        "name": "九色鹿季毕业裤子",
        "category": "毕业裤子",
        "image": "sky/gifts/s20-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s20-g3",
        "name": "九色鹿季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s20-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "月牙绿洲",
    "theme": "改编自敦煌《鹿王本生》壁画与上海美术电影制片厂动画《九色鹿》，在月牙绿洲重现九色鹿救人、被背叛与追捕的传说。",
    "highlights": [
      "第三个联动季节，携手上海美术电影制片厂《九色鹿》",
      "专属场景「月牙绿洲（Crescent Oasis）」，可骑乘九色鹿环湖漫游",
      "四位先灵对应采药人、猎手、领主与公主；向导为九色鹿季向导",
      "随任务修复壁画裂痕，限定礼包含神鹿祝福头饰与异彩莲花斗篷"
    ],
    "spirits": [
      "采药人",
      "猎手",
      "领主",
      "公主",
      "九色鹿季向导"
    ],
    "spiritNote": "国服联动季，专属场景为月牙绿洲；向导为九色鹿季向导。"
  },
  {
    "id": 21,
    "icon": "./sky/icons/season-21.webp",
    "nameZh": "筑巢季",
    "nameEn": "Season of Nesting",
    "year": 2024,
    "start": "2024-04-25",
    "end": "2024-07-17",
    "gifts": [
      {
        "key": "s21-g1",
        "name": "筑巢季毕业裤子",
        "category": "毕业裤子",
        "image": "sky/gifts/s21-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s21-g2",
        "name": "筑巢季毕业小型家具",
        "category": "毕业小型家具",
        "image": "sky/gifts/s21-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "筑巢工坊 · 云巢",
    "theme": "在云巢布置「筑巢工坊」，并打造属于自己的小屋（Nest），用家具与摆件装点个人共享空间，邀请想要相伴的人来家里做客。",
    "highlights": [
      "专属建筑「筑巢工坊（Nesting Workshop）」与个人小屋 Nest",
      "小屋为共享空间，可自由装饰并设置好友访问权限",
      "季节任务解锁家具陈列与共享空间神坛",
      "向导毕业礼含迷你人偶道具，同期还有大耳狗甜点工坊联动活动（非季节先灵）"
    ],
    "spirits": [
      "筑巢季向导（向导）"
    ],
    "spiritNote": "本季无传统季节先灵与季节星座；向导为筑巢季向导，核心内容为筑巢工坊与个人小屋。"
  },
  {
    "id": 22,
    "icon": "./sky/icons/season-22.webp",
    "nameZh": "二重奏季",
    "nameEn": "Season of Duets",
    "year": 2024,
    "start": "2024-07-23",
    "end": "2024-10-07",
    "gifts": [
      {
        "key": "s22-g1",
        "name": "二重奏季毕业小型家具",
        "category": "毕业小型家具",
        "image": "sky/gifts/s22-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s22-g2",
        "name": "二重奏季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s22-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s22-g3",
        "name": "二重奏季毕业大型家具",
        "category": "毕业大型家具",
        "image": "sky/gifts/s22-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "音乐厅（云巢）",
    "theme": "两位因音乐结缘的先灵——大提琴手与钢琴家，在云巢音乐厅重聚，以琴声重现童年借海螺聆听音乐的羁绊，完成一场跨越时光的合奏。",
    "highlights": [
      "专属场景「音乐厅（Concert Hall）」，位于云巢、乘小船前往",
      "季节终章为钢琴、大提琴与玩家竖琴的三重奏舞台演出",
      "「富有同情心的大提琴手」在季节结束后仍常驻，可兑换大提琴乐器",
      "任务围绕重逢、记忆与合奏展开，推出大提琴主题乐器与面部饰品"
    ],
    "spirits": [
      "富有同情心的大提琴手",
      "二重奏季向导"
    ],
    "spiritNote": "国服将季节阶段分为钢琴家与大提琴手的开始/辉煌及音乐家的传承；向导为二重奏季向导。"
  },
  {
    "id": 23,
    "icon": "./sky/icons/season-23.webp",
    "nameZh": "姆明季",
    "nameEn": "Season of Moomin",
    "year": 2024,
    "start": "2024-10-18",
    "end": "2025-01-06",
    "gifts": [
      {
        "key": "s23-g1",
        "name": "姆明季毕业手持",
        "category": "毕业手持",
        "image": "sky/gifts/s23-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s23-g2",
        "name": "姆明季毕业小型家具",
        "category": "毕业小型家具",
        "image": "sky/gifts/s23-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s23-g3",
        "name": "姆明季毕业裤子",
        "category": "毕业裤子",
        "image": "sky/gifts/s23-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "姆明谷（Moominvalley）",
    "theme": "与托芙·扬松笔下的姆明谷角色同行，帮助「看不见的孩子」妮妮（Ninny）重拾面容与色彩，讲述友谊、接纳与善意带来的改变。",
    "highlights": [
      "第四个联动季节，携手 Moomin（姆明）系列",
      "光之子化身蝴蝶探访姆明谷，可经禁阁向导进入",
      "联动角色姆明、小美、史力奇、妮妮等登场",
      "限定饰品含姆明耳朵发饰、姆明尾巴颈饰与史力奇尖顶帽"
    ],
    "spirits": [
      "姆明",
      "小美",
      "史力奇",
      "妮妮",
      "姆明故事书（向导）"
    ],
    "spiritNote": "本季以姆明系列原作角色与向导「姆明故事书」展开故事。"
  },
  {
    "id": 24,
    "icon": "./sky/icons/season-24.webp",
    "nameZh": "彩染季",
    "nameEn": "Season of Radiance",
    "year": 2025,
    "start": "2025-01-21",
    "end": "2025-04-14",
    "gifts": [
      {
        "key": "s24-g1",
        "name": "彩染季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s24-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s24-g2",
        "name": "彩染季毕业面具",
        "category": "毕业面具",
        "image": "sky/gifts/s24-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "染色工坊 · 云巢",
    "theme": "光谱色彩重新绽放在光之王国。在染色工坊采集彩色暗植物，收集蝴蝶光汁制作染料，为可染色外观重新配色。",
    "highlights": [
      "永久功能「染色（Dyes）」上线，8 种基础色可组合出 72 种配色",
      "染色工坊位于云巢理发店上层，采集的染色植物会释放对应色蝴蝶",
      "三位季节先灵对应跃动、热情与问候主题",
      "部分可染色外观含 1–2 个可染色部位，让穿搭拥有更多可能"
    ],
    "spirits": [
      "跃动舞者",
      "热情舞者",
      "问候舞者",
      "彩染季向导"
    ],
    "spiritNote": "共三位季节先灵，向导为彩染季向导。"
  },
  {
    "id": 25,
    "icon": "./sky/icons/season-25.webp",
    "nameZh": "青鸟季",
    "nameEn": "Season of the Blue Bird",
    "year": 2025,
    "start": "2025-04-24",
    "end": "2025-07-09",
    "gifts": [
      {
        "key": "s25-g1",
        "name": "青鸟面饰",
        "category": "毕业面饰",
        "image": "sky/gifts/s25-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s25-g2",
        "name": "青鸟斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s25-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "青鸟剧场（雨林）",
    "theme": "灵感源自莫里斯·梅特林克戏剧《青鸟》：雨林高地的孩童陷入深切忧伤，祖辈讲述能带来快乐的青鸟传说，玩家陪同家人踏上寻鸟之旅。",
    "highlights": [
      "以梅特林克戏剧《青鸟》为灵感，讲述寻找青鸟与治愈悲伤的故事",
      "专属场景「青鸟剧场（Blue Bird Theater）」，位于雨林高地",
      "五位先灵是归属季先祖以新形态回归重制，向导为青鸟季向导",
      "共 5 位季节先灵，带来 2 个表情、1 个姿态与 1 个叫声等收集品"
    ],
    "spirits": [
      "忧郁踏舞孩童",
      "皇家蓬头青年",
      "怀旧火花家长",
      "戏服礼花表亲",
      "伐木不舍家长",
      "占卜智慧长者",
      "青鸟季向导"
    ],
    "spiritNote": "共五位季节先灵，向导为青鸟季向导。"
  },
  {
    "id": 26,
    "icon": "./sky/icons/season-26.webp",
    "nameZh": "双星季：暮星篇",
    "nameEn": "Season of The Two Embers – Part 1",
    "year": 2025,
    "start": "2025-07-30",
    "end": "2025-10-14",
    "gifts": [
      {
        "key": "s26-g1",
        "name": "双星季暮星篇毕业发饰",
        "category": "毕业发饰",
        "image": "sky/gifts/s26-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s26-g2",
        "name": "双星季暮星篇毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s26-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "光遇影院 · 往昔王都",
    "theme": "叙事、玩法与电影融合的季节：季节任务即 TGC 动画剧集《Sky: The Two Embers – Part 1》的章节，深入往昔繁华王都的世界。",
    "highlights": [
      "与 TGC 自研动画剧集《双星》前篇联动，可在光遇影院观看动画章节",
      "五位先灵围绕王都往事与海牛联动主题展开",
      "记忆投影仪道具可在各场景播放动画片段并创作评论",
      "毕业礼斗篷可牵手好友一同飞入季节区域；限定内容含海牛系列饰品与玩偶"
    ],
    "spirits": [
      "禁阁长老的灯笼",
      "温柔的玩具匠",
      "巧手隐士",
      "严厉的牧牛人",
      "刀疤士兵",
      "海牛伙伴（向导）"
    ],
    "spiritNote": "共五位季节先灵；向导为海牛伙伴，另有海牛系列联动内容。"
  },
  {
    "id": 27,
    "icon": "./sky/icons/season-27.webp",
    "nameZh": "迁徙季",
    "nameEn": "Season of Migration",
    "year": 2025,
    "start": "2025-10-24",
    "end": "2026-01-08",
    "gifts": [
      {
        "key": "s27-g1",
        "name": "迁徙季毕业鞋子",
        "category": "毕业鞋子",
        "image": "sky/gifts/s27-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s27-g2",
        "name": "迁徙季毕业裤子",
        "category": "毕业裤子",
        "image": "sky/gifts/s27-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s27-g3",
        "name": "迁徙季毕业面饰",
        "category": "毕业面饰",
        "image": "sky/gifts/s27-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "迁徙营地 · 暮土",
    "theme": "在浓雾笼罩的暮土与晨岛迁徙营地，随光之生物一同迁徙、寻找归途，体悟彼此与生灵之间的深层联结。",
    "highlights": [
      "引入全新「先祖友谊系统」：每天可邀请一位先灵陪伴同行",
      "相处可提升羁绊、解锁友谊树层级与专属「先祖时刻」",
      "新光之生物「光角兽（Lighthorns）」首次登场",
      "五位先灵主题围绕钟声、飞鸟、蝴蝶、水母与遥鲲"
    ],
    "spirits": [
      "迁徙钟匠",
      "迁徙鸟语者",
      "迁徙引蝶人",
      "迁徙水母语者",
      "迁徙鳐语者",
      "迁徙季向导"
    ],
    "spiritNote": "共五位季节先灵，向导为迁徙季向导。"
  },
  {
    "id": 28,
    "icon": "./sky/icons/season-28.webp",
    "nameZh": "织光季",
    "nameEn": "Season of Lightmending",
    "year": 2026,
    "start": "2026-01-23",
    "end": "2026-04-09",
    "gifts": [
      {
        "key": "s28-g1",
        "name": "织光季毕业面具",
        "category": "毕业面具",
        "image": "sky/gifts/s28-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s28-g2",
        "name": "织光季毕业发型",
        "category": "毕业发型",
        "image": "sky/gifts/s28-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s28-g3",
        "name": "织光季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s28-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "残灯墟（禁阁）",
    "theme": "织光阁中承载故事的灯笼破碎暗淡、记忆光点流散。与好友协力进入「残灯墟」，借助各式织光装置寻回碎片、修复灯笼，寻回遗落的往昔。",
    "highlights": [
      "全新场景「织光阁」与「残灯墟（Fractured Lantern Storage）」",
      "每日灯笼修复挑战：每盏灯分三段、共 24 枚水晶碎片",
      "织光装置含碎片定位器、透明探测器等，可辅助寻回碎片",
      "共 4 位季节先灵，推出 3 个好友互动动作与 1 个表情"
    ],
    "spirits": [
      "织光开荒者",
      "织光光农",
      "织光学者",
      "织光冠军",
      "织光季向导"
    ],
    "spiritNote": "共四位季节先灵，向导为织光季向导。"
  },
  {
    "id": 29,
    "icon": "./sky/icons/season-29.webp",
    "nameZh": "狂欢季",
    "nameEn": "Season of Carnival",
    "year": 2026,
    "start": "2026-04-23",
    "end": "2026-07-08",
    "gifts": [
      {
        "key": "s29-g1",
        "name": "狂欢季毕业发型",
        "category": "毕业发型",
        "image": "sky/gifts/s29-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s29-g2",
        "name": "狂欢季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s29-g2.webp",
        "imageKind": "icon"
      }
    ],
    "location": "漫游狂欢号",
    "theme": "友善的面孔归来，为全体光之子筹办演出：巡游狂欢船队「漫游狂欢号」抵达，玩家协助布置，并自创关卡，在笑声中尽情狂欢。",
    "highlights": [
      "共享空间新增常驻挑战模式：发球机、靶子、弹跳垫、挑战方格与漂浮平台",
      "玩家可自创障碍关卡，系统按难度结算烛火奖励",
      "专属大船场景「漫游狂欢号」，随任务解锁气球、爆米花船、摩天轮船等装饰",
      "四位季节先灵带来霹雳舞、赞许、转球戏法等趣味动作"
    ],
    "spirits": [
      "狂欢活力舞者",
      "狂欢特技演员",
      "狂欢杂耍演员",
      "狂欢巧思编导",
      "狂欢季向导"
    ],
    "spiritNote": "共四位季节先灵，向导为狂欢季向导。"
  },
  {
    "id": 30,
    "icon": "./sky/icons/season-30.webp",
    "nameZh": "致梵高",
    "nameEn": "Dear Van Gogh",
    "year": 2026,
    "start": "2026-07-17",
    "end": "2026-10-02",
    "gifts": [
      {
        "key": "s30-g1",
        "name": "致梵高季毕业发型",
        "category": "毕业发型",
        "image": "sky/gifts/s30-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s30-g2",
        "name": "致梵高季毕业斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s30-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s30-g3",
        "name": "致梵高季毕业大型家具",
        "category": "毕业大型家具",
        "image": "sky/gifts/s30-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "星夜画廊",
    "theme": "灵感源自文森特·梵高的画作、生平与遗产。跟随 Johanna 重读梵高写给弟弟提奥的书信，穿越荷兰乡村、巴黎、阿尔勒、杏树与麦田，让色彩重返灰暗大地。",
    "highlights": [
      "首个不使用「××季」命名的季节，也是首个以艺术家为主题的季节",
      "专属场景「星夜画廊（Starry Gallery）」，任务以梵高书信串联画作记忆",
      "四段记忆化身艺术展柜，带来 Draw（绘画）、Bask（沐光）等动作",
      "限定联动礼包含星夜耳环、鸦渡麦浪斗篷等，赛季结束后不返场"
    ],
    "spirits": [
      "乡野的回忆",
      "荷兰的回忆",
      "艺术的回忆",
      "欢乐的回忆",
      "《花瓶里的十五朵向日葵》（向导）"
    ],
    "spiritNote": "国服官方称「致梵高」，繁体常作「致梵谷」；向导为《花瓶里的十五朵向日葵》。"
  },
  {
    "id": 31,
    "icon": "./sky/icons/season-31.webp",
    "nameZh": "珍珠季",
    "nameEn": "Season of Pearl",
    "year": 2026,
    "start": "2026-10-22",
    "end": "2027-01-13",
    "endExpected": true,
    "ongoing": true,
    "gifts": [
      {
        "key": "s31-g1",
        "name": "珍珠季头饰",
        "category": "毕业发饰",
        "image": "sky/gifts/s31-g1.webp",
        "imageKind": "icon"
      },
      {
        "key": "s31-g2",
        "name": "珍珠季双人聊天椅",
        "category": "毕业小型家具",
        "image": "sky/gifts/s31-g2.webp",
        "imageKind": "icon"
      },
      {
        "key": "s31-g3",
        "name": "珍珠季波浪斗篷",
        "category": "毕业斗篷",
        "image": "sky/gifts/s31-g3.webp",
        "imageKind": "icon"
      }
    ],
    "location": "老渔夫的小岛 · 远海",
    "theme": "结识老渔夫，聆听他的故事，一同踏上大海上的冒险；航海、寻珠，讲述穿越至暗之后仍不低头的倔强与勇气。",
    "highlights": [
      "海洋与航海主题：小岛、远海与老渔夫的小屋",
      "可跟随乌龟往返小岛与远海；完成任务后能在老渔夫家切换日出 / 夜晚",
      "共 6 个季节任务，登场角色包括迟疑渔翁、嬉闹孩童、炫耀商人与角力水手",
      "截至 2026 年 12 月，国服珍珠季仍在进行中"
    ],
    "spirits": [
      "迟疑渔翁",
      "嬉闹孩童",
      "炫耀商人",
      "角力水手",
      "渔翁的灯笼（向导）"
    ],
    "spiritNote": "国服珍珠季于 2026-10-22 开启，当前仍在进行中；以上先灵中文名依国服公告与国服 Wiki 核对。"
  }
];
