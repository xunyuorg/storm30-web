// 收藏品（造物集藏）：图标与名称来自《重返未来1999》“黄昏的音序·造物集藏”资源清单；按稳定哈希分层为五档品质。
// 品质：orange(彩/6星) > gold > purple > blue > green；分数固定为 20/10/5/3/2。
export const COLLECTIBLE_QUALITIES = {
  orange: { id: 'orange', name: '彩', order: 5, weight: 0.02, points: 20, color: '#ffb35c', glow: '#ff8a5a', label: '彩 · 6星品质' },
  gold:   { id: 'gold',   name: '金',   order: 4, weight: 0.08, points: 10, color: '#f4ce73', glow: '#e8b450' },
  purple: { id: 'purple', name: '紫',   order: 3, weight: 0.20, points: 5,  color: '#c39aff', glow: '#a570ff' },
  blue:   { id: 'blue',   name: '蓝',   order: 2, weight: 0.30, points: 3,  color: '#7fc8ff', glow: '#4aa6ff' },
  green:  { id: 'green',  name: '绿',   order: 1, weight: 0.40, points: 2,  color: '#86e4a5', glow: '#48cf7f' },
};
export const COLLECTIBLE_QUALITY_ORDER = ['orange', 'gold', 'purple', 'blue', 'green'];
export const COLLECTIBLES = [
 {
  "id": "8110021",
  "name": "粗壮术杖",
  "quality": "green",
  "icon": "assets/collectibles/8110021.webp"
 },
 {
  "id": "8110029",
  "name": "飞溅骨矢",
  "quality": "purple",
  "icon": "assets/collectibles/8110029.webp"
 },
 {
  "id": "8110030",
  "name": "干草叉",
  "quality": "orange",
  "icon": "assets/collectibles/8110030.webp"
 },
 {
  "id": "8110048",
  "name": "兽牙项链",
  "quality": "green",
  "icon": "assets/collectibles/8110048.webp"
 },
 {
  "id": "8110213",
  "name": "老拐杖",
  "quality": "green",
  "icon": "assets/collectibles/8110213.webp"
 },
 {
  "id": "8110307",
  "name": "纯金窗帘针",
  "quality": "green",
  "icon": "assets/collectibles/8110307.webp"
 },
 {
  "id": "8110312",
  "name": "裂骨牙钳",
  "quality": "purple",
  "icon": "assets/collectibles/8110312.webp"
 },
 {
  "id": "8110321",
  "name": "丰收石槌",
  "quality": "green",
  "icon": "assets/collectibles/8110321.webp"
 },
 {
  "id": "8110410",
  "name": "断裂龙趾",
  "quality": "gold",
  "icon": "assets/collectibles/8110410.webp"
 },
 {
  "id": "8110507",
  "name": "弯曲猎枪",
  "quality": "gold",
  "icon": "assets/collectibles/8110507.webp"
 },
 {
  "id": "8110616",
  "name": "簇生羊毛剪",
  "quality": "blue",
  "icon": "assets/collectibles/8110616.webp"
 },
 {
  "id": "8110716",
  "name": "幼熊爪",
  "quality": "green",
  "icon": "assets/collectibles/8110716.webp"
 },
 {
  "id": "8110805",
  "name": "电击自走榴弹",
  "quality": "purple",
  "icon": "assets/collectibles/8110805.webp"
 },
 {
  "id": "8120034",
  "name": "兔宝宝头套",
  "quality": "green",
  "icon": "assets/collectibles/8120034.webp"
 },
 {
  "id": "8120035",
  "name": "幸运饼干帽",
  "quality": "purple",
  "icon": "assets/collectibles/8120035.webp"
 },
 {
  "id": "8120047",
  "name": "罗勒蜜罐",
  "quality": "purple",
  "icon": "assets/collectibles/8120047.webp"
 },
 {
  "id": "8120104",
  "name": "丝绸方巾",
  "quality": "blue",
  "icon": "assets/collectibles/8120104.webp"
 },
 {
  "id": "8120110",
  "name": "仙子的祝福",
  "quality": "blue",
  "icon": "assets/collectibles/8120110.webp"
 },
 {
  "id": "8120208",
  "name": "奥格腾茶壶",
  "quality": "blue",
  "icon": "assets/collectibles/8120208.webp"
 },
 {
  "id": "8120216",
  "name": "皇家马蹄铁",
  "quality": "green",
  "icon": "assets/collectibles/8120216.webp"
 },
 {
  "id": "8120317",
  "name": "皇家马毛刷",
  "quality": "green",
  "icon": "assets/collectibles/8120317.webp"
 },
 {
  "id": "8120322",
  "name": "丰收石桶",
  "quality": "green",
  "icon": "assets/collectibles/8120322.webp"
 },
 {
  "id": "8120406",
  "name": "庇护之根",
  "quality": "green",
  "icon": "assets/collectibles/8120406.webp"
 },
 {
  "id": "8120416",
  "name": "槲寄生枝叶",
  "quality": "purple",
  "icon": "assets/collectibles/8120416.webp"
 },
 {
  "id": "8120512",
  "name": "胆小蒺藜",
  "quality": "green",
  "icon": "assets/collectibles/8120512.webp"
 },
 {
  "id": "8120610",
  "name": "纯金安眠手镜",
  "quality": "green",
  "icon": "assets/collectibles/8120610.webp"
 },
 {
  "id": "8120703",
  "name": "懒惰舞鞋",
  "quality": "green",
  "icon": "assets/collectibles/8120703.webp"
 },
 {
  "id": "8120704",
  "name": "忧郁舞鞋",
  "quality": "gold",
  "icon": "assets/collectibles/8120704.webp"
 },
 {
  "id": "8120705",
  "name": "野鹿花苞",
  "quality": "blue",
  "icon": "assets/collectibles/8120705.webp"
 },
 {
  "id": "8120808",
  "name": "纸箱",
  "quality": "purple",
  "icon": "assets/collectibles/8120808.webp"
 },
 {
  "id": "8120821",
  "name": "神秘的纸箱帽",
  "quality": "purple",
  "icon": "assets/collectibles/8120821.webp"
 },
 {
  "id": "8130018",
  "name": "药剂家腰带",
  "quality": "green",
  "icon": "assets/collectibles/8130018.webp"
 },
 {
  "id": "8130041",
  "name": "幸运“大”兔脚",
  "quality": "blue",
  "icon": "assets/collectibles/8130041.webp"
 },
 {
  "id": "8130103",
  "name": "银绸帕",
  "quality": "purple",
  "icon": "assets/collectibles/8130103.webp"
 },
 {
  "id": "8130107",
  "name": "铂金酣睡捕网",
  "quality": "blue",
  "icon": "assets/collectibles/8130107.webp"
 },
 {
  "id": "8130115",
  "name": "锈蚀小猪链",
  "quality": "green",
  "icon": "assets/collectibles/8130115.webp"
 },
 {
  "id": "8130203",
  "name": "舞会假面",
  "quality": "green",
  "icon": "assets/collectibles/8130203.webp"
 },
 {
  "id": "8130217",
  "name": "银剑胸针",
  "quality": "blue",
  "icon": "assets/collectibles/8130217.webp"
 },
 {
  "id": "8130303",
  "name": "轻盈粉盒",
  "quality": "green",
  "icon": "assets/collectibles/8130303.webp"
 },
 {
  "id": "8130315",
  "name": "口水喷瓶",
  "quality": "purple",
  "icon": "assets/collectibles/8130315.webp"
 },
 {
  "id": "8130403",
  "name": "蝉翼铜戒",
  "quality": "gold",
  "icon": "assets/collectibles/8130403.webp"
 },
 {
  "id": "8130404",
  "name": "嵌珠蝉形铜戒",
  "quality": "green",
  "icon": "assets/collectibles/8130404.webp"
 },
 {
  "id": "8130503",
  "name": "哼哼调调",
  "quality": "blue",
  "icon": "assets/collectibles/8130503.webp"
 },
 {
  "id": "8130504",
  "name": "哼哼歌谣",
  "quality": "green",
  "icon": "assets/collectibles/8130504.webp"
 },
 {
  "id": "8130505",
  "name": "二手打火机",
  "quality": "blue",
  "icon": "assets/collectibles/8130505.webp"
 },
 {
  "id": "8130603",
  "name": "谋财小偶",
  "quality": "blue",
  "icon": "assets/collectibles/8130603.webp"
 },
 {
  "id": "8130604",
  "name": "守财小偶",
  "quality": "blue",
  "icon": "assets/collectibles/8130604.webp"
 },
 {
  "id": "8130605",
  "name": "呕吐口袋",
  "quality": "purple",
  "icon": "assets/collectibles/8130605.webp"
 },
 {
  "id": "8130803",
  "name": "一日发条",
  "quality": "blue",
  "icon": "assets/collectibles/8130803.webp"
 },
 {
  "id": "8130804",
  "name": "七日发条",
  "quality": "blue",
  "icon": "assets/collectibles/8130804.webp"
 },
 {
  "id": "8131001",
  "name": "引路令旗",
  "quality": "gold",
  "icon": "assets/collectibles/8131001.webp"
 },
 {
  "id": "8140101",
  "name": "支援术式",
  "quality": "purple",
  "icon": "assets/collectibles/8140101.webp"
 },
 {
  "id": "8140201",
  "name": "礼仪术式",
  "quality": "blue",
  "icon": "assets/collectibles/8140201.webp"
 },
 {
  "id": "8140301",
  "name": "振奋术式",
  "quality": "purple",
  "icon": "assets/collectibles/8140301.webp"
 },
 {
  "id": "8140401",
  "name": "同频术式",
  "quality": "purple",
  "icon": "assets/collectibles/8140401.webp"
 },
 {
  "id": "8140501",
  "name": "共鸣术式",
  "quality": "green",
  "icon": "assets/collectibles/8140501.webp"
 },
 {
  "id": "8140601",
  "name": "丰沛术式",
  "quality": "gold",
  "icon": "assets/collectibles/8140601.webp"
 },
 {
  "id": "8140701",
  "name": "行动术式",
  "quality": "green",
  "icon": "assets/collectibles/8140701.webp"
 },
 {
  "id": "8140801",
  "name": "电能术式",
  "quality": "purple",
  "icon": "assets/collectibles/8140801.webp"
 },
 {
  "id": "8150006",
  "name": "短效止痛剂",
  "quality": "blue",
  "icon": "assets/collectibles/8150006.webp"
 },
 {
  "id": "8150008",
  "name": "月长石粉",
  "quality": "blue",
  "icon": "assets/collectibles/8150008.webp"
 },
 {
  "id": "8150010",
  "name": "坎特雷拉毒浆",
  "quality": "green",
  "icon": "assets/collectibles/8150010.webp"
 },
 {
  "id": "8150012",
  "name": "角鲸骨片",
  "quality": "blue",
  "icon": "assets/collectibles/8150012.webp"
 },
 {
  "id": "8150014",
  "name": "槲寄生种子",
  "quality": "purple",
  "icon": "assets/collectibles/8150014.webp"
 },
 {
  "id": "8150016",
  "name": "颠茄汁",
  "quality": "purple",
  "icon": "assets/collectibles/8150016.webp"
 },
 {
  "id": "8161008",
  "name": "亡者钥匙",
  "quality": "green",
  "icon": "assets/collectibles/8161008.webp"
 },
 {
  "id": "8161009",
  "name": "尘封木箱",
  "quality": "green",
  "icon": "assets/collectibles/8161009.webp"
 },
 {
  "id": "8170001",
  "name": "奥利芬特",
  "quality": "green",
  "icon": "assets/collectibles/8170001.webp"
 },
 {
  "id": "8170002",
  "name": "铜质侦察镜",
  "quality": "blue",
  "icon": "assets/collectibles/8170002.webp"
 },
 {
  "id": "8170003",
  "name": "遗落的星",
  "quality": "blue",
  "icon": "assets/collectibles/8170003.webp"
 },
 {
  "id": "8170004",
  "name": "跳动的火",
  "quality": "blue",
  "icon": "assets/collectibles/8170004.webp"
 },
 {
  "id": "8170005",
  "name": "笔中诗",
  "quality": "green",
  "icon": "assets/collectibles/8170005.webp"
 },
 {
  "id": "8170006",
  "name": "理解与引导",
  "quality": "green",
  "icon": "assets/collectibles/8170006.webp"
 },
 {
  "id": "8170007",
  "name": "开怀畅饮",
  "quality": "purple",
  "icon": "assets/collectibles/8170007.webp"
 },
 {
  "id": "8170008",
  "name": "柔软的平静",
  "quality": "blue",
  "icon": "assets/collectibles/8170008.webp"
 },
 {
  "id": "8170009",
  "name": "观剧眼镜",
  "quality": "green",
  "icon": "assets/collectibles/8170009.webp"
 },
 {
  "id": "8170010",
  "name": "蓄电池组",
  "quality": "blue",
  "icon": "assets/collectibles/8170010.webp"
 },
 {
  "id": "8170011",
  "name": "竹木提勺",
  "quality": "blue",
  "icon": "assets/collectibles/8170011.webp"
 },
 {
  "id": "8170012",
  "name": "山羊头骨",
  "quality": "green",
  "icon": "assets/collectibles/8170012.webp"
 },
 {
  "id": "8170013",
  "name": "炼金坩埚",
  "quality": "blue",
  "icon": "assets/collectibles/8170013.webp"
 },
 {
  "id": "8170014",
  "name": "彩带短杖",
  "quality": "orange",
  "icon": "assets/collectibles/8170014.webp"
 },
 {
  "id": "8170015",
  "name": "折纸小鸟",
  "quality": "purple",
  "icon": "assets/collectibles/8170015.webp"
 },
 {
  "id": "8170016",
  "name": "悠扬乐章",
  "quality": "blue",
  "icon": "assets/collectibles/8170016.webp"
 },
 {
  "id": "8170017",
  "name": "变装斗篷",
  "quality": "green",
  "icon": "assets/collectibles/8170017.webp"
 },
 {
  "id": "8170018",
  "name": "黑胶唱片",
  "quality": "green",
  "icon": "assets/collectibles/8170018.webp"
 },
 {
  "id": "8170019",
  "name": "橡木术杖",
  "quality": "blue",
  "icon": "assets/collectibles/8170019.webp"
 },
 {
  "id": "8170020",
  "name": "占卜水晶球",
  "quality": "blue",
  "icon": "assets/collectibles/8170020.webp"
 },
 {
  "id": "8170021",
  "name": "立体几何",
  "quality": "blue",
  "icon": "assets/collectibles/8170021.webp"
 },
 {
  "id": "8170022",
  "name": "震骨摩托",
  "quality": "green",
  "icon": "assets/collectibles/8170022.webp"
 },
 {
  "id": "8170023",
  "name": "信号线缆",
  "quality": "blue",
  "icon": "assets/collectibles/8170023.webp"
 },
 {
  "id": "8170024",
  "name": "破碎手镜",
  "quality": "green",
  "icon": "assets/collectibles/8170024.webp"
 },
 {
  "id": "8170025",
  "name": "海洋臻选",
  "quality": "green",
  "icon": "assets/collectibles/8170025.webp"
 },
 {
  "id": "8170026",
  "name": "移液枪",
  "quality": "orange",
  "icon": "assets/collectibles/8170026.webp"
 },
 {
  "id": "8170027",
  "name": "幸运金币链",
  "quality": "purple",
  "icon": "assets/collectibles/8170027.webp"
 },
 {
  "id": "8170028",
  "name": "强效药剂",
  "quality": "blue",
  "icon": "assets/collectibles/8170028.webp"
 },
 {
  "id": "8170029",
  "name": "嘴巴手提包",
  "quality": "purple",
  "icon": "assets/collectibles/8170029.webp"
 },
 {
  "id": "8170030",
  "name": "翻译器",
  "quality": "green",
  "icon": "assets/collectibles/8170030.webp"
 },
 {
  "id": "8210031",
  "name": "昏眠棒槌",
  "quality": "blue",
  "icon": "assets/collectibles/8210031.webp"
 },
 {
  "id": "8210032",
  "name": "鲸脂火把",
  "quality": "green",
  "icon": "assets/collectibles/8210032.webp"
 },
 {
  "id": "8210045",
  "name": "非处方针剂",
  "quality": "green",
  "icon": "assets/collectibles/8210045.webp"
 },
 {
  "id": "8210053",
  "name": "愚者油罐",
  "quality": "blue",
  "icon": "assets/collectibles/8210053.webp"
 },
 {
  "id": "8210056",
  "name": "手制玻璃手雷",
  "quality": "purple",
  "icon": "assets/collectibles/8210056.webp"
 },
 {
  "id": "8210058",
  "name": "腐败骨刀",
  "quality": "blue",
  "icon": "assets/collectibles/8210058.webp"
 },
 {
  "id": "8210105",
  "name": "兔头弩箭",
  "quality": "blue",
  "icon": "assets/collectibles/8210105.webp"
 },
 {
  "id": "8210113",
  "name": "制式手弩",
  "quality": "green",
  "icon": "assets/collectibles/8210113.webp"
 },
 {
  "id": "8210205",
  "name": "仪式短剑",
  "quality": "green",
  "icon": "assets/collectibles/8210205.webp"
 },
 {
  "id": "8210209",
  "name": "可奏鸣长枪",
  "quality": "purple",
  "icon": "assets/collectibles/8210209.webp"
 },
 {
  "id": "8210308",
  "name": "锻造的纯金窗帘针",
  "quality": "blue",
  "icon": "assets/collectibles/8210308.webp"
 },
 {
  "id": "8210313",
  "name": "锻造的裂骨牙钳",
  "quality": "gold",
  "icon": "assets/collectibles/8210313.webp"
 },
 {
  "id": "8210314",
  "name": "兔子弹弓",
  "quality": "green",
  "icon": "assets/collectibles/8210314.webp"
 },
 {
  "id": "8110321",
  "name": "锻造的丰收石槌",
  "quality": "green",
  "icon": "assets/collectibles/8110321.webp"
 },
 {
  "id": "8210411",
  "name": "接骨木之眼",
  "quality": "purple",
  "icon": "assets/collectibles/8210411.webp"
 },
 {
  "id": "8210508",
  "name": "金制贮灵剪刀",
  "quality": "blue",
  "icon": "assets/collectibles/8210508.webp"
 },
 {
  "id": "8210611",
  "name": "衔金天秤",
  "quality": "purple",
  "icon": "assets/collectibles/8210611.webp"
 },
 {
  "id": "8210711",
  "name": "超高效鸟铳",
  "quality": "blue",
  "icon": "assets/collectibles/8210711.webp"
 },
 {
  "id": "8210712",
  "name": "决斗手枪",
  "quality": "green",
  "icon": "assets/collectibles/8210712.webp"
 },
 {
  "id": "8210713",
  "name": "燧发火枪",
  "quality": "blue",
  "icon": "assets/collectibles/8210713.webp"
 },
 {
  "id": "8210818",
  "name": "蓄能枪β型",
  "quality": "gold",
  "icon": "assets/collectibles/8210818.webp"
 },
 {
  "id": "8210819",
  "name": "哑链锯",
  "quality": "purple",
  "icon": "assets/collectibles/8210819.webp"
 },
 {
  "id": "8220033",
  "name": "伞蜥皱领",
  "quality": "green",
  "icon": "assets/collectibles/8220033.webp"
 },
 {
  "id": "8220036",
  "name": "扎人的毛线帽",
  "quality": "blue",
  "icon": "assets/collectibles/8220036.webp"
 },
 {
  "id": "8220044",
  "name": "多动的手套",
  "quality": "blue",
  "icon": "assets/collectibles/8220044.webp"
 },
 {
  "id": "8220051",
  "name": "咖啡的数集",
  "quality": "blue",
  "icon": "assets/collectibles/8220051.webp"
 },
 {
  "id": "8220052",
  "name": "未赠铠",
  "quality": "purple",
  "icon": "assets/collectibles/8220052.webp"
 },
 {
  "id": "8220059",
  "name": "咒文青碑",
  "quality": "purple",
  "icon": "assets/collectibles/8220059.webp"
 },
 {
  "id": "8220106",
  "name": "银烛台",
  "quality": "gold",
  "icon": "assets/collectibles/8220106.webp"
 },
 {
  "id": "8220214",
  "name": "魔术斗篷",
  "quality": "purple",
  "icon": "assets/collectibles/8220214.webp"
 },
 {
  "id": "8220215",
  "name": "魔术尖顶帽",
  "quality": "blue",
  "icon": "assets/collectibles/8220215.webp"
 },
 {
  "id": "8220318",
  "name": "鱼鳞手套",
  "quality": "green",
  "icon": "assets/collectibles/8220318.webp"
 },
 {
  "id": "8120322",
  "name": "锻造的丰收石桶",
  "quality": "green",
  "icon": "assets/collectibles/8120322.webp"
 },
 {
  "id": "8220409",
  "name": "黑羊之角",
  "quality": "purple",
  "icon": "assets/collectibles/8220409.webp"
 },
 {
  "id": "8220415",
  "name": "蛙皮提袋",
  "quality": "green",
  "icon": "assets/collectibles/8220415.webp"
 },
 {
  "id": "8220515",
  "name": "猎手腰带",
  "quality": "green",
  "icon": "assets/collectibles/8220515.webp"
 },
 {
  "id": "8220516",
  "name": "喑哑八音盒",
  "quality": "green",
  "icon": "assets/collectibles/8220516.webp"
 },
 {
  "id": "8220612",
  "name": "秘闻手稿",
  "quality": "green",
  "icon": "assets/collectibles/8220612.webp"
 },
 {
  "id": "8220613",
  "name": "新艺术金匣",
  "quality": "green",
  "icon": "assets/collectibles/8220613.webp"
 },
 {
  "id": "8220619",
  "name": "贪婪者金杯",
  "quality": "blue",
  "icon": "assets/collectibles/8220619.webp"
 },
 {
  "id": "8220806",
  "name": "嘶吼留声机",
  "quality": "green",
  "icon": "assets/collectibles/8220806.webp"
 },
 {
  "id": "8220807",
  "name": "信念的原点",
  "quality": "blue",
  "icon": "assets/collectibles/8220807.webp"
 },
 {
  "id": "8220813",
  "name": "织言机",
  "quality": "blue",
  "icon": "assets/collectibles/8220813.webp"
 },
 {
  "id": "8220814",
  "name": "观测电台",
  "quality": "gold",
  "icon": "assets/collectibles/8220814.webp"
 },
 {
  "id": "8220820",
  "name": "隐光虫探照灯",
  "quality": "purple",
  "icon": "assets/collectibles/8220820.webp"
 },
 {
  "id": "8220903",
  "name": "接电水雷",
  "quality": "green",
  "icon": "assets/collectibles/8220903.webp"
 },
 {
  "id": "8221005",
  "name": "药茶坩埚",
  "quality": "orange",
  "icon": "assets/collectibles/8221005.webp"
 },
 {
  "id": "8230004",
  "name": "漂浮纪念奖章",
  "quality": "gold",
  "icon": "assets/collectibles/8230004.webp"
 },
 {
  "id": "8230019",
  "name": "幸运“超级”兔脚",
  "quality": "green",
  "icon": "assets/collectibles/8230019.webp"
 },
 {
  "id": "8230024",
  "name": "军用水壶",
  "quality": "purple",
  "icon": "assets/collectibles/8230024.webp"
 },
 {
  "id": "8230027",
  "name": "王牌左拳套",
  "quality": "green",
  "icon": "assets/collectibles/8230027.webp"
 },
 {
  "id": "8230028",
  "name": "王牌右拳套",
  "quality": "blue",
  "icon": "assets/collectibles/8230028.webp"
 },
 {
  "id": "8230037",
  "name": "绅士之证",
  "quality": "gold",
  "icon": "assets/collectibles/8230037.webp"
 },
 {
  "id": "8230038",
  "name": "加量激励烟斗",
  "quality": "purple",
  "icon": "assets/collectibles/8230038.webp"
 },
 {
  "id": "8230039",
  "name": "旧麻袋",
  "quality": "green",
  "icon": "assets/collectibles/8230039.webp"
 },
 {
  "id": "8230040",
  "name": "特浓微尘烟斗",
  "quality": "blue",
  "icon": "assets/collectibles/8230040.webp"
 },
 {
  "id": "8230042",
  "name": "隐光虫茧",
  "quality": "purple",
  "icon": "assets/collectibles/8230042.webp"
 },
 {
  "id": "8230050",
  "name": "止血绷带",
  "quality": "blue",
  "icon": "assets/collectibles/8230050.webp"
 },
 {
  "id": "8230204",
  "name": "浮夸假面",
  "quality": "purple",
  "icon": "assets/collectibles/8230204.webp"
 },
 {
  "id": "8230304",
  "name": "锻造的轻盈粉盒",
  "quality": "blue",
  "icon": "assets/collectibles/8230304.webp"
 },
 {
  "id": "8230305",
  "name": "丰容粉盒",
  "quality": "blue",
  "icon": "assets/collectibles/8230305.webp"
 },
 {
  "id": "8230316",
  "name": "颠茄油膏",
  "quality": "blue",
  "icon": "assets/collectibles/8230316.webp"
 },
 {
  "id": "8230414",
  "name": "猎手护目镜",
  "quality": "blue",
  "icon": "assets/collectibles/8230414.webp"
 },
 {
  "id": "8230509",
  "name": "窥视真理眼镜",
  "quality": "gold",
  "icon": "assets/collectibles/8230509.webp"
 },
 {
  "id": "8230606",
  "name": "仪式金杯",
  "quality": "blue",
  "icon": "assets/collectibles/8230606.webp"
 },
 {
  "id": "8230614",
  "name": "贮藏家爆弹",
  "quality": "green",
  "icon": "assets/collectibles/8230614.webp"
 },
 {
  "id": "8230714",
  "name": "猫眼石戒指",
  "quality": "blue",
  "icon": "assets/collectibles/8230714.webp"
 },
 {
  "id": "8230901",
  "name": "符文蜡烛",
  "quality": "orange",
  "icon": "assets/collectibles/8230901.webp"
 },
 {
  "id": "8231002",
  "name": "球形罗盘",
  "quality": "green",
  "icon": "assets/collectibles/8231002.webp"
 },
 {
  "id": "8240102",
  "name": "支援教学软驱",
  "quality": "green",
  "icon": "assets/collectibles/8240102.webp"
 },
 {
  "id": "8240202",
  "name": "礼仪教学软驱",
  "quality": "blue",
  "icon": "assets/collectibles/8240202.webp"
 },
 {
  "id": "8240302",
  "name": "振奋教学软驱",
  "quality": "green",
  "icon": "assets/collectibles/8240302.webp"
 },
 {
  "id": "8240402",
  "name": "同频教学软驱",
  "quality": "green",
  "icon": "assets/collectibles/8240402.webp"
 },
 {
  "id": "8240502",
  "name": "共鸣教学软驱",
  "quality": "green",
  "icon": "assets/collectibles/8240502.webp"
 },
 {
  "id": "8240602",
  "name": "丰沛教学软驱",
  "quality": "green",
  "icon": "assets/collectibles/8240602.webp"
 },
 {
  "id": "8240702",
  "name": "行动教学软驱",
  "quality": "blue",
  "icon": "assets/collectibles/8240702.webp"
 },
 {
  "id": "8240802",
  "name": "电能教学软驱",
  "quality": "blue",
  "icon": "assets/collectibles/8240802.webp"
 },
 {
  "id": "8250007",
  "name": "特效止痛剂",
  "quality": "green",
  "icon": "assets/collectibles/8250007.webp"
 },
 {
  "id": "8250009",
  "name": "纯净月长石粉",
  "quality": "blue",
  "icon": "assets/collectibles/8250009.webp"
 },
 {
  "id": "8250011",
  "name": "黏性坎特雷拉毒浆",
  "quality": "blue",
  "icon": "assets/collectibles/8250011.webp"
 },
 {
  "id": "8250013",
  "name": "角鲸骨架",
  "quality": "purple",
  "icon": "assets/collectibles/8250013.webp"
 },
 {
  "id": "8250015",
  "name": "槲寄生果实",
  "quality": "green",
  "icon": "assets/collectibles/8250015.webp"
 },
 {
  "id": "8250017",
  "name": "高浓度颠茄汁",
  "quality": "blue",
  "icon": "assets/collectibles/8250017.webp"
 },
 {
  "id": "8250055",
  "name": "沸腾烈酒",
  "quality": "purple",
  "icon": "assets/collectibles/8250055.webp"
 },
 {
  "id": "8261006",
  "name": "寻宝秘图",
  "quality": "blue",
  "icon": "assets/collectibles/8261006.webp"
 },
 {
  "id": "8261010",
  "name": "尘封皮箱",
  "quality": "purple",
  "icon": "assets/collectibles/8261010.webp"
 },
 {
  "id": "8310022",
  "name": "古董镰刀",
  "quality": "purple",
  "icon": "assets/collectibles/8310022.webp"
 },
 {
  "id": "8310057",
  "name": "集成火焰",
  "quality": "blue",
  "icon": "assets/collectibles/8310057.webp"
 },
 {
  "id": "8310108",
  "name": "速记绿羽毛笔",
  "quality": "green",
  "icon": "assets/collectibles/8310108.webp"
 },
 {
  "id": "8310114",
  "name": "咬人弩",
  "quality": "green",
  "icon": "assets/collectibles/8310114.webp"
 },
 {
  "id": "8310206",
  "name": "赤金拐杖",
  "quality": "green",
  "icon": "assets/collectibles/8310206.webp"
 },
 {
  "id": "8310212",
  "name": "古董银剑",
  "quality": "blue",
  "icon": "assets/collectibles/8310212.webp"
 },
 {
  "id": "8310309",
  "name": "嗜血木槌",
  "quality": "gold",
  "icon": "assets/collectibles/8310309.webp"
 },
 {
  "id": "8310315",
  "name": "锻造的兔子弹弓",
  "quality": "purple",
  "icon": "assets/collectibles/8310315.webp"
 },
 {
  "id": "8310405",
  "name": "兽角标本",
  "quality": "green",
  "icon": "assets/collectibles/8310405.webp"
 },
 {
  "id": "8310407",
  "name": "远古巨斧",
  "quality": "green",
  "icon": "assets/collectibles/8310407.webp"
 },
 {
  "id": "8310419",
  "name": "黄金三叉枪",
  "quality": "green",
  "icon": "assets/collectibles/8310419.webp"
 },
 {
  "id": "8310510",
  "name": "龙爪骨钳",
  "quality": "green",
  "icon": "assets/collectibles/8310510.webp"
 },
 {
  "id": "8310517",
  "name": "心碎连枷",
  "quality": "blue",
  "icon": "assets/collectibles/8310517.webp"
 },
 {
  "id": "8310608",
  "name": "勇者之剑",
  "quality": "green",
  "icon": "assets/collectibles/8310608.webp"
 },
 {
  "id": "8310609",
  "name": "丰饶的权杖",
  "quality": "purple",
  "icon": "assets/collectibles/8310609.webp"
 },
 {
  "id": "8310706",
  "name": "双蛇箭矢",
  "quality": "green",
  "icon": "assets/collectibles/8310706.webp"
 },
 {
  "id": "8310810",
  "name": "嘶哑链锯",
  "quality": "green",
  "icon": "assets/collectibles/8310810.webp"
 },
 {
  "id": "8310815",
  "name": "蓄能枪Ω型",
  "quality": "green",
  "icon": "assets/collectibles/8310815.webp"
 },
 {
  "id": "8311004",
  "name": "六分仪手斧",
  "quality": "green",
  "icon": "assets/collectibles/8311004.webp"
 },
 {
  "id": "8320025",
  "name": "悠远器皿",
  "quality": "gold",
  "icon": "assets/collectibles/8320025.webp"
 },
 {
  "id": "8320046",
  "name": "激励面具",
  "quality": "green",
  "icon": "assets/collectibles/8320046.webp"
 },
 {
  "id": "8320049",
  "name": "月桂篮子",
  "quality": "blue",
  "icon": "assets/collectibles/8320049.webp"
 },
 {
  "id": "8320062",
  "name": "侵蚀之镜",
  "quality": "gold",
  "icon": "assets/collectibles/8320062.webp"
 },
 {
  "id": "8320109",
  "name": "机关人偶",
  "quality": "green",
  "icon": "assets/collectibles/8320109.webp"
 },
 {
  "id": "8320207",
  "name": "光的凝视",
  "quality": "purple",
  "icon": "assets/collectibles/8320207.webp"
 },
 {
  "id": "8320210",
  "name": "锡兵礼盒",
  "quality": "gold",
  "icon": "assets/collectibles/8320210.webp"
 },
 {
  "id": "8320310",
  "name": "圣甲虫护身符",
  "quality": "green",
  "icon": "assets/collectibles/8320310.webp"
 },
 {
  "id": "8320320",
  "name": "锻造的鱼鳞手套",
  "quality": "green",
  "icon": "assets/collectibles/8320320.webp"
 },
 {
  "id": "8320323",
  "name": "丰收石盆",
  "quality": "blue",
  "icon": "assets/collectibles/8320323.webp"
 },
 {
  "id": "8320408",
  "name": "金色隐光虫标本",
  "quality": "green",
  "icon": "assets/collectibles/8320408.webp"
 },
 {
  "id": "8320506",
  "name": "荆棘王冠",
  "quality": "green",
  "icon": "assets/collectibles/8320506.webp"
 },
 {
  "id": "8320511",
  "name": "轮转的金色",
  "quality": "green",
  "icon": "assets/collectibles/8320511.webp"
 },
 {
  "id": "8320514",
  "name": "呜咽提灯",
  "quality": "blue",
  "icon": "assets/collectibles/8320514.webp"
 },
 {
  "id": "8320617",
  "name": "反刍胃袋",
  "quality": "purple",
  "icon": "assets/collectibles/8320617.webp"
 },
 {
  "id": "8320618",
  "name": "巨星领带",
  "quality": "green",
  "icon": "assets/collectibles/8320618.webp"
 },
 {
  "id": "8320707",
  "name": "猎手望远镜",
  "quality": "green",
  "icon": "assets/collectibles/8320707.webp"
 },
 {
  "id": "8320709",
  "name": "雄鹿的斗争",
  "quality": "green",
  "icon": "assets/collectibles/8320709.webp"
 },
 {
  "id": "8320718",
  "name": "午夜向导",
  "quality": "green",
  "icon": "assets/collectibles/8320718.webp"
 },
 {
  "id": "8320809",
  "name": "便携式避雷针",
  "quality": "blue",
  "icon": "assets/collectibles/8320809.webp"
 },
 {
  "id": "8320811",
  "name": "便携式蓄电机",
  "quality": "green",
  "icon": "assets/collectibles/8320811.webp"
 },
 {
  "id": "8320812",
  "name": "缤纷万华镜",
  "quality": "purple",
  "icon": "assets/collectibles/8320812.webp"
 },
 {
  "id": "8320822",
  "name": "自动读写软驱",
  "quality": "green",
  "icon": "assets/collectibles/8320822.webp"
 },
 {
  "id": "8320905",
  "name": "迷失的意境",
  "quality": "purple",
  "icon": "assets/collectibles/8320905.webp"
 },
 {
  "id": "8320906",
  "name": "“迷恋”",
  "quality": "green",
  "icon": "assets/collectibles/8320906.webp"
 },
 {
  "id": "8320907",
  "name": "“致意亚琛”",
  "quality": "gold",
  "icon": "assets/collectibles/8320907.webp"
 },
 {
  "id": "8330001",
  "name": "印信集成处",
  "quality": "green",
  "icon": "assets/collectibles/8330001.webp"
 },
 {
  "id": "8330002",
  "name": "软盘笔记本",
  "quality": "gold",
  "icon": "assets/collectibles/8330002.webp"
 },
 {
  "id": "8330003",
  "name": "迷宫解析者",
  "quality": "blue",
  "icon": "assets/collectibles/8330003.webp"
 },
 {
  "id": "8330005",
  "name": "远航纪念奖章",
  "quality": "green",
  "icon": "assets/collectibles/8330005.webp"
 },
 {
  "id": "8330020",
  "name": "“心”",
  "quality": "green",
  "icon": "assets/collectibles/8330020.webp"
 },
 {
  "id": "8330023",
  "name": "阀门大烟斗",
  "quality": "blue",
  "icon": "assets/collectibles/8330023.webp"
 },
 {
  "id": "8330026",
  "name": "王牌拳击套组",
  "quality": "purple",
  "icon": "assets/collectibles/8330026.webp"
 },
 {
  "id": "8330063",
  "name": "鲜活的黄金",
  "quality": "green",
  "icon": "assets/collectibles/8330063.webp"
 },
 {
  "id": "8330111",
  "name": "应急鸟蛋",
  "quality": "blue",
  "icon": "assets/collectibles/8330111.webp"
 },
 {
  "id": "8330112",
  "name": "管廊焚毁者",
  "quality": "purple",
  "icon": "assets/collectibles/8330112.webp"
 },
 {
  "id": "8330116",
  "name": "符文刻戒",
  "quality": "green",
  "icon": "assets/collectibles/8330116.webp"
 },
 {
  "id": "8330211",
  "name": "褶皱和圆",
  "quality": "purple",
  "icon": "assets/collectibles/8330211.webp"
 },
 {
  "id": "8330218",
  "name": "贮灵壶",
  "quality": "blue",
  "icon": "assets/collectibles/8330218.webp"
 },
 {
  "id": "8330219",
  "name": "噬心虫",
  "quality": "green",
  "icon": "assets/collectibles/8330219.webp"
 },
 {
  "id": "8330306",
  "name": "锻造的丰容粉盒",
  "quality": "gold",
  "icon": "assets/collectibles/8330306.webp"
 },
 {
  "id": "8330311",
  "name": "荆棘与蛇蜕",
  "quality": "purple",
  "icon": "assets/collectibles/8330311.webp"
 },
 {
  "id": "8330412",
  "name": "废弃的指北针",
  "quality": "green",
  "icon": "assets/collectibles/8330412.webp"
 },
 {
  "id": "8330413",
  "name": "翡翠戒指",
  "quality": "green",
  "icon": "assets/collectibles/8330413.webp"
 },
 {
  "id": "8330417",
  "name": "鱼头眼镜",
  "quality": "blue",
  "icon": "assets/collectibles/8330417.webp"
 },
 {
  "id": "8330418",
  "name": "独角兽号船模",
  "quality": "blue",
  "icon": "assets/collectibles/8330418.webp"
 },
 {
  "id": "8330513",
  "name": "果实囚犯",
  "quality": "blue",
  "icon": "assets/collectibles/8330513.webp"
 },
 {
  "id": "8330607",
  "name": "崇奉证明",
  "quality": "green",
  "icon": "assets/collectibles/8330607.webp"
 },
 {
  "id": "8330615",
  "name": "财产风险契约",
  "quality": "blue",
  "icon": "assets/collectibles/8330615.webp"
 },
 {
  "id": "8330620",
  "name": "金发晶石",
  "quality": "green",
  "icon": "assets/collectibles/8330620.webp"
 },
 {
  "id": "8330708",
  "name": "罗塞塔拓印",
  "quality": "gold",
  "icon": "assets/collectibles/8330708.webp"
 },
 {
  "id": "8330710",
  "name": "生命风险契约",
  "quality": "green",
  "icon": "assets/collectibles/8330710.webp"
 },
 {
  "id": "8330715",
  "name": "喧嚷弹夹",
  "quality": "green",
  "icon": "assets/collectibles/8330715.webp"
 },
 {
  "id": "8330816",
  "name": "星空的腹部",
  "quality": "green",
  "icon": "assets/collectibles/8330816.webp"
 },
 {
  "id": "8330817",
  "name": "锈蚀领结",
  "quality": "green",
  "icon": "assets/collectibles/8330817.webp"
 },
 {
  "id": "8330902",
  "name": "镀金袖章",
  "quality": "blue",
  "icon": "assets/collectibles/8330902.webp"
 },
 {
  "id": "8330904",
  "name": "自惩手镯",
  "quality": "purple",
  "icon": "assets/collectibles/8330904.webp"
 },
 {
  "id": "8331003",
  "name": "捕猎鸟瞰船",
  "quality": "green",
  "icon": "assets/collectibles/8331003.webp"
 },
 {
  "id": "8350043",
  "name": "林中絮语",
  "quality": "purple",
  "icon": "assets/collectibles/8350043.webp"
 },
 {
  "id": "8350060",
  "name": "黑药水",
  "quality": "purple",
  "icon": "assets/collectibles/8350060.webp"
 },
 {
  "id": "8350061",
  "name": "狂想苏打",
  "quality": "blue",
  "icon": "assets/collectibles/8350061.webp"
 },
 {
  "id": "8350717",
  "name": "苍黄色酊剂",
  "quality": "green",
  "icon": "assets/collectibles/8350717.webp"
 },
 {
  "id": "8360054",
  "name": "合成戈德堡酿酒机",
  "quality": "green",
  "icon": "assets/collectibles/8360054.webp"
 },
 {
  "id": "8361007",
  "name": "寻宝秘图套组",
  "quality": "blue",
  "icon": "assets/collectibles/8361007.webp"
 },
 {
  "id": "8361011",
  "name": "尘封宝箱",
  "quality": "purple",
  "icon": "assets/collectibles/8361011.webp"
 }
];
export const COLLECTIBLE_BY_ID = Object.fromEntries(COLLECTIBLES.map(c => [c.id + ':' + c.name, c]));
export const COLLECTIBLES_BY_QUALITY = Object.fromEntries(COLLECTIBLE_QUALITY_ORDER.map(q => [q, COLLECTIBLES.filter(c => c.quality === q)]));
export function pickCollectibleQuality(r) { let acc = 0; for (const q of ['orange', 'gold', 'purple', 'blue', 'green']) { acc += COLLECTIBLE_QUALITIES[q].weight; if (r < acc) return q; } return 'green'; }
