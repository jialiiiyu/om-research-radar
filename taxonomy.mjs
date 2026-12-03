export const researchMethods = {
  '博弈、信息与契约': {
    '信息设计 / 贝叶斯劝说': /information design|bayesian persuasion|bayes correlated equilibrium|optimal information disclosure/i,
    '信号博弈': /signal(?:l)?ing game|signalling model|signaling model|separating equilibrium|pooling equilibrium|costly signal/i,
    '筛选 / 逆向选择': /screening (?:model|contract|mechanism)|adverse selection|menu of contracts|private types/i,
    '机制设计 / 拍卖': /mechanism design|incentive compatib|auction mechanism|optimal auction|truthful mechanism/i,
    '委托代理 / 道德风险': /principal.agent|moral hazard|unobservable effort|hidden action/i,
    '供应链契约': /supply chain contract|revenue.sharing contract|buyback contract|wholesale price contract|channel coordination/i,
    '竞争博弈 / 均衡分析': /game.theor|nash equilibrium|stackelberg|hotelling model|cournot|bertrand|pricing game|competitive equilibrium|stochastic game/i,
    '解析模型 / 比较静态': /stylized model|analytical model|comparative statics|closed.form solution/i
  },
  '随机系统与库存': {
    '策略排队 / 排队博弈': /queueing game|queuing game|queueing economics|strategic (?:behavior|customer|joining|queue)|customer balking/i,
    '排队论 / 服务系统': /queu(?:e)?ing|m\/m\/[1cks]|matching queue|heavy.traffic|birth.death/i,
    '新报童模型': /newsvendor|news.?boy/i,
    '库存控制策略': /base.stock|inventory policy|reorder point|echelon stock|order.up.to|lost.sales inventory/i,
    '随机动态规划 / MDP': /dynamic program|markov decision process|\bMDP\b|bellman equation|stochastic control|approximate dynamic programming/i
  },
  '优化、学习与算法': {
    '线性 / 整数规划': /linear program|integer program|mixed.integer|branch.and.bound|column generation/i,
    '随机规划': /stochastic program|sample average approximation|two.stage stochastic optimization/i,
    '鲁棒 / 分布鲁棒优化': /robust optimization|distributionally robust|minimax regret|ambiguity set/i,
    '在线优化 / 遗憾分析': /online optimiz|online algorithm|competitive ratio|regret bound|regret analysis|competitive analysis/i,
    '多臂老虎机 / 强化学习': /bandit|reinforcement learning|q.learning/i,
    '仿真 / 数值实验': /monte carlo|discrete.event simulation|simulation experiment|numerical experiment|numerical stud/i,
    '机器学习 / 深度学习': /machine learning|deep learning|neural network|large language model|\bLLM(?:s)?\b/i
  },
  '实证与实验': {
    '结构估计': /structural estimat|structural econometric|estimate (?:a|the) structural model|structural demand/i,
    '双重差分 / 事件研究': /difference.in.difference|event stud(?:y|ies)|\bDiD\b/i,
    '工具变量 / 断点回归': /instrumental variable|regression discontinuity|two.stage least squares/i,
    '随机实验 / A/B 测试': /randomized (?:field|control|experiment)|randomised|a\/b test|lab experiment|laboratory experiment|field experiment/i,
    '观察数据 / 回归分析': /panel regression|observational data|fixed.effects regression|regression analysis|propensity score/i,
    '案例研究 / 访谈': /case studies|case study|semi.structured interview|qualitative interview|grounded theory/i
  }
};

