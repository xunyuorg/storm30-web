// 雨幕三十日 官方 1.0 技能书：74 位可选角色的结构化真实技能效果（由 engine.js 统一结算）。
// a = 主动：cd(小时)、dur(游戏分钟)、instant/buff/special 字段；p = 被动：每个字段都由引擎真实实现。
export const SKILL_BOOK = {
 "coppelia": {
  "a": {
   "n": "发条咏叹",
   "t": "拧紧发条：获得可抵挡 60 点回溯的发条护盾；6 小时内移动速度+40%。",
   "cd": 11.5,
   "ward": 60,
   "dur": 360,
   "buff": {
    "speed": 0.4
   }
  },
  "p": {
   "n": "机械关节",
   "t": "每场暴雨开始时自动上紧发条，获得可抵挡 30 点回溯的发条护盾。",
   "wardOnStorm": 30
  }
 },
 "kakania": {
  "a": {
   "n": "共情诊疗",
   "t": "为最近的同伴信任+12；自身精神+20、体力+12。",
   "cd": 10.5,
   "instant": {
    "trustNearest": 12,
    "morale": 20,
    "stamina": 12
   }
  },
  "p": {
   "n": "医者仁心",
   "t": "交谈获得的信任+30%；药剂恢复效果+30%。",
   "trust": 0.3,
   "med": 0.3
  }
 },
 "hissabeth": {
  "a": {
   "n": "群思低语",
   "t": "立刻获得下一次暴雨的精确落点、半径与倒计时（持续 8 小时），推进 1 条核素 R 线索；下一次搜寻必定触发事件。",
   "cd": 8.5,
   "revealMin": 480,
   "clue": 1,
   "eventGuarantee": 1
  },
  "p": {
   "n": "多重思维",
   "t": "所有暴雨预警提前 1 小时；搜寻产出+25%。",
   "warnMin": 60,
   "search": 0.25
  }
 },
 "stranger": {
  "a": {
   "n": "潜光",
   "t": "3 小时内完全免疫暴雨回溯；若期间有暴雨结束，立即推进 1 条核素 R 线索，精神+15。",
   "cd": 11,
   "dur": 180,
   "buff": {
    "immuneStorm": true,
    "stormEndClue": 1,
    "stormEndMorale": 15
   }
  },
  "p": {
   "n": "暗处行走",
   "t": "夜间每次搜寻额外精神+4；夜间回溯消退速度+30%。",
   "nightSearchMorale": 4,
   "nightSubside": 0.3
  }
 },
 "thirtyseven": {
  "a": {
   "n": "霍夫曼演算",
   "t": "推进 1 条核素 R 线索；本局内霍夫曼结成功概率永久+1%（可叠加，最高提升至 73%）；3 小时内暴雨预警提前 3 小时。",
   "cd": 10,
   "dur": 180,
   "buff": {
    "warnMin": 180
   },
   "clue": 1,
   "knotStacks": 1,
   "knotCap": 0.73
  },
  "p": {
   "n": "第八个交叉点",
   "t": "暴雨预警提前 1 小时；霍夫曼结成功概率提升至 6%。",
   "warnMin": 60,
   "knotChance": 0.06
  }
 },
 "blackdwarf": {
  "a": {
   "n": "星象校准",
   "t": "揭示下一次暴雨的落点与半径，并获得核素 R 区域的永久方向提示。",
   "cd": 10,
   "revealMin": 480,
   "starHint": true
  },
  "p": {
   "n": "观星者",
   "t": "夜间移动速度+25%；每 3 次暴雨结束后，必得 1 条核素 R 线索。",
   "nightSpeed": 0.25,
   "stormCycleClue": {
    "every": 3,
    "clue": 1
   }
  }
 },
 "mercuria": {
  "a": {
   "n": "水银疾行",
   "t": "4 小时内移动速度+65%，雨后回溯消退速度+50%。",
   "cd": 11.5,
   "dur": 240,
   "buff": {
    "speed": 0.65,
    "wetDecay": 0.5
   }
  },
  "p": {
   "n": "流浪直觉",
   "t": "暴雨预警提前 1 小时；周围没有其他存活角色时，移动速度+20%。",
   "warnMin": 60,
   "aloneSpeed": 0.2
  }
 },
 "drake": {
  "a": {
   "n": "骑士拆解",
   "t": "改造下一次撑开的平衡伞，使其不受暴雨强度削弱、完整抵挡 4 小时暴雨；同时获得可抵挡 25 点回溯的备用护盾。",
   "cd": 10,
   "ward": 25,
   "nextUmbrellaFull": true
  },
  "p": {
   "n": "随身工具箱",
   "t": "每次撑开平衡伞时，立即清除 20 点回溯值。",
   "umbrellaCleanse": 20
  }
 },
 "ulrich": {
  "a": {
   "n": "数据采样",
   "t": "记录雨量并推进 1 条核素 R 线索，揭示下一次暴雨 8 小时；接下来 5 次搜寻每次额外精神+3。",
   "cd": 9.5,
   "revealMin": 480,
   "clue": 1,
   "afterSearch": {
    "charges": 5,
    "morale": 3
   }
  },
  "p": {
   "n": "严谨记录",
   "t": "每次推进核素 R 线索时，额外精神+6，并获得 1 份药剂（每局最多触发 4 次）。",
   "clueReward": {
    "morale": 6,
    "medicine": 1,
    "max": 4
   }
  }
 },
 "lucy": {
  "a": {
   "n": "效率协议",
   "t": "体力+15；接下来 2 次搜寻产出翻倍。",
   "cd": 9,
   "instant": {
    "stamina": 15
   },
   "doubleSearch": 2
  },
  "p": {
   "n": "为明日",
   "t": "常驻搜寻产出+15%；每存活 1 天，搜寻产出额外+1.5%（最多+24%）。",
   "search": 0.15,
   "dailySearch": 0.015,
   "dailySearchCap": 0.24
  }
 },
 "hujisheng": {
  "a": {
   "n": "林间庇护",
   "t": "展开根须屏障：4 小时内回溯累积-70%，雨后回溯消退+30%。",
   "cd": 11.5,
   "dur": 240,
   "buff": {
    "wet": 0.7,
    "wetDecay": 0.3
   }
  },
  "p": {
   "n": "森林之友",
   "t": "夜间移动速度+15%；暴雨预警提前 1 小时。",
   "nightSpeed": 0.15,
   "warnMin": 60
  }
 },
 "aisilin": {
  "a": {
   "n": "梦境放映",
   "t": "精神+100；但接下来的 4 小时内无法移动。",
   "cd": 14.5,
   "instant": {
    "morale": 100
   },
   "rootMin": 240
  },
  "p": {
   "n": "现实的迷恋",
   "t": "事件正向精神/物资收益+25%；常驻移动速度+20%。",
   "event": 0.25,
   "speed": 0.2
  }
 },
 "dianjishi": {
  "a": {
   "n": "秩序构筑",
   "t": "重整防线：6 小时内回溯累积-40%；立即获得 1 把平衡伞（不超过 5 把上限）。",
   "cd": 11,
   "dur": 360,
   "buff": {
    "wet": 0.4
   },
   "umbrellaGain": 1
  },
  "p": {
   "n": "蓝图在手",
   "t": "每场暴雨开始时，若平衡伞为 0 把，自动补回 1 把；搜寻产出+20%；体力消耗-8%。",
   "search": 0.2,
   "stamina": 0.08,
   "umbrellaRestockOnStorm": 1
  }
 },
 "huishengyao": {
  "a": {
   "n": "晴日之歌",
   "t": "精神+15；6 小时内回溯累积-45%、精神消耗减半，且持续期间每场暴雨结束额外精神+10。",
   "cd": 14,
   "instant": {
    "morale": 15
   },
   "dur": 360,
   "buff": {
    "wet": 0.45,
    "moraleCost": 0.5,
    "stormEndMorale": 10
   }
  },
  "p": {
   "n": "歌声抚慰",
   "t": "每场暴雨结束后，所有存活同伴回溯值降低 20，自身精神+8。",
   "stormEndClearNpcWet": 20,
   "stormEndMorale": 8
  }
 },
 "heduonie": {
  "a": {
   "n": "享乐主义",
   "t": "体力+30、精神+25；接下来 3 次搜寻各额外获得 1 份食物，额外精神+5。",
   "cd": 13,
   "instant": {
    "stamina": 30,
    "morale": 25
   },
   "afterSearch": {
    "charges": 3,
    "morale": 5
   },
   "searchExtra": {
    "charges": 3,
    "food": 1
   }
  },
  "p": {
   "n": "此刻即永恒",
   "t": "精神高于 80 时，搜寻产出+30%。",
   "highMoraleSearch": {
    "at": 80,
    "bonus": 0.3
   }
  }
 },
 "lamona": {
  "a": {
   "n": "幽灵引路",
   "t": "幽灵替你引路：推进 1 条核素 R 线索，并使本局下一次发动主动技能不进入冷却（一次）。",
   "cd": 8,
   "clue": 1,
   "nextSkillFree": true
  },
  "p": {
   "n": "废屋中的耳朵",
   "t": "暴雨预警提前 1 小时；搜寻产出+15%；每场暴雨结束后获得 1 件随机收藏品。",
   "warnMin": 60,
   "search": 0.15,
   "stormEndCollectible": 1
  }
 },
 "lusijian": {
  "a": {
   "n": "剪纸成径",
   "t": "立刻脱身到最近的补给点：清除移动、回溯值降低 40 ，精神+10。",
   "cd": 11,
   "retreat": true,
   "wetCleanse": 40,
   "instant": {
    "morale": 10
   }
  },
  "p": {
   "n": "百年剪纸",
   "t": "回溯累积-8%；雨后回溯消退速度+40%。",
   "wet": 0.08,
   "subside": 0.4
  }
 },
 "chengheguang": {
  "a": {
   "n": "宾至如归",
   "t": "摆开茶席：精神+15；6 小时内接下来 3 次交谈，每次对方信任额外+5，并回赠 1 份食物。",
   "cd": 8.5,
   "instant": {
    "morale": 15
   },
   "dur": 360,
   "talkCharges": 3,
   "buff": {
    "talkTrustFlat": 5,
    "talkFood": 1
   }
  },
  "p": {
   "n": "待客热忱",
   "t": "分享食物或饮水时，对方信任额外+4、自身额外精神+3；初始食物+1。",
   "giftTrust": 4,
   "giftMorale": 3,
   "initial": {
    "food": 1
   }
  }
 },
 "maersha": {
  "a": {
   "n": "战地救护",
   "t": "体力+35、精神+15；接下来 2 场暴雨期间，回溯累积-70%。",
   "cd": 13,
   "instant": {
    "stamina": 35,
    "morale": 15
   },
   "stormCharges": 2,
   "buff": {
    "wet": 0.7
   }
  },
  "p": {
   "n": "趟火之姿",
   "t": "每场暴雨期间第一次使用药剂不消耗库存（战地药匣，每场暴雨限 1 次）。",
   "medFreePerStorm": 1
  }
 },
 "beier": {
  "a": {
   "n": "辉耀",
   "t": "8 小时内回溯累积-55%、移动速度+30%、回溯消退速度+50%。",
   "cd": 12.5,
   "dur": 480,
   "buff": {
    "wet": 0.55,
    "speed": 0.3,
    "wetDecay": 0.5
   }
  },
  "p": {
   "n": "命运青睐",
   "t": "每次获得收藏品时，品质若为绿则提升为蓝；事件正向精神/物资收益+30%。",
   "event": 0.3,
   "collectibleUpgradeMin": "blue"
  }
 },
 "lanshoupa": {
  "a": {
   "n": "恐怖故事",
   "t": "讲述一段雨夜旧闻：所有存活同伴立即警觉（下一场暴雨必定逃离），预警中位于雨圈内者立刻撤离；所有存活同伴精神+15、体力+10，对你的信任+8；你精神+20。",
   "cd": 18,
   "alertAll": true,
   "instant": {
    "morale": 20,
    "trustAll": 8
   },
   "npcMorale": 15,
   "npcStamina": 10
  },
  "p": {
   "n": "恐惧收藏家",
   "t": "回溯累积-20%；夜间移动速度+12%。",
   "wet": 0.2,
   "nightSpeed": 0.12
  }
 },
 "dudugu": {
  "a": {
   "n": "不祥预兆",
   "t": "敲响骨杖：推进 1 条核素 R 线索，并令当前/下一场暴雨的持续时间缩短 30%。",
   "cd": 10,
   "clue": 1,
   "shortenStorm": 0.3
  },
  "p": {
   "n": "毒舌关照",
   "t": "提醒避雨时信任额外+5；被你提醒过的同伴本场暴雨回溯累积-30%。",
   "warnTrustBonus": 5,
   "warnedNpcWet": 0.3
  }
 },
 "malianna": {
  "a": {
   "n": "破晓一击",
   "t": "劈开雨云：令当前/下一场暴雨半径缩小 35%，并立即清除自身 40 点回溯值、精神+20。",
   "cd": 11.5,
   "shrinkStorm": 0.35,
   "wetCleanse": 40,
   "instant": {
    "morale": 20
   }
  },
  "p": {
   "n": "向阳而生",
   "t": "回溯值每增加 2.5 点，体力+1（破晓斗志，40% 转化）。",
   "wetToStamina": 0.4
  }
 },
 "xiaoruiannong": {
  "a": {
   "n": "护鸟之翼",
   "t": "让最近的 3 位存活同伴获得避雨警觉（下一场暴雨必定逃离）并各获得信任+3；自身精神+15。",
   "cd": 8.5,
   "alertNearest": {
    "count": 3,
    "trust": 3
   },
   "instant": {
    "morale": 15
   }
  },
  "p": {
   "n": "善良的守护",
   "t": "交谈信任+30%；交谈时额外精神+5。",
   "trust": 0.3,
   "chatMorale": 5
  }
 },
 "kupeihuahuan": {
  "a": {
   "n": "花环祝祷",
   "t": "获得 1 份食物与 1 份药剂，所有存活同伴信任+5，并获得可抵挡 25 点回溯的花环护盾；8 小时内搜寻时发现核素 R 线索的概率+60%。",
   "cd": 9.5,
   "instant": {
    "food": 1,
    "medicine": 1,
    "trustAll": 5
   },
   "dur": 480,
   "buff": {
    "searchClue": 0.6
   },
   "ward": 25
  },
  "p": {
   "n": "自然祝愿",
   "t": "食用食物或饮用清水时，有 35% 概率返还 1 份（自然回馈）。",
   "consumeRefund": {
    "chance": 0.35,
    "items": [
     "food",
     "water"
    ]
   }
  }
 },
 "beifangshaoge": {
  "a": {
   "n": "理线成网",
   "t": "立刻推进 1 条核素 R 线索；12 小时内的下一次暴雨预警额外提前 3 小时。",
   "cd": 8,
   "clue": 1,
   "warnBoostMin": 180,
   "warnBoostDur": 720
  },
  "p": {
   "n": "丝线观测",
   "t": "补给点的搜寻冷却时间缩短 30%。",
   "siteCooldownMul": 0.7
  }
 },
 "liangyue": {
  "a": {
   "n": "听雷",
   "t": "若暴雨尚未降临，令下一场暴雨延后 3 小时；6 小时内回溯累积-30%。",
   "cd": 10,
   "delayStormMin": 180,
   "dur": 360,
   "buff": {
    "wet": 0.3
   }
  },
  "p": {
   "n": "梦中的雷声",
   "t": "暴雨预警提前 1.5 小时；精神消耗-25%。",
   "warnMin": 90,
   "morale": 0.25
  }
 },
 "baifuzhang": {
  "a": {
   "n": "全押",
   "t": "押上筹码：体力+15；6 小时内搜寻产出+60%、事件正向收益+50%，但回溯累积+15%。",
   "cd": 17.5,
   "instant": {
    "stamina": 15
   },
   "dur": 360,
   "buff": {
    "search": 0.6,
    "event": 0.5,
    "wet": -0.15
   }
  },
  "p": {
   "n": "赌场明星",
   "t": "每次搜寻有 20% 概率获得双倍物资（幸运筹码）。",
   "searchJack": {
    "chance": 0.2,
    "mul": 2
   }
  }
 },
 "molideer": {
  "a": {
   "n": "锐意督战",
   "t": "4 小时内体力、精神消耗减半，移动速度+30%，回溯累积-30%。",
   "cd": 12,
   "dur": 240,
   "buff": {
    "staminaCost": 0.5,
    "moraleCost": 0.5,
    "speed": 0.3,
    "wet": 0.3
   }
  },
  "p": {
   "n": "督战余韵",
   "t": "每场暴雨结束后，所有存活同伴信任+4；自身精神消耗-20%。",
   "stormEndTrustAll": 4,
   "morale": 0.2
  }
 },
 "nautika": {
  "a": {
   "n": "极北星图",
   "t": "揭示下一场暴雨落点；5 小时内移动速度+30%、搜寻产出+20%。",
   "cd": 10.5,
   "revealMin": 480,
   "dur": 300,
   "buff": {
    "speed": 0.3,
    "search": 0.2
   }
  },
  "p": {
   "n": "极夜守望",
   "t": "暴雨预警提前 1.5 小时；夜间移动速度+15%；本局首次回溯值达到 90 时立即清空回溯值，并在接下来 4 小时内回溯累积-50%。",
   "warnMin": 90,
   "nightSpeed": 0.15,
   "firstWet90": {
    "clear": true,
    "dur": 240,
    "wet": 0.5
   }
  }
 },
 "narcissus": {
  "a": {
   "n": "完美自赏",
   "t": "体力+30、精神+25，5 小时内搜寻产出+35%、事件正向收益+15%。",
   "cd": 15,
   "dur": 300,
   "instant": {
    "stamina": 30,
    "morale": 25
   },
   "buff": {
    "search": 0.35,
    "event": 0.15
   }
  },
  "p": {
   "n": "水中倒影",
   "t": "事件正向收益+20%；每搜寻 1 次，本局内事件正向收益永久+2%（最多+20%）。",
   "event": 0.2,
   "perSearchEvent": 0.02,
   "perSearchEventCap": 0.2
  }
 },
 "luolunzi": {
  "a": {
   "n": "蝴蝶效应",
   "t": "揭示下一场暴雨的落点与半径 6 小时，并推进 1 条核素 R 线索。",
   "cd": 8,
   "revealMin": 360,
   "clue": 1
  },
  "p": {
   "n": "精密蝶翼",
   "t": "暴雨预警提前 2 小时；每次暴雨预警开始时精神+6。",
   "warnMin": 120,
   "warnMorale": 6
  }
 },
 "noire": {
  "a": {
   "n": "导演剪辑",
   "t": "12 小时内移动速度降低 25%，但期间内不受暴雨回溯影响。",
   "cd": 20,
   "dur": 720,
   "buff": {
    "speed": -0.25,
    "immuneStorm": true
   }
  },
  "p": {
   "n": "蒙太奇",
   "t": "回溯累积-22%；每次暴雨结束后精神+6。",
   "wet": 0.22,
   "stormEndMorale": 6
  }
 },
 "six": {
  "a": {
   "n": "六字箴言",
   "t": "6 小时内回溯累积-45%；持续期间你的平衡伞抵抗暴雨强度削减+20%。",
   "cd": 11,
   "dur": 360,
   "buff": {
    "wet": 0.45,
    "umbrellaIntensityResist": 0.2
   }
  },
  "p": {
   "n": "语言的边界",
   "t": "每场暴雨首次撑开平衡伞时，额外展开可抵挡 15 点回溯的护盾；搜寻产出+30%。",
   "search": 0.3,
   "umbrellaWardFirst": 15
  }
 },
 "lopera": {
  "a": {
   "n": "狂热游戏",
   "t": "精神+12；5 小时内移动速度+35%、精神消耗-35%。",
   "cd": 10.5,
   "dur": 300,
   "instant": {
    "morale": 12
   },
   "buff": {
    "speed": 0.35,
    "moraleCost": 0.35
   }
  },
  "p": {
   "n": "冒险家直觉",
   "t": "搜寻产出+25%；每场暴雨结束后精神+4。",
   "search": 0.25,
   "stormEndMorale": 4
  }
 },
 "charon": {
  "a": {
   "n": "摆渡人",
   "t": "6 小时内，若有角色被暴雨回溯，则掉落其剩余物资并高亮显示（可被其他角色捡走）；期间自身回溯累积-30%。",
   "cd": 9.5,
   "dur": 360,
   "buff": {
    "dropOnDissolve": true,
    "wet": 0.3
   }
  },
  "p": {
   "n": "彼岸渡资",
   "t": "获得其他角色掉落的物资+40%；雨后回溯消退速度+20%。",
   "dropGain": 0.4,
   "subside": 0.2
  }
 },
 "brume": {
  "a": {
   "n": "赛道疾驰",
   "t": "4 小时内移动速度+65%，并无视疲惫带来的减速。",
   "cd": 11,
   "dur": 240,
   "buff": {
    "speed": 0.65,
    "ignoreExhaustion": true
   }
  },
  "p": {
   "n": "雨线预判",
   "t": "暴雨预警提前 3 小时；每次暴雨预警开始时体力+8。",
   "warnMin": 180,
   "warnStamina": 8
  }
 },
 "gaosiniao": {
  "a": {
   "n": "告死预言",
   "t": "推进 1 条核素 R 线索；6 小时内预警提前 2 小时，回溯累积-35%。",
   "cd": 10.5,
   "dur": 360,
   "clue": 1,
   "buff": {
    "warnMin": 120,
    "wet": 0.35
   }
  },
  "p": {
   "n": "燃尽的羽毛",
   "t": "处于暴雨区域时，移动速度+50%。",
   "stormSpeed": 0.5
  }
 },
 "weixiukai": {
  "a": {
   "n": "骑士誓约",
   "t": "体力+10；令最近的存活同伴回溯值降低 25、信任+8；下一次撑开平衡伞时，令这位同伴额外获得 2 小时庇护。",
   "cd": 10,
   "nearestNpc": {
    "trust": 8,
    "wetCleanse": 25
   },
   "instant": {
    "stamina": 10
   },
   "umbrellaAllyGuardMin": 120
  },
  "p": {
   "n": "不锈之誓",
   "t": "若你在整场暴雨中从未进入雨幕圈，暴雨结束后体力+15、精神+8。",
   "cleanStormReward": {
    "stamina": 15,
    "morale": 8
   }
  }
 },
 "barcarola": {
  "a": {
   "n": "海浪四重奏",
   "t": "精神+10，获得食物、饮水、药剂各 1 份；接下来的 4 次搜寻依次额外获得食物+1、饮水+1、药剂+1、精神+3（四重奏）。",
   "cd": 10,
   "instant": {
    "food": 1,
    "water": 1,
    "medicine": 1,
    "morale": 10
   },
   "etudeQueue": [
    {
     "food": 1
    },
    {
     "water": 1
    },
    {
     "medicine": 1
    },
    {
     "morale": 3
    }
   ]
  },
  "p": {
   "n": "风与浪的合奏",
   "t": "每次饮用清水后，下一次搜寻产出+15%（可叠加，最多+30%）。",
   "waterNextSearch": 0.15,
   "waterNextMax": 0.3
  }
 },
 "vila": {
  "a": {
   "n": "风笛战地医",
   "t": "吹响风笛：所有存活同伴回溯值降低 15、信任+3；6 小时内食物、饮水与药剂恢复效果+50%。",
   "cd": 13,
   "clearNpcWetness": 15,
   "instant": {
    "trustAll": 3
   },
   "dur": 360,
   "buff": {
    "eat": 0.5,
    "med": 0.5
   }
  },
  "p": {
   "n": "药草口袋",
   "t": "使用药剂时额外恢复健康+6；背包里没有药剂时，移动速度+15%。",
   "emptyMedSpeed": 0.15,
   "medBonusHealth": 6
  }
 },
 "aleph": {
  "a": {
   "n": "思想实验",
   "t": "令时间与暴雨凝滞 6 秒；接下来 1 小时内移动速度+60%，无视疲惫，精神+12。",
   "cd": 10,
   "freeze": 6,
   "dur": 60,
   "instant": {
    "morale": 12
   },
   "buff": {
    "speed": 0.6,
    "ignoreExhaustion": true
   }
  },
  "p": {
   "n": "边界之书",
   "t": "事件正向精神/物资收益+25%；与同伴交谈获得的信任+50%。",
   "event": 0.25,
   "trust": 0.5
  }
 },
 "spathodea": {
  "a": {
   "n": "拳台热浪",
   "t": "精神+25、体力+15；4 小时内移动速度+35%、搜寻产出+40%。",
   "cd": 14,
   "dur": 240,
   "instant": {
    "morale": 25,
    "stamina": 15
   },
   "buff": {
    "speed": 0.35,
    "search": 0.4
   }
  },
  "p": {
   "n": "甜巧克力",
   "t": "搜寻产出时，有 20% 概率获得甜巧克力：体力+12、精神+12；事件正向收益+10%。",
   "chocolate": {
    "chance": 0.2,
    "stamina": 12,
    "morale": 12
   },
   "event": 0.1
  }
 },
 "melania": {
  "a": {
   "n": "怪盗清单",
   "t": "翻开怪盗清单：使最近的 2 处冷却中的补给点立刻恢复库存，并进入「满载」状态——接下来在该处的搜寻有 50% 概率额外获得 1 份食物或饮水；自身精神+12。",
   "cd": 8,
   "resetSites": 2,
   "charged": true,
   "instant": {
    "morale": 12
   }
  },
  "p": {
   "n": "备用方案",
   "t": "搜寻产出+20%；每次搜寻触发事件时精神+5。",
   "search": 0.2,
   "eventMorale": 5
  }
 },
 "argus": {
  "a": {
   "n": "猎手追迹",
   "t": "推进 1 条核素 R 线索；7 小时内移动速度+35%、回溯累积-45%、搜寻产出+30%。",
   "cd": 16.5,
   "dur": 420,
   "clue": 1,
   "buff": {
    "speed": 0.35,
    "wet": 0.45,
    "search": 0.3
   }
  },
  "p": {
   "n": "百眼追迹",
   "t": "事件正向精神/物资收益+20%；精神消耗-20%。",
   "event": 0.2,
   "morale": 0.2
  }
 },
 "getian": {
  "a": {
   "n": "骨笛和声",
   "t": "吹奏骨笛 8 小时：移速+20%；每当你进入一处尚未回访的补给点 3 格范围，自动恢复其库存并标出（每处补给点一次）。",
   "cd": 10,
   "dur": 480,
   "buff": {
    "visitRestock": true,
    "speed": 0.2
   }
  },
  "p": {
   "n": "山林旧友",
   "t": "没有暴雨时，回溯消退速度+50%。",
   "calmDecay": 0.5
  }
 },
 "marcus": {
  "a": {
   "n": "书页间章",
   "t": "令时间与暴雨凝滞 4 秒；接下来 4 小时内移动速度+30%，精神消耗减半。",
   "cd": 10,
   "freeze": 4,
   "dur": 240,
   "buff": {
    "speed": 0.3,
    "moraleCost": 0.5
   }
  },
  "p": {
   "n": "字里行间",
   "t": "事件正向精神/物资收益+25%；与同伴交谈获得的信任+30%；搜寻时发现核素 R 线索的概率+10%。",
   "event": 0.25,
   "trust": 0.3,
   "searchClue": 0.1
  }
 },
 "eternity": {
  "a": {
   "n": "永恒晚宴",
   "t": "精神+15；6 小时内回溯累积-45%，且每当有同伴被暴雨回溯，你体力+10、精神+10，回溯值降低 15。",
   "cd": 14,
   "instant": {
    "morale": 15
   },
   "dur": 360,
   "buff": {
    "wet": 0.45,
    "dissolveSiphon": {
     "morale": 10,
     "stamina": 10,
     "wet": -15
    }
   }
  },
  "p": {
   "n": "不老的心",
   "t": "每个新的游戏日，精神+12、体力+8。",
   "dailyDawn": {
    "morale": 12,
    "stamina": 8
   }
  }
 },
 "ezra": {
  "a": {
   "n": "蘑菇生日宴",
   "t": "精神+15，获得 2 份食物；接下来 6 小时内前 4 次食用食物或饮用清水不消耗库存。",
   "cd": 9.5,
   "instant": {
    "morale": 15,
    "food": 2
   },
   "freeConsume": 4,
   "freeConsumeDur": 360
  },
  "p": {
   "n": "随身野餐篮",
   "t": "背包里每有 1 份食物，回溯消退速度+10%（最多计入 3 份）。",
   "foodDecay": {
    "per": 0.1,
    "max": 3
   }
  }
 },
 "jessica": {
  "a": {
   "n": "林间捉迷藏",
   "t": "立刻脱身到最近的补给点：回溯值降低 40、精神+10；并留下 1 个林间替身：本局下一次将因暴雨或霍夫曼结溶解时，替身代你承受，清除回溯并传送回最近补给点。",
   "cd": 11.5,
   "retreat": true,
   "wetCleanse": 40,
   "instant": {
    "morale": 10
   },
   "decoy": 1
  },
  "p": {
   "n": "小鹿的直觉",
   "t": "回溯累积-10%；搜寻产出+12%。",
   "wet": 0.1,
   "search": 0.12
  }
 },
 "nuogeqingzhi": {
  "a": {
   "n": "移栽新荫",
   "t": "6 小时内回溯累积-65%、雨后回溯消退+50%、搜寻产出+15%；同时令最近的 2 处补给点恢复并标记。",
   "cd": 16.5,
   "dur": 360,
   "resetSites": 2,
   "revealNearSites": 2,
   "buff": {
    "wet": 0.65,
    "wetDecay": 0.5,
    "search": 0.15
   }
  },
  "p": {
   "n": "雨后抽芽",
   "t": "每场暴雨结束后若存活，获得 1 份食物、体力+8、精神+5。",
   "stormEndReward": {
    "food": 1,
    "stamina": 8,
    "morale": 5
   }
  }
 },
 "perchta": {
  "a": {
   "n": "夜祷缝衣",
   "t": "6 小时内回溯累积-60%、暴雨预警提前 90 分钟；令所有存活同伴解除恐慌、本场暴雨必定警觉逃离，并令全体信任+6。",
   "cd": 13.5,
   "dur": 360,
   "instant": {
    "trustAll": 6
   },
   "calmNpcs": true,
   "buff": {
    "wet": 0.6,
    "warnMin": 90
   }
  },
  "p": {
   "n": "守夜人的针线",
   "t": "夜间移动速度+18%；回溯消退速度+25%；夜间精神消耗-20%。",
   "nightSpeed": 0.18,
   "subside": 0.25,
   "nightMorale": 0.2
  }
 },
 "pickles": {
  "a": {
   "n": "循迹",
   "t": "标出并恢复最近 3 处补给点；接下来 2 次搜寻必定各推进 1 条核素 R 线索。",
   "cd": 8.5,
   "revealNearSites": 3,
   "resetSites": 3,
   "clueCharges": 2
  },
  "p": {
   "n": "好鼻尖",
   "t": "搜寻产出+15%；搜寻时发现核素 R 线索的概率+12%；食物与饮水恢复效果+10%。",
   "search": 0.15,
   "searchClue": 0.12,
   "eat": 0.1
  }
 },
 "jiuniang": {
  "a": {
   "n": "醉花阴",
   "t": "获得 1 份食物；5 小时内精神消耗-40%、移动速度+25%、搜寻产出+20%。",
   "cd": 11,
   "dur": 300,
   "instant": {
    "food": 1
   },
   "buff": {
    "moraleCost": 0.4,
    "speed": 0.25,
    "search": 0.2
   }
  },
  "p": {
   "n": "月下酿",
   "t": "夜间搜寻产出+20%；喝饮水额外体力+4；精神消耗-12%。",
   "nightSearch": 0.2,
   "drinkStamina": 4,
   "morale": 0.12
  }
 },
 "semmelweis": {
  "a": {
   "n": "晨约",
   "t": "体力+15；8 小时内每完成 1 次搜寻，额外精神+3，并获得 1 份饮水（最多触发 3 次）。",
   "cd": 9,
   "instant": {
    "stamina": 15
   },
   "afterSearch": {
    "charges": 3,
    "morale": 3,
    "water": 1
   }
  },
  "p": {
   "n": "独处者",
   "t": "周围没有其他存活角色时，搜寻产出+20%；回溯累积-10%。",
   "soloSearch": 0.2,
   "wet": 0.1
  }
 },
 "hongnujian": {
  "a": {
   "n": "音爆航迹",
   "t": "3 小时内移动速度+60%，无视疲惫减速，回溯累积-25%；精神+10。",
   "cd": 12,
   "dur": 180,
   "instant": {
    "morale": 10
   },
   "buff": {
    "speed": 0.6,
    "ignoreExhaustion": true,
    "wet": 0.25
   }
  },
  "p": {
   "n": "王牌飞行员",
   "t": "暴雨预警提前 2 小时；处于暴雨预警阶段时，移动速度+15%。",
   "warnMin": 120,
   "warnSpeed": 0.15
  }
 },
 "sufubi": {
  "a": {
   "n": "改良配方",
   "t": "立刻获得 2 份药剂；接下来 3 次使用药剂时，每次额外恢复健康+20。",
   "cd": 10,
   "instant": {
    "medicine": 2
   },
   "medCharges": {
    "charges": 3,
    "health": 20
   }
  },
  "p": {
   "n": "随身糖盒",
   "t": "药剂恢复效果+15%；每次搜寻有 25% 概率额外获得 1 份药剂。",
   "med": 0.15,
   "searchBonusItem": {
    "chance": 0.25,
    "item": "medicine",
    "amount": 1
   }
  }
 },
 "anala": {
  "a": {
   "n": "纯真号令",
   "t": "立刻获得所有存活同伴信任+10；6 小时内每次交谈额外精神+4、额外获得信任+5。",
   "cd": 8.5,
   "instant": {
    "trustAll": 10
   },
   "dur": 360,
   "buff": {
    "talkMorale": 4,
    "talkTrust": 5
   }
  },
  "p": {
   "n": "被爱着的孩子",
   "t": "交谈信任+30%；分享食物或饮水时自身额外精神+5；事件正向收益+10%。",
   "trust": 0.3,
   "giftMorale": 5,
   "event": 0.1
  }
 },
 "fatutu": {
  "a": {
   "n": "拾潮",
   "t": "令最近 2 处冷却中的补给点立刻恢复并获额外增益；5 小时内回溯累积-45%、雨后回溯消退+50%；精神+8、获得 2 份饮水。",
   "cd": 14.5,
   "resetSites": 2,
   "charged": true,
   "instant": {
    "morale": 8,
    "water": 2
   },
   "dur": 300,
   "buff": {
    "wet": 0.45,
    "wetDecay": 0.5
   }
  },
  "p": {
   "n": "贝壳记账",
   "t": "每场暴雨结束后若存活，获得 1 份食物与 1 份饮水，精神+4；食物与饮水恢复效果+12%。",
   "stormEndReward": {
    "food": 1,
    "water": 1,
    "morale": 4
   },
   "eat": 0.12
  }
 },
 "tumaoshoudai": {
  "a": {
   "n": "催化手袋",
   "t": "立刻获得 1 份药剂、精神+15；5 小时内药剂恢复效果+60%，精神消耗-30%。",
   "cd": 12,
   "dur": 300,
   "instant": {
    "medicine": 1,
    "morale": 15
   },
   "buff": {
    "med": 0.6,
    "moraleCost": 0.3
   }
  },
  "p": {
   "n": "实验体体质",
   "t": "药剂恢复效果+35%；回溯累积-12%；体力消耗-10%；夜间移动速度-12%。",
   "med": 0.35,
   "wet": 0.12,
   "stamina": 0.1,
   "nightSpeed": -0.12
  }
 },
 "babel": {
  "a": {
   "n": "高塔奠基",
   "t": "8 小时内回溯累积-55%；持续期间每场暴雨结束后找回 1 把平衡伞（最多补回 2 把，库存上限 5 把）。",
   "cd": 12.5,
   "dur": 480,
   "buff": {
    "wet": 0.55
   },
   "stormUmbrellaCharges": 2
  },
  "p": {
   "n": "野心蓝图",
   "t": "每持有 1 把未使用的平衡伞，搜寻产出+8%（最多+24%），并额外抵抗 5% 的暴雨强度削减（最多 15%）。",
   "umbrellaSearch": {
    "per": 0.08,
    "max": 3
   },
   "umbrellaResistHeld": {
    "per": 0.05,
    "maxHeld": 3
   }
  }
 },
 "xingti": {
  "a": {
   "n": "全城点播",
   "t": "所有存活同伴回溯值降低 40、信任+5；6 小时内搜寻产出+25%，精神消耗-25%。",
   "cd": 12,
   "clearNpcWetness": 40,
   "instant": {
    "trustAll": 5
   },
   "dur": 360,
   "buff": {
    "search": 0.25,
    "moraleCost": 0.25
   }
  },
  "p": {
   "n": "自由频率",
   "t": "每场暴雨结束后若存活，精神+12；所有暴雨预警提前 1 小时。",
   "stormEndMorale": 12,
   "warnMin": 60
  }
 },
 "recoleta": {
  "a": {
   "n": "唯一读者",
   "t": "接下来 3 次搜寻必定触发事件；8 小时内事件正向精神与物资收益+50%。",
   "cd": 12.5,
   "eventGuarantee": 3,
   "dur": 480,
   "buff": {
    "event": 0.5
   }
  },
  "p": {
   "n": "纸页余温",
   "t": "事件正向收益+15%；每首次读到一个新事件，精神+5。",
   "event": 0.15,
   "eventFirstMorale": 5
  }
 },
 "yaxian": {
  "a": {
   "n": "枕下交换",
   "t": "将 1 份食物换成 2 份药剂（没有食物时只得到精神）；自身精神+15。",
   "cd": 9,
   "convert": {
    "from": "food",
    "to": "medicine",
    "need": 1,
    "give": 2
   },
   "instant": {
    "morale": 15
   }
  },
  "p": {
   "n": "夜访牙仙",
   "t": "夜间搜寻产出+20%；每经过 1 个新的游戏日，自动获得 1 份药剂。",
   "nightSearch": 0.2,
   "everyDayItem": {
    "item": "medicine",
    "amount": 1
   }
  }
 },
 "enigma": {
  "a": {
   "n": "悖论剥离",
   "t": "立刻清除自身 40 点回溯值；6 小时内回溯累积-45%，且无视低体力/低精神带来的减速。",
   "cd": 15.5,
   "wetCleanse": 40,
   "dur": 360,
   "buff": {
    "wet": 0.45,
    "ignoreExhaustion": true
   }
  },
  "p": {
   "n": "逻辑闭环",
   "t": "每场暴雨中第一次回溯值达到 50 时，立刻减少 25 点回溯值。",
   "thresholdWet": {
    "at": 50,
    "reduce": 25
   }
  }
 },
 "yeshumei": {
  "a": {
   "n": "莓果宴",
   "t": "令最近的 1 处补给点恢复库存；精神+20、体力+15；接下来 3 次搜寻额外各获得 1 份食物。",
   "cd": 11,
   "resetSites": 1,
   "instant": {
    "morale": 20,
    "stamina": 15
   },
   "searchExtra": {
    "charges": 3,
    "food": 1
   }
  },
  "p": {
   "n": "莓果饱腹",
   "t": "食物恢复效果+35%；每次食用食物额外精神+5。",
   "eat": 0.35,
   "foodMorale": 5
  }
 },
 "evelyn": {
  "a": {
   "n": "线索复原",
   "t": "让 2 处冷却中的补给点立刻恢复库存，并标出最近 2 处补给点；接下来 2 次搜寻额外获得食物+1、饮水+1。",
   "cd": 8.5,
   "resetSites": 2,
   "revealNearSites": 2,
   "searchFlat": {
    "count": 2,
    "food": 1,
    "water": 1
   }
  },
  "p": {
   "n": "证物链",
   "t": "每完成 2 次搜寻，推进 1 条核素 R 线索；交谈信任+20%。",
   "clueEverySearches": {
    "n": 2,
    "clue": 1
   },
   "trust": 0.2
  }
 },
 "igor": {
  "a": {
   "n": "军令如山",
   "t": "体力+15、精神+15；6 小时内移动速度+30%，体力消耗减半。",
   "cd": 13,
   "dur": 360,
   "instant": {
    "stamina": 15,
    "morale": 15
   },
   "buff": {
    "speed": 0.3,
    "staminaCost": 0.5
   }
  },
  "p": {
   "n": "铁血威望",
   "t": "开局所有存活同伴信任+8；交谈获得的信任+35%。",
   "trustStartAll": 8,
   "trust": 0.35
  }
 },
 "isolde": {
  "a": {
   "n": "安魂圆舞曲",
   "t": "精神+8；8 小时内回溯累积-40%、回溯消退速度+80%；持续期间每场暴雨结束精神+12。",
   "cd": 18.5,
   "dur": 480,
   "buff": {
    "wet": 0.4,
    "wetDecay": 0.8,
    "stormEndMorale": 12
   },
   "instant": {
    "morale": 8
   }
  },
  "p": {
   "n": "镜中肖像",
   "t": "每场暴雨结束后若存活，体力+12、精神+8。",
   "stormEndReward": {
    "stamina": 12,
    "morale": 8
   }
  }
 },
 "yuanlv": {
  "a": {
   "n": "星河逆行",
   "t": "揭示下一场暴雨的位置并令其延后 2 小时；4 小时内回溯消退速度+60%。",
   "cd": 10,
   "revealMin": 360,
   "delayStormMin": 120,
   "dur": 240,
   "buff": {
    "wetDecay": 0.6
   }
  },
  "p": {
   "n": "远方来客",
   "t": "夜间移动速度+15%；每经历 1 场暴雨，之后所有暴雨预警永久额外提前 15 分钟。",
   "nightSpeed": 0.15,
   "warnStackPerStorm": 15
  }
 },
 "flutterpage": {
  "a": {
   "n": "纸翼回信",
   "t": "令所有存活同伴回溯值降低 30、信任+5；自身获得可抵挡 70 点回溯的纸伞护盾。",
   "cd": 11,
   "clearNpcWetness": 30,
   "instant": {
    "trustAll": 5
   },
   "paperShield": 70
  },
  "p": {
   "n": "纸页边缘",
   "t": "每完成 1 次搜寻，获得 6 点可抵挡回溯的纸盾（最多储存 100 点）。",
   "searchPaperShield": {
    "gain": 6,
    "cap": 100
   }
  }
 },
 "shamane": {
  "a": {
   "n": "引路灵兽",
   "t": "揭示所有补给点与存活同伴位置 10 秒；接下来 2 次搜寻产出翻倍；精神+20。",
   "cd": 9.5,
   "revealAllSec": 10,
   "doubleSearch": 2,
   "instant": {
    "morale": 20
   }
  },
  "p": {
   "n": "长者的嗅觉",
   "t": "所有暴雨预警提前 2.5 小时；无暴雨时移动速度+10%。",
   "warnMin": 150,
   "calmSpeed": 0.1
  }
 },
 "j": {
  "a": {
   "n": "街区守望",
   "t": "6 小时内，自身与 3 格范围内同伴免疫暴雨回溯；自身回溯值不会超过 40。",
   "cd": 9,
   "dur": 360,
   "buff": {
    "auraImmuneNpc": true,
    "auraRadius": 3,
    "wetCap": 40
   }
  },
  "p": {
   "n": "街头口碑",
   "t": "开局所有存活同伴信任+6；交谈信任+25%；提醒避雨时信任额外+8。",
   "trustStartAll": 6,
   "trust": 0.25,
   "warnTrustBonus": 8
  }
 },
 "nimeng": {
  "a": {
   "n": "老街顺风车",
   "t": "本局内搜寻产出永久+3%，精神消耗永久-3%（最多叠加至 60%）；可反复发动。",
   "cd": 9,
   "stacks": {
    "search": 0.03,
    "moraleCost": 0.03,
    "cap": 0.6
   }
  },
  "p": {
   "n": "活地图",
   "t": "暴雨预警提前 2 小时；体力消耗-15%；回溯累积-15%。",
   "warnMin": 120,
   "stamina": 0.15,
   "wet": 0.15
  }
 }
};