export const researchTopics = {
  '库存、采购与供应链': {
    '库存补货与安全库存': /\binventor(?:y|ies)\b|stockout|safety stock|newsvendor|replenish|base.stock|lost.sales/i,
    '多级库存与跨仓调拨': /multi.?echelon|multitier inventor|inventory network|transship|echelon stock/i,
    '供应商选择与采购': /supplier selection|supplier diversification|procurement|dual sourcing|strategic sourcing|supplier competition/i,
    '供应中断与韧性': /supply disruption|supply chain resilience|ripple effect|disruption risk|supply risk|supply shock/i,
    '供应链协调与合同': /supply chain contract|channel coordination|wholesale price|buyback contract|revenue.sharing contract|double marginalization/i,
    '生产计划与制造': /production planning|manufacturing|production schedul|batch size|lot sizing|make.to.order|capacity investment/i
  },
  '服务、平台与零售': {
    '服务排队与等待信息': /queue|waiting time|wait time|balk|reneg|waiting information/i,
    '人员排班与服务产能': /staffing|workforce scheduling|service capacity|capacity allocation|labor scheduling|appointment schedul/i,
    '人机协作与客服分流': /human.{0,8}ai|chatbot|human agent|customer support|contact center|call center/i,
    '双边平台与匹配': /two.sided|multi.sided|matching platform|platform competition|matching market|cross.network effect/i,
    '零工劳动与司机激励': /gig econom|gig work|courier|rideshar|ride.hail|driver incentives|independent contractor/i,
    '外卖与即时零售': /meal delivery|food delivery|on.demand deliver|instant retail|quick[ -]commerce|dark stores?|order ahead|click.and.collect/i,
    '全渠道与门店履约': /omnichannel|buy.online.pick.up|ship.from.store|curbside pickup|in.store fulfillment|order ahead for pickup/i,
    '医疗运营与资源分配': /health ?care operations|hospital|patient flow|emergency department|organ allocation|operating room|bed allocation|clinical scheduling/i
  },
  '定价、需求与信息': {
    '动态定价与收益管理': /dynamic pric|revenue management|price optimization|markdown|yield management|pricing agents/i,
    '产品组合与消费者选择': /assortment|consumer choice|multinomial logit|choice model|product variety|stockout.based substitution/i,
    '促销与战略消费者': /coupon|promotion|strategic consumer|forward.looking consumer|price discrimination|preorder|advance selling/i,
    '信息披露、评价与信任': /information disclosure|information design|bayesian persuasion|consumer reviews|online reviews|reputation|product quality signal/i,
    '拍卖、市场设计与广告': /auction design|auction mechanism|market design|online advertising|advertising auction|ad allocat/i
  },
  '物流、可持续与技术': {
    '订单分配与仓储履约': /fulfillment|order allocation|inventory placement|warehouse|order picking/i,
    '路径规划与末端配送': /vehicle routing|last.mile|dispatch|route optimization|delivery scheduling|fleet routing/i,
    '自动配送与机器人车队': /autonomous deliver|delivery robots?|autonomous vehicle fleet|unmanned deliver/i,
    '退货政策与逆向物流': /return policy|returnless|reverse logistics|refund|product return|consumer returns/i,
    '易腐品与食品浪费': /food waste|food rescue|surplus food|perishab|expiration date|shelf life|fresh produce/i,
    '循环经济与减排': /recycl|remanufactur|circular econ|reverse vending|deposit[ -]refund|reusable (?:packag|containers?|cups?|bottles?|materials?)|carbon emission|emissions trading|decarboniz/i,
    '能源容量与电网调度': /grid interconnection|power grid|data cent(?:er|re)|battery swapp|charging station|demand response/i,
    'AI 辅助运营决策': /generative ai|large language model|\bLLM(?:s)?\b|algorithmic pric|ai.?(?:enabled|powered|assisted)|artificial intelligence|agentic (?:shopping|purchasing|commerce)|ai shopping agents?/i,
    '需求预测与运营学习': /demand forecast|demand learning|censored demand|data.driven inventory|forecast accuracy/i
  }
};

const matchGroups = (groups,text) => Object.values(groups).flatMap(group=>
  Object.keys(group).filter(name=>group[name].test(text)));

export function classifyResearch(title,abstract='') {
  const text = title+' '+abstract;
  return {topics:matchGroups(researchTopics,text),methods:matchGroups(researchMethods,text)};
}

export function withResearch(paper) {
  return {...paper,...classifyResearch(paper.title,paper.abstract)};
}

const chineseNewsTopics = {
  '易腐品与食品浪费': /临期|食品浪费|剩余食品|生鲜损耗/,
  '外卖与即时零售': /即时零售|外卖|前置仓|分钟送达/,
  '路径规划与末端配送': /末端配送|同城配送|快递运力/,
  '自动配送与机器人车队': /无人物流车|无人配送|配送机器人/,
  '人机协作与客服分流': /AI客服|AI 客服|转人工|智能客服/i,
  '退货政策与逆向物流': /退货|仅退款|逆向物流/,
  '循环经济与减排': /包装回收|押金回收|回收机|循环包装|碳排放/,
  '能源容量与电网调度': /数据中心|电网接入|算力用电|储能调度/,
  'AI 辅助运营决策': /AI 购物|AI购物|购物代理|智能导购|生成式人工智能/i,
  '库存补货与安全库存': /补货|缺货|库存管理|安全库存/,
  '供应中断与韧性': /供应链中断|供货中断|供应链韧性/,
  '动态定价与收益管理': /动态定价|电子价签|分时定价/
};

export function classifyMediaTopics(title) {
  return [...new Set([
    ...classifyResearch(title).topics,
    ...Object.keys(chineseNewsTopics).filter(topic=>chineseNewsTopics[topic].test(title))
  ])];
}
